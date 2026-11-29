# Data Model: Authentication & SSO (OAuth/OIDC)

An authentication system manages user identity, credentials, sessions, and authorization. This model implements OAuth 2.0 / OpenID Connect with support for social login, multi-factor authentication (MFA), and role-based access control (RBAC). Every security-sensitive field uses hashing or encryption, and every action is audit-logged. The design prioritizes defense in depth: even if one layer is compromised, others still protect the user.

## High-Level Architecture

```mermaid
graph TD
    User[User / Browser] --> App[Client Application<br/>SPA / Mobile]
    App -->|Login / Register| AuthSvc[Auth Service]
    App -->|API Requests + JWT| APIGw[API Gateway]

    AuthSvc --> UserDB[(PostgreSQL<br/>users, sessions,<br/>mfa_credentials)]
    AuthSvc --> OAuthDB[(PostgreSQL<br/>oauth_clients,<br/>authorization_codes)]
    AuthSvc --> RBACDB[(PostgreSQL<br/>roles, permissions,<br/>user_roles)]
    AuthSvc --> AuditDB[(PostgreSQL<br/>audit_logs)]

    AuthSvc -->|Social Login| Google[Google OAuth]
    AuthSvc -->|Social Login| GitHub[GitHub OAuth]
    AuthSvc -->|Social Login| Apple[Apple OAuth]

    AuthSvc -->|Issue JWT| App
    APIGw -->|Validate JWT Signature| APIGw
    APIGw -->|Check Permissions| RBACDB

    AuthSvc --> KMS[KMS<br/>Encryption Keys]
    AuthSvc --> Redis[(Redis<br/>JWT Blocklist)]
```

---

## Table Responsibilities

| Table                   | Purpose                                                       | Storage                   | Key Characteristic                                               |
| ----------------------- | ------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------- |
| **users**               | Core identity record, Argon2id hash, lockout & MFA flags      | PostgreSQL                | Never stores plaintext passwords; brute-force protected          |
| **mfa_credentials**     | Enrolled second factors (TOTP secrets, WebAuthn keys, backups)| PostgreSQL (KMS-encrypted)| Secrets envelope-encrypted via KMS; tracks WebAuthn `sign_count` |
| **social_identities**   | Federated OAuth/OIDC links (Google, GitHub, Apple, SAML)      | PostgreSQL                | Many-to-one mapping allowing multiple IdPs per `user_id`         |
| **oauth_clients**       | Registered relying-party apps, redirect URIs, and scopes      | PostgreSQL + Cache        | Enforces exact `redirect_uri` matching to prevent open redirects |
| **authorization_codes** | Short-lived (60s) one-time OAuth 2.0 + PKCE codes             | PostgreSQL / Redis        | Hashed at rest, single-use (`consumed_at`), bound to `S256` PKCE |
| **sessions**            | Long-lived refresh-token state and device metadata            | PostgreSQL                | Stores only `refresh_token_hash`; supports instant revocation    |
| **roles / permissions** | RBAC role definitions, `(resource, action)` grants & bindings | PostgreSQL + Cache        | Normalized `user_roles` & `role_permissions` join tables         |
| **audit_logs**          | Immutable security event trail across every auth flow         | PostgreSQL (partitioned)  | Append-only forensic record of logins, failures, and revocations |

---

## Detailed Field Descriptions

### users (PostgreSQL)

| Column                | Type                                        | Constraints              | Why It Exists                                                                                           |
| --------------------- | ------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| user_id               | UUID                                        | PK                       | Globally unique subject identifier (`sub` claim in issued OIDC ID tokens and JWTs).                     |
| email                 | VARCHAR(255)                                | UNIQUE, NOT NULL         | Normalized lowercase login identifier and recovery address.                                             |
| password_hash         | VARCHAR(255)                                | NULLABLE                 | Argon2id hash (with embedded random salt & memory/iteration params); `NULL` for pure social/SSO users.  |
| email_verified        | BOOLEAN                                     | NOT NULL, DEFAULT false  | Blocks sensitive actions and prevents pre-hijacking account-linking attacks until ownership is proven.  |
| mfa_enabled           | BOOLEAN                                     | NOT NULL, DEFAULT false  | Fast boolean gate during step 6 of login before querying `mfa_credentials`.                             |
| status                | ENUM('active', 'suspended', 'deactivated')  | NOT NULL                 | Administrative lifecycle state checked before password hashing to reject banned accounts cheaply.       |
| failed_login_attempts | INT                                         | NOT NULL, DEFAULT 0      | Consecutive bad-password/MFA counter; reset to `0` on successful login.                                 |
| locked_until          | TIMESTAMP                                   | NULLABLE                 | Temporary lockout deadline set when `failed_login_attempts` crosses threshold, throttling brute force.  |
| created_at            | TIMESTAMP                                   | NOT NULL                 | Account creation timestamp.                                                                             |

**Why Argon2id for `password_hash` but SHA-256 for `refresh_token_hash`?** User passwords have low entropy and must resist offline GPU cracking via a slow, memory-hard KDF (Argon2id, ~64 MB RAM per hash). Refresh tokens and authorization codes are 256-bit cryptographically random strings generated by the server—brute-forcing `2^256` possibilities is physically impossible, so a fast single-pass SHA-256 hash protects against DB leaks without burning CPU on every token refresh.

### mfa_credentials (PostgreSQL)

| Column           | Type                                         | Constraints            | Why It Exists                                                                                           |
| ---------------- | -------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| credential_id    | UUID                                         | PK                     | Unique factor identifier (a user can register a primary YubiKey, backup Passkey, and TOTP app).         |
| user_id          | UUID                                         | FK -> users, INDEX     | Owner of the MFA factor.                                                                                |
| factor_type      | ENUM('totp', 'webauthn', 'backup_codes')     | NOT NULL               | Selects verification path: RFC 6238 HMAC-OTP, FIDO2 asymmetric signature, or one-time recovery hashes.  |
| secret_encrypted | BYTEA                                        | NOT NULL               | TOTP shared secret envelope-encrypted with KMS (since the server needs plaintext secret to compute OTP), or WebAuthn public key.|
| sign_count       | BIGINT                                       | NOT NULL, DEFAULT 0    | Monotonic WebAuthn authenticator counter; a regression indicates a cloned hardware token.               |
| last_used_at     | TIMESTAMP                                    | NULLABLE               | Helps users identify unused authenticators in security settings.                                        |
| created_at       | TIMESTAMP                                    | NOT NULL               | Factor enrollment timestamp.                                                                            |

### social_identities (PostgreSQL)

| Column           | Type                                    | Constraints                         | Why It Exists                                                                                  |
| ---------------- | --------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| identity_id      | UUID                                    | PK                                  | Surrogate primary key.                                                                         |
| user_id          | UUID                                    | FK -> users, INDEX                  | Local account linked to this external IdP identity.                                            |
| provider         | ENUM('google', 'github', 'apple', 'oidc')| NOT NULL, UNIQUE (with provider_id)| Upstream identity provider namespace.                                                          |
| provider_user_id | VARCHAR(255)                            | NOT NULL, UNIQUE (with provider)    | Immutable upstream `sub` claim (never match solely on mutable email, which users can change!). |
| provider_email   | VARCHAR(255)                            | NULLABLE                            | Email reported by IdP at link time for display and initial account-linking prompts.            |
| linked_at        | TIMESTAMP                               | NOT NULL                            | Audit timestamp when the federated link was established.                                       |

### oauth_clients & authorization_codes (PostgreSQL / Redis)

| Column                                    | Type                          | Constraints              | Why It Exists                                                                                           |
| ----------------------------------------- | ----------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| oauth_clients.client_id                   | VARCHAR(64)                   | PK                       | Public OAuth 2.0 application identifier included in `/authorize` URLs.                                  |
| oauth_clients.client_secret_hash          | VARCHAR(255)                  | NULLABLE                 | Hashed secret for confidential backend clients; `NULL` for public SPAs/mobile apps using PKCE.          |
| oauth_clients.client_type                 | ENUM('public', 'confidential')| NOT NULL                 | Enforces PKCE requirement on public clients that cannot safely hold a secret.                           |
| oauth_clients.redirect_uris               | `TEXT[]`                      | NOT NULL                 | Exact-match allowlist preventing authorization-code interception via open redirects.                    |
| oauth_clients.allowed_scopes              | `VARCHAR[]`                   | NOT NULL                 | Maximum scopes (`openid`, `profile`, `orders:write`) this client is allowed to request.                 |
| authorization_codes.code_hash             | VARCHAR(128)                  | PK                       | SHA-256 hash of the one-time authorization code issued on redirect.                                     |
| authorization_codes.client_id             | VARCHAR(64)                   | FK -> oauth_clients      | Binds code to the exact client that initiated the flow.                                                 |
| authorization_codes.user_id               | UUID                          | FK -> users              | Authenticated user who granted consent.                                                                 |
| authorization_codes.redirect_uri          | TEXT                          | NOT NULL                 | Must match the `/token` exchange `redirect_uri` verbatim per RFC 6749.                                  |
| authorization_codes.scopes                | `VARCHAR[]`                   | NOT NULL                 | Consented scopes to embed into the resulting session and JWT.                                           |
| authorization_codes.code_challenge        | VARCHAR(128)                  | NOT NULL                 | PKCE `BASE64URL(SHA256(code_verifier))` preventing authorization-code injection on mobile/SPA clients.  |
| authorization_codes.consumed_at           | TIMESTAMP                     | NULLABLE                 | Set atomically on exchange; a second exchange attempt detects replay and revokes issued tokens.         |
| authorization_codes.expires_at            | TIMESTAMP                     | NOT NULL                 | Ultra-short TTL (60-120 seconds) minimizing exposure window in browser history/logs.                    |

### sessions (PostgreSQL)

| Column             | Type         | Constraints              | Why It Exists                                                                                            |
| ------------------ | ------------ | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| session_id         | UUID         | PK                       | Server-side session record backing "Active Devices" UI and remote sign-out.                              |
| user_id            | UUID         | FK -> users, INDEX       | Owner of the session.                                                                                    |
| client_id          | VARCHAR(64)  | FK -> oauth_clients      | Relying-party app holding this refresh session.                                                          |
| refresh_token_hash | VARCHAR(128) | UNIQUE, NOT NULL         | SHA-256 hash of the opaque refresh token; rotated on every `/token` refresh call.                        |
| ip_address         | INET         | NOT NULL                 | Last seen client IP for anomaly detection and session management display.                                |
| user_agent         | TEXT         | NOT NULL                 | Device/browser string shown in "Where you're logged in."                                                 |
| expires_at         | TIMESTAMP    | NOT NULL, INDEX          | Absolute/sliding session expiration (e.g., 30 days).                                                     |
| revoked_at         | TIMESTAMP    | NULLABLE                 | Set to `NOW()` on logout, password reset, or refresh-token reuse detection; non-null rejects refreshes.  |
| created_at         | TIMESTAMP    | NOT NULL                 | Session start time.                                                                                      |

### RBAC Tables (`roles`, `permissions`, `role_permissions`, `user_roles`) & `audit_logs`

| Column                           | Type        | Constraints                  | Why It Exists                                                                                   |
| -------------------------------- | ----------- | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| roles.role_id                    | UUID        | PK                           | Named role bundle (e.g., `billing_admin`, `support_viewer`).                                    |
| roles.name                       | VARCHAR(64) | UNIQUE, NOT NULL             | Stable role key referenced by policy definitions.                                               |
| permissions.permission_id        | UUID        | PK                           | Atomic capability identifier.                                                                   |
| permissions.resource             | VARCHAR(64) | UNIQUE (with action)         | Protected domain noun (e.g., `invoices`, `users`, `webhooks`).                                  |
| permissions.action               | VARCHAR(64) | UNIQUE (with resource)       | Allowed verb (`read`, `write`, `delete`, `approve`).                                            |
| role_permissions.role_id         | UUID        | PK (composite), FK -> roles  | Many-to-many mapping assigning permissions to roles.                                            |
| role_permissions.permission_id   | UUID        | PK (composite), FK           | Linked permission in the role bundle.                                                           |
| user_roles.user_id               | UUID        | PK (composite), FK -> users  | Many-to-many assignment of roles to users.                                                      |
| user_roles.role_id               | UUID        | PK (composite), FK -> roles  | Assigned role.                                                                                  |
| audit_logs.log_id                | UUID        | PK                           | Immutable security event ID.                                                                    |
| audit_logs.user_id               | UUID        | NULLABLE, INDEX              | Target/acting user (`NULL` when an unknown email fails login).                                  |
| audit_logs.event_type            | VARCHAR(64) | NOT NULL, INDEX              | Structured event (`login_success`, `login_failed`, `mfa_enrolled`, `session_revoked`).          |
| audit_logs.ip_address            | INET        | NOT NULL                     | Client IP for SIEM correlation and credential-stuffing detection.                               |
| audit_logs.user_agent            | TEXT        | NOT NULL                     | Client fingerprint context.                                                                     |
| audit_logs.metadata_json         | JSONB       | NOT NULL                     | Failure reason, `client_id`, MFA `factor_type`, or geo-IP details.                              |
| audit_logs.created_at            | TIMESTAMP   | NOT NULL, INDEX              | Partition key for retention compliance (SOC2 / GDPR).                                           |

---

## ER Diagram

```mermaid
erDiagram
    users ||--o{ mfa_credentials : "enrolls second factors"
    users ||--o{ social_identities : "links external IdPs"
    users ||--o{ sessions : "holds active refresh sessions"
    users ||--o{ authorization_codes : "consents to OAuth flow"
    oauth_clients ||--o{ authorization_codes : "requests one-time code"
    oauth_clients ||--o{ sessions : "issued refresh token"
    users ||--o{ user_roles : "assigned roles"
    roles ||--o{ user_roles : "granted to users"
    roles ||--o{ role_permissions : "bundles permissions"
    permissions ||--o{ role_permissions : "included in roles"
    users ||--o{ audit_logs : "generates security trail"

    users {
        UUID user_id PK
        VARCHAR email UK
        VARCHAR password_hash
        BOOLEAN email_verified
        BOOLEAN mfa_enabled
        ENUM status
        INT failed_login_attempts
        TIMESTAMP locked_until
        TIMESTAMP created_at
    }
    mfa_credentials {
        UUID credential_id PK
        UUID user_id FK
        ENUM factor_type
        BYTEA secret_encrypted
        BIGINT sign_count
        TIMESTAMP last_used_at
        TIMESTAMP created_at
    }
    social_identities {
        UUID identity_id PK
        UUID user_id FK
        ENUM provider
        VARCHAR provider_user_id
        VARCHAR provider_email
        TIMESTAMP linked_at
    }
    oauth_clients {
        VARCHAR client_id PK
        VARCHAR client_secret_hash
        ENUM client_type
        ARRAY redirect_uris
        ARRAY allowed_scopes
    }
    authorization_codes {
        VARCHAR code_hash PK
        VARCHAR client_id FK
        UUID user_id FK
        TEXT redirect_uri
        ARRAY scopes
        VARCHAR code_challenge
        TIMESTAMP consumed_at
        TIMESTAMP expires_at
    }
    sessions {
        UUID session_id PK
        UUID user_id FK
        VARCHAR client_id FK
        VARCHAR refresh_token_hash UK
        INET ip_address
        TEXT user_agent
        TIMESTAMP expires_at
        TIMESTAMP revoked_at
        TIMESTAMP created_at
    }
    roles {
        UUID role_id PK
        VARCHAR name UK
    }
    permissions {
        UUID permission_id PK
        VARCHAR resource
        VARCHAR action
    }
    role_permissions {
        UUID role_id PK, FK
        UUID permission_id PK, FK
    }
    user_roles {
        UUID user_id PK, FK
        UUID role_id PK, FK
    }
    audit_logs {
        UUID log_id PK
        UUID user_id FK
        VARCHAR event_type
        INET ip_address
        TEXT user_agent
        JSONB metadata_json
        TIMESTAMP created_at
    }
```

---

## Data Flow

### Registration Flow

1. **User registers** -- A new `users` row is created with email, password_hash (Argon2id), email_verified=false, status=active.

2. **Email verification** -- A signed verification token is emailed to the user. On click, email_verified is set to true. Unverified users may have limited access.

3. **MFA enrollment (optional)** -- User enrolls a TOTP app or WebAuthn key. A `mfa_credentials` row is created with the encrypted secret. `users.mfa_enabled` is set to true.

```mermaid
flowchart TD
    A[User submits registration<br/>email + password] --> B[Create users row<br/>password_hash = Argon2id<br/>email_verified = false]
    B --> C[Send signed verification<br/>token via email]
    C --> D{User clicks<br/>verification link?}
    D -->|Yes| E[Set email_verified = true]
    D -->|No| F[Limited access]
    E --> G{Enroll MFA?}
    G -->|Yes| H[Create mfa_credentials<br/>encrypted TOTP secret or WebAuthn key]
    H --> I[Set mfa_enabled = true]
    G -->|No| J[Registration complete]
    I --> J
```

### Login Flow

4. **Credential check** -- User submits email and password. The system loads the user, checks `status` (not suspended/deactivated), checks `locked_until` (not locked). If `failed_login_attempts` exceeds threshold (e.g., 5), the account is locked for a duration.

5. **Password verification** -- The submitted password is hashed with Argon2id and compared to `password_hash`. On failure, `failed_login_attempts` is incremented and an audit_log entry is created (event_type=login_failed).

6. **MFA challenge** -- If `mfa_enabled=true`, the user must provide a second factor. The system loads `mfa_credentials` and verifies the TOTP code, WebAuthn assertion, or backup code. Audit logged.

7. **Session creation** -- On success, a `sessions` row is created. The refresh token is generated, hashed, and stored as `refresh_token_hash`. An access token (JWT, short-lived, 15-minute TTL) is issued. `failed_login_attempts` is reset to 0.

```mermaid
flowchart TD
    A[User submits email + password] --> B{Account status<br/>active?}
    B -->|No| C[Reject: account suspended/deactivated]
    B -->|Yes| D{Account locked?<br/>locked_until > now}
    D -->|Yes| E[Reject: account locked]
    D -->|No| F[Hash password with Argon2id<br/>Compare to password_hash]
    F --> G{Password<br/>matches?}
    G -->|No| H[Increment failed_login_attempts<br/>Log audit: login_failed]
    H --> I{Attempts ><br/>threshold?}
    I -->|Yes| J[Lock account<br/>Set locked_until]
    I -->|No| K[Return error]
    G -->|Yes| L{mfa_enabled?}
    L -->|No| N[Create session]
    L -->|Yes| M[MFA challenge:<br/>verify TOTP / WebAuthn / backup code]
    M --> O{MFA valid?}
    O -->|No| H
    O -->|Yes| N
    N --> P[Generate refresh token<br/>Store hash in sessions]
    P --> Q[Issue JWT access token<br/>15-min TTL]
    Q --> R[Reset failed_login_attempts = 0<br/>Log audit: login_success]
```

### Social Login Flow

8. **OAuth redirect** -- User clicks "Login with Google." The system redirects to Google with client_id, redirect_uri, scope, and a PKCE code_challenge.

9. **Authorization callback** -- Google redirects back with an authorization code. The system exchanges it for tokens, extracts the provider_user_id, and looks up `social_identities`. If found, log in the linked user. If not found, create a new user and social_identity.

```mermaid
flowchart TD
    A[User clicks Login with Google] --> B[Redirect to Google with<br/>client_id, redirect_uri,<br/>scope, PKCE code_challenge]
    B --> C[User authorizes at Google]
    C --> D[Google redirects back<br/>with authorization code]
    D --> E[Exchange code for tokens<br/>Extract provider_user_id]
    E --> F{social_identities<br/>record exists?}
    F -->|Yes| G[Log in linked user<br/>Create session]
    F -->|No| H{Email matches<br/>existing user?}
    H -->|Yes| I[Prompt to link accounts<br/>Create social_identity row]
    H -->|No| J[Create new user +<br/>social_identity row]
    I --> G
    J --> G
```

### API Authorization Flow

10. **Token validation** -- Each API request includes an access token (JWT). The system validates the signature, checks expiry, and extracts user_id and scopes.

11. **Permission check** -- The system loads the user's roles (via `user_roles`), resolves permissions (via `role_permissions` and `permissions`), and checks if the required resource+action is granted.

12. **Token refresh** -- When the access token expires, the client sends the refresh token. The system hashes it, looks up the matching session, verifies it is not revoked or expired, and issues a new access token.

### Logout Flow

13. **Session revocation** -- The session's `revoked_at` is set to NOW(). Subsequent refresh attempts with this session's token are rejected. The client discards its tokens.

14. **All events audit-logged** -- Every step above generates an `audit_logs` entry with event_type, user context, IP, and user_agent.

```mermaid
flowchart TD
    A[API request with<br/>access token JWT] --> B[Validate JWT signature<br/>Check expiry]
    B --> C{Token valid?}
    C -->|No| D{Refresh token<br/>available?}
    D -->|Yes| E[Hash refresh token<br/>Look up session]
    E --> F{Session active?<br/>Not revoked or expired?}
    F -->|Yes| G[Issue new access token JWT]
    F -->|No| H[Force re-login]
    D -->|No| H
    C -->|Yes| I[Extract user_id + scopes]
    I --> J[Load user_roles<br/>Resolve role_permissions]
    J --> K{Required resource +<br/>action granted?}
    K -->|Yes| L[Allow request]
    K -->|No| M[Return 403 Forbidden]

    N[User logs out] --> O[Set session.revoked_at = NOW]
    O --> P[Subsequent refresh<br/>attempts rejected]
```

---

## Interview Discussion Points

**Q: Why not store the access token in the database?**
Access tokens are JWTs that are validated by signature, not by database lookup. This is stateless verification -- every API request does NOT hit the database. Only refresh tokens (long-lived) are tracked in sessions for revocation.

**Q: How do you handle token revocation if JWTs are stateless?**
Short TTL (15 minutes) means revocation takes effect within 15 minutes at most. For immediate revocation, maintain a small in-memory blocklist (Redis) of revoked JWT IDs (jti) that is checked on each request. The blocklist only needs to hold tokens for their remaining TTL.

**Q: Why RBAC instead of ABAC (Attribute-Based Access Control)?**
RBAC is simpler to reason about and audit. For most applications, the combination of roles and fine-grained permissions (resource + action) is sufficient. ABAC adds context-aware rules (e.g., "can edit only their own orders") which can be layered on top of RBAC at the application level.

**Q: How do you handle account linking (user has both password and Google login)?**
The `social_identities` table supports multiple providers per user. When a user with an existing password account logs in via Google for the first time, and the email matches, prompt them to link accounts (after verifying ownership of both). This creates a social_identities row linked to their existing user_id.
