# AWS Identity and Access Management (IAM)

IAM is the service that controls **who** can do **what** to **which resources** in your AWS account. Every single AWS API call is authenticated and authorized through IAM. It is global (not region-scoped), free, and the first thing you must understand before touching anything else in AWS. Get IAM wrong and you either lock yourself out or leave the front door wide open.

---

## 1. Mental Model

IAM boils down to three concepts:

| Concept       | What It Is                        | Example                                                                     |
| ------------- | --------------------------------- | --------------------------------------------------------------------------- |
| **Principal** | The entity making the request     | IAM user, IAM role, AWS service, federated user                             |
| **Action**    | The API operation being attempted | `s3:GetObject`, `ec2:RunInstances`                                          |
| **Resource**  | The AWS resource being acted upon | `arn:aws:s3:::my-bucket/*`, `arn:aws:ec2:us-east-1:123456789012:instance/*` |

A **policy** is the glue: it defines which principals can perform which actions on which resources, under what conditions.

```
Principal --> wants to perform --> Action --> on --> Resource
                                    |
                              Policy says YES or NO
```

---

## 2. Users, Groups, and Roles

### 2.1 IAM Users

An IAM user represents a **person or application** with long-lived credentials (password for console, access keys for CLI/SDK).

```bash
# Create a user
aws iam create-user --user-name deploy-bot

# Create access keys for programmatic access
aws iam create-access-key --user-name deploy-bot

# Add user to a group
aws iam add-user-to-group --user-name deploy-bot --group-name developers
```

**When to use:** Rarely in modern setups. Prefer IAM Identity Center (SSO) for humans and IAM roles for machines.

### 2.2 IAM Groups

A group is a **collection of users**. You attach policies to the group, and every user in the group inherits those permissions. Groups cannot be nested.

```bash
# Create a group and attach a managed policy
aws iam create-group --group-name developers
aws iam attach-group-policy \
  --group-name developers \
  --policy-arn arn:aws:iam::aws:policy/ReadOnlyAccess
```

**When to use:** Whenever you have IAM users. Never attach policies directly to users -- always go through groups.

### 2.3 IAM Roles

A role is an **identity with no permanent credentials**. Instead, whoever "assumes" the role gets temporary credentials via STS. Roles are the workhorse of IAM.

```bash
# Create a role that EC2 instances can assume
aws iam create-role \
  --role-name web-server-role \
  --assume-role-policy-document file://ec2-trust-policy.json

# Attach a policy to the role
aws iam attach-role-policy \
  --role-name web-server-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess
```

**When to use:**

| Scenario                              | Role Type                               |
| ------------------------------------- | --------------------------------------- |
| EC2 instance needs to call AWS APIs   | Instance profile (role attached to EC2) |
| Lambda function needs DynamoDB access | Execution role                          |
| ECS task needs to pull from S3        | Task role                               |
| Cross-account access                  | AssumeRole with external trust          |
| Federated users (SSO, SAML)           | Identity provider role                  |

---

## 3. Policy Structure

Every IAM policy is a JSON document with this structure:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowS3ReadWrite",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::my-app-bucket/*",
      "Condition": {
        "IpAddress": {
          "aws:SourceIp": "203.0.113.0/24"
        }
      }
    }
  ]
}
```

### 3.1 Statement Fields

| Field       | Required                        | Description                                              |
| ----------- | ------------------------------- | -------------------------------------------------------- |
| `Effect`    | Yes                             | `Allow` or `Deny`                                        |
| `Action`    | Yes                             | API actions (supports wildcards: `s3:Get*`)              |
| `Resource`  | Yes                             | ARN(s) the statement applies to (`*` = all)              |
| `Condition` | No                              | Conditions that must be true (IP range, MFA, time, tags) |
| `Sid`       | No                              | Human-readable identifier for the statement              |
| `Principal` | Only in resource-based policies | Who this statement applies to                            |

### 3.2 Common Condition Keys

| Condition Key                | Use Case                             |
| ---------------------------- | ------------------------------------ |
| `aws:SourceIp`               | Restrict by IP address               |
| `aws:MultiFactorAuthPresent` | Require MFA                          |
| `aws:PrincipalOrgID`         | Restrict to your AWS Organization    |
| `aws:RequestedRegion`        | Restrict to specific regions         |
| `s3:prefix`                  | Restrict S3 access to a key prefix   |
| `aws:TagKeys`                | Enforce tagging on resource creation |

---

## 4. Identity-Based vs Resource-Based Policies

| Aspect                | Identity-Based                                          | Resource-Based                                      |
| --------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| Attached to           | User, group, or role                                    | The resource itself (S3 bucket, SQS queue, KMS key) |
| Has `Principal` field | No (implicit -- it's whoever the policy is attached to) | Yes (specifies who is allowed)                      |
| Cross-account         | Requires role assumption on both sides                  | Can grant access directly to external account       |
| Example               | IAM user policy allowing `s3:GetObject`                 | S3 bucket policy allowing account B to read         |

**Cross-account access tip:** Resource-based policies are simpler for cross-account because the external principal does not need to assume a role. They just call the API directly and the resource policy grants access.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCrossAccountRead",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::111122223333:root"
      },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::shared-data-bucket/*"
    }
  ]
}
```

---

## 5. Roles for AWS Services

### 5.1 EC2 Instance Profiles

An instance profile is a container for an IAM role that you attach to an EC2 instance. The instance gets temporary credentials automatically via the instance metadata service.

```bash
# Create role, create instance profile, add role to profile
aws iam create-role --role-name ec2-app-role \
  --assume-role-policy-document file://ec2-trust.json

aws iam create-instance-profile --instance-profile-name ec2-app-profile

aws iam add-role-to-instance-profile \
  --instance-profile-name ec2-app-profile \
  --role-name ec2-app-role

# Launch EC2 with the instance profile
aws ec2 run-instances \
  --image-id ami-0abcdef1234567890 \
  --instance-type t3.micro \
  --iam-instance-profile Name=ec2-app-profile
```

The trust policy (`ec2-trust.json`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

### 5.2 Lambda Execution Roles

Every Lambda function needs an execution role. Lambda assumes this role when your function runs.

```bash
aws iam create-role --role-name lambda-exec-role \
  --assume-role-policy-document file://lambda-trust.json

# Attach the basic execution policy (CloudWatch Logs)
aws iam attach-role-policy \
  --role-name lambda-exec-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
```

### 5.3 ECS Task Roles

ECS has two role types:

| Role                    | Purpose                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| **Task execution role** | Lets ECS agent pull images from ECR and write logs to CloudWatch |
| **Task role**           | Lets your application code inside the container call AWS APIs    |

Do not confuse them. The execution role is for the infrastructure; the task role is for your code.

---

## 6. STS and Cross-Account Access

AWS Security Token Service (STS) issues **temporary credentials** when a principal assumes a role.

### 6.1 AssumeRole Flow

```html preview title="1 AssumeRole Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 AssumeRole Flow</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 1680ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1000px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 960px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>1 AssumeRole Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-iam-0-0-title 01-iam-0-0-desc">
        <title id="01-iam-0-0-title">1 AssumeRole Flow</title>
        <desc id="01-iam-0-0-desc">Sequence diagram for 6.1 AssumeRole Flow illustrating relationships across Account A (Caller), Account B (Target STS and Resource).</desc>
        <defs>
          <pattern id="01-iam-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-iam-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-iam-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-iam-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-iam-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-iam-0-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="350" y1="108" x2="350" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="556" y1="108" x2="556" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Account A to Account B">
          <line class="dd-line-link" x1="350" y1="152" x2="556" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-iam-0-0-arrow-link)"/>
          <rect class="dd-mask" x="391" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="453" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STS:ASSUMEROLE (ROL…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Account B to Account A">
          <line class="dd-line-accent" x1="556" y1="200" x2="350" y2="200" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-iam-0-0-arrow-accent)"/>
          <rect class="dd-mask" x="391" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="453" y="190" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TEMPORARY STS CREDE…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Account A to Account B">
          <line class="dd-line-link" x1="350" y1="248" x2="556" y2="248" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-iam-0-0-arrow-link)"/>
          <rect class="dd-mask" x="391" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="453" y="238" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S3:GETOBJECT (SIGNE…</text>
        </g>
        <rect class="dd-mask" x="280" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="280" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="288" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="304" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="350" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Account A</text>
        <text class="dd-txt-muted" x="350" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Caller</text>
        <rect class="dd-mask" x="476" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="476" y="32" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="484" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="498" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="556" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Account B</text>
        <text class="dd-txt-muted" x="556" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Target STS and Resource</text>
        <line class="dd-rule" x1="40" y1="320" x2="920" y2="320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="352" x2="68" y2="352" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-iam-0-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="352" x2="212" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-iam-0-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="352" x2="352" y2="352" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-iam-0-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

### 6.2 CLI Commands

```bash
# Check who you currently are
aws sts get-caller-identity

# Assume a role in another account
aws sts assume-role \
  --role-arn arn:aws:iam::111122223333:role/cross-account-reader \
  --role-session-name my-session

# Use the returned credentials
export AWS_ACCESS_KEY_ID=ASIA...
export AWS_SECRET_ACCESS_KEY=...
export AWS_SESSION_TOKEN=...

# Or use named profiles (preferred)
# In ~/.aws/config:
# [profile target-account]
# role_arn = arn:aws:iam::111122223333:role/cross-account-reader
# source_profile = default
aws s3 ls --profile target-account
```

---

## 7. Best Practices

### 7.1 Root Account Lockdown

- Enable MFA on the root account immediately
- Do not create access keys for root
- Use root only for tasks that require it (e.g., changing account settings, closing the account)
- Set up an IAM admin user or use IAM Identity Center for day-to-day work

### 7.2 Least Privilege

- Start with zero permissions, add only what is needed
- Use `Access Analyzer` to identify unused permissions
- Review and trim policies quarterly
- Never use `"Action": "*"` or `"Resource": "*"` in production

### 7.3 MFA Everywhere

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyAllExceptMFA",
      "Effect": "Deny",
      "NotAction": [
        "iam:CreateVirtualMFADevice",
        "iam:EnableMFADevice",
        "iam:ListMFADevices",
        "sts:GetSessionToken"
      ],
      "Resource": "*",
      "Condition": {
        "BoolIfExists": {
          "aws:MultiFactorAuthPresent": "false"
        }
      }
    }
  ]
}
```

### 7.4 Service Control Policies (SCPs)

SCPs are guardrails at the AWS Organizations level. They restrict what any account in the organization can do, even if the account's IAM policies allow it.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyNonApprovedRegions",
      "Effect": "Deny",
      "Action": "*",
      "Resource": "*",
      "Condition": {
        "StringNotEquals": {
          "aws:RequestedRegion": ["us-east-1", "us-west-2", "eu-west-1"]
        }
      }
    }
  ]
}
```

**Key point:** SCPs do not grant permissions. They only restrict. An identity needs both the SCP to allow the action AND an IAM policy to grant it.

---

## 8. Essential CLI Commands

```bash
# User management
aws iam create-user --user-name alice
aws iam delete-user --user-name alice
aws iam list-users --output table

# Policy management
aws iam create-policy --policy-name my-policy --policy-document file://policy.json
aws iam attach-user-policy --user-name alice --policy-arn arn:aws:iam::123456789012:policy/my-policy
aws iam attach-role-policy --role-name my-role --policy-arn arn:aws:iam::aws:policy/ReadOnlyAccess
aws iam list-attached-role-policies --role-name my-role

# Role management
aws iam create-role --role-name my-role --assume-role-policy-document file://trust.json
aws iam list-roles --query 'Roles[].RoleName'

# Identity verification
aws sts get-caller-identity

# Simulate a policy (test without actually calling the API)
aws iam simulate-principal-policy \
  --policy-source-arn arn:aws:iam::123456789012:user/alice \
  --action-names s3:GetObject \
  --resource-arns arn:aws:s3:::my-bucket/file.txt

# Generate credential report
aws iam generate-credential-report
aws iam get-credential-report --output text --query Content | base64 -d
```

---

## 9. Common Gotchas

### 9.1 Policy Evaluation Logic

IAM starts every request at **default implicit deny** and evaluates applicable policies in strict order:

```
1. Explicit Deny anywhere?  --> YES --> DENY (game over)
2. Org SCP / RCP allows?    --> NO  --> DENY (implicit)
3. Resource-based Allow?    --> YES --> ALLOW (same-account direct principal)
                            --> NO  --> DENY (if cross-account; requires BOTH sides)
4. Permissions boundary?    --> NO  --> DENY (implicit, if boundary is attached)
5. Session policy?          --> NO  --> DENY (implicit, if session policy is passed)
6. Identity-based Allow?    --> YES --> ALLOW
7. None of the above        --> DENY (default implicit deny)
```

**The golden rules:**
- An explicit `Deny` in **any** policy always wins -- nothing can override it.
- **Same-account** access is a **union** (`Resource Policy ∪ Effective Identity Policy`), whereas **cross-account** access is an **intersection** (`Resource Policy ∩ Effective Identity Policy`) requiring explicit `Allow` on both accounts.

```html preview title="IAM Policy Evaluation & Cross-Account Decision Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.4;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .mode-group { display: inline-flex; background: var(--panel-alt); border: 1px solid var(--border); border-radius: 6px; padding: 2px; gap: 2px; }
  .mode-btn {
    border: 0; background: transparent; color: var(--muted); font: inherit;
    font-weight: 600; font-size: 12px; padding: 4px 10px; border-radius: 4px; cursor: pointer;
  }
  .mode-btn.active { background: var(--accent); color: #ffffff; }
  .presets { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .preset-lbl { font-size: 11px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; margin-right: 2px; }
  .preset-btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    font: inherit; font-size: 11.5px; padding: 3px 8px; border-radius: 5px; cursor: pointer;
  }
  .preset-btn:hover { border-color: var(--accent); color: var(--accent); }
  .gates-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 126px), 1fr));
    gap: 7px;
  }
  .gate-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 7px;
    padding: 7px 8px; cursor: pointer; text-align: left; font: inherit; color: var(--ink);
    display: flex; flex-direction: column; gap: 3px; transition: border-color 0.15s, transform 0.1s;
  }
  .gate-card:hover { border-color: var(--accent); }
  .gate-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
  .gate-step { font-size: 10.5px; font-weight: 700; color: var(--muted); font-variant-numeric: tabular-nums; }
  .pill {
    font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 99px;
    letter-spacing: 0.03em; font-variant-numeric: tabular-nums;
  }
  .pill.good { background: color-mix(in srgb, var(--good) 16%, transparent); color: var(--good); border: 1px solid color-mix(in srgb, var(--good) 40%, transparent); }
  .pill.bad { background: color-mix(in srgb, var(--bad) 16%, transparent); color: var(--bad); border: 1px solid color-mix(in srgb, var(--bad) 40%, transparent); }
  .pill.warn { background: color-mix(in srgb, var(--warn) 16%, transparent); color: var(--warn); border: 1px solid color-mix(in srgb, var(--warn) 40%, transparent); }
  .pill.neutral { background: var(--panel-alt); color: var(--muted); border: 1px solid var(--border); }
  .gate-name { font-weight: 600; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gate-sub { font-size: 10.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .canvas-box {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px 6px;
  }
  svg { display: block; width: 100%; height: auto; }
  .flow-active { stroke-dasharray: 6 5; animation: dashMove 0.85s linear infinite; }
  @keyframes dashMove { to { stroke-dashoffset: -22; } }
  .footer-bar {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 12px; align-items: center;
  }
  .verdict-box { display: flex; align-items: center; gap: 10px; }
  .verdict-badge {
    font-weight: 800; font-size: 12.5px; padding: 5px 10px; border-radius: 6px;
    letter-spacing: 0.03em; white-space: nowrap; font-variant-numeric: tabular-nums;
  }
  .verdict-badge.allow { background: color-mix(in srgb, var(--good) 16%, transparent); color: var(--good); border: 1px solid var(--good); }
  .verdict-badge.deny { background: color-mix(in srgb, var(--bad) 16%, transparent); color: var(--bad); border: 1px solid var(--bad); }
  .reason-txt { font-size: 12px; color: var(--ink); }
  .reason-txt span { color: var(--muted); font-size: 11.5px; display: block; }
  .formula-box {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px;
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 6px;
    padding: 6px 9px; color: var(--ink); font-variant-numeric: tabular-nums;
    display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
  }
  .formula-meta { color: var(--muted); font-size: 11px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="mode-group" role="tablist" aria-label="Account Topology">
      <button type="button" class="mode-btn active" id="btnSame" onclick="setMode('same')">Same-Account (Union: R &cup; I)</button>
      <button type="button" class="mode-btn" id="btnCross" onclick="setMode('cross')">Cross-Account (Intersection: R &cap; I)</button>
    </div>
    <div class="presets">
      <span class="preset-lbl">Presets:</span>
      <button type="button" class="preset-btn" onclick="applyPreset('std')">Standard Allow</button>
      <button type="button" class="preset-btn" onclick="applyPreset('bucketUnion')">Bucket Policy Only</button>
      <button type="button" class="preset-btn" onclick="applyPreset('crossFail')">Cross-Acct No Bucket Allow</button>
      <button type="button" class="preset-btn" onclick="applyPreset('boundaryCap')">Boundary Block</button>
      <button type="button" class="preset-btn" onclick="applyPreset('explicitDeny')">Explicit Deny</button>
    </div>
  </div>

  <div class="gates-grid" id="gatesGrid"></div>

  <div class="canvas-box">
    <svg id="pipelineSvg" viewBox="0 0 900 212" role="img" aria-label="AWS IAM six-stage policy evaluation decision pipeline"></svg>
  </div>

  <div class="footer-bar">
    <div class="verdict-box">
      <div id="verdictBadge" class="verdict-badge allow">FINAL ALLOW</div>
      <div class="reason-txt" id="reasonTxt"></div>
    </div>
    <div class="formula-box">
      <span id="formulaExpr"></span>
      <span class="formula-meta" id="metricsMeta"></span>
    </div>
  </div>
</div>

<script>
(function() {
  var state = {
    mode: 'same', // 'same' | 'cross'
    explicitDeny: false,  // false = No Deny, true = Explicit Deny present
    scp: true,            // true = Allow, false = Omit
    resource: false,      // true = Allow principal, false = Omit
    boundary: 'unset',    // 'unset' | 'allow' | 'omit'
    session: 'unset',     // 'unset' | 'allow' | 'omit'
    identity: true        // true = Allow, false = Omit
  };

  var gateDefs = [
    { key: 'explicitDeny', step: 'G1', name: 'Explicit Deny', sub: 'Any policy Statement' },
    { key: 'scp',          step: 'G2', name: 'Org SCP',       sub: 'Account guardrail ceiling' },
    { key: 'resource',     step: 'G3', name: 'Resource Policy', sub: 'S3 bucket / KMS key policy' },
    { key: 'boundary',     step: 'G4', name: 'Perm. Boundary', sub: 'Max role/user cap' },
    { key: 'session',      step: 'G5', name: 'Session Policy', sub: 'STS AssumeRole --policy' },
    { key: 'identity',     step: 'G6', name: 'Identity Policy', sub: 'Attached role/user policy' }
  ];

  window.setMode = function(m) {
    state.mode = m;
    document.getElementById('btnSame').classList.toggle('active', m === 'same');
    document.getElementById('btnCross').classList.toggle('active', m === 'cross');
    render();
  };

  window.toggleGate = function(key) {
    if (key === 'explicitDeny') state.explicitDeny = !state.explicitDeny;
    else if (key === 'scp') state.scp = !state.scp;
    else if (key === 'resource') state.resource = !state.resource;
    else if (key === 'identity') state.identity = !state.identity;
    else if (key === 'boundary' || key === 'session') {
      var order = ['unset', 'allow', 'omit'];
      state[key] = order[(order.indexOf(state[key]) + 1) % 3];
    }
    render();
  };

  window.applyPreset = function(name) {
    if (name === 'std') {
      state = { mode: 'same', explicitDeny: false, scp: true, resource: false, boundary: 'unset', session: 'unset', identity: true };
    } else if (name === 'bucketUnion') {
      state = { mode: 'same', explicitDeny: false, scp: true, resource: true, boundary: 'unset', session: 'unset', identity: false };
    } else if (name === 'crossFail') {
      state = { mode: 'cross', explicitDeny: false, scp: true, resource: false, boundary: 'allow', session: 'unset', identity: true };
    } else if (name === 'boundaryCap') {
      state = { mode: 'same', explicitDeny: false, scp: true, resource: false, boundary: 'omit', session: 'unset', identity: true };
    } else if (name === 'explicitDeny') {
      state = { mode: 'same', explicitDeny: true, scp: true, resource: true, boundary: 'allow', session: 'allow', identity: true };
    }
    document.getElementById('btnSame').classList.toggle('active', state.mode === 'same');
    document.getElementById('btnCross').classList.toggle('active', state.mode === 'cross');
    render();
  };

  function evaluate() {
    // Returns decision trace: steps visited, shortCircuit, unionJump, stopIndex, allowed, denyKind, reason
    if (state.explicitDeny) {
      return { stop: 0, allowed: false, denyKind: 'EXPLICIT DENY', unionJump: false,
        reason: 'Halted at G1: An explicit "Effect": "Deny" overrides every Allow across SCP, Resource, and Identity policies.' };
    }
    if (!state.scp) {
      return { stop: 1, allowed: false, denyKind: 'IMPLICIT DENY (SCP)', unionJump: false,
        reason: 'Halted at G2: AWS Organizations SCP omitted s3:GetObject, blocking member account 111122223333.' };
    }
    if (state.mode === 'same' && state.resource) {
      return { stop: 2, allowed: true, denyKind: null, unionJump: true,
        reason: 'Short-circuit ALLOW at G3: Same-account Resource Policy directly grants principal access (Union R ∪ I).' };
    }
    if (state.mode === 'cross' && !state.resource) {
      return { stop: 2, allowed: false, denyKind: 'IMPLICIT DENY (CROSS-ACCT)', unionJump: false,
        reason: 'Halted at G3: Cross-account access requires target bucket 222233334444 Resource Policy to explicitly Allow principal.' };
    }
    if (state.boundary === 'omit') {
      return { stop: 3, allowed: false, denyKind: 'IMPLICIT DENY (BOUNDARY)', unionJump: false,
        reason: 'Halted at G4: Attached Permissions Boundary omits s3:GetObject, capping maximum identity permissions.' };
    }
    if (state.session === 'omit') {
      return { stop: 4, allowed: false, denyKind: 'IMPLICIT DENY (SESSION)', unionJump: false,
        reason: 'Halted at G5: STS inline Session Policy omits s3:GetObject, narrowing assumed-role credentials.' };
    }
    if (!state.identity) {
      return { stop: 5, allowed: false, denyKind: 'DEFAULT IMPLICIT DENY', unionJump: false,
        reason: 'Halted at G6: Neither Identity Policy nor same-account Resource Policy granted Allow; default deny applies.' };
    }
    return { stop: 5, allowed: true, denyKind: null, unionJump: false,
      reason: state.mode === 'cross'
        ? 'All 6 gates passed: Target Resource Policy AND caller Identity/Boundary/SCP intersection both grant s3:GetObject.'
        : 'All 6 gates passed: Identity Policy grants s3:GetObject within SCP, Boundary, and Session ceilings.' };
  }

  function pillForGate(key) {
    if (key === 'explicitDeny') {
      return state.explicitDeny ? { txt: 'DENY HIT', cls: 'bad' } : { txt: 'NONE', cls: 'good' };
    }
    if (key === 'scp') {
      return state.scp ? { txt: 'ALLOW', cls: 'good' } : { txt: 'OMIT', cls: 'bad' };
    }
    if (key === 'resource') {
      if (state.resource) return { txt: 'ALLOW', cls: 'good' };
      return state.mode === 'cross' ? { txt: 'OMIT (REQ)', cls: 'bad' } : { txt: 'OMIT', cls: 'neutral' };
    }
    if (key === 'boundary' || key === 'session') {
      if (state[key] === 'unset') return { txt: 'NOT SET', cls: 'neutral' };
      if (state[key] === 'allow') return { txt: 'ALLOW', cls: 'good' };
      return { txt: 'OMIT', cls: 'bad' };
    }
    return state.identity ? { txt: 'ALLOW', cls: 'good' } : { txt: 'OMIT', cls: 'warn' };
  }

  function renderCards() {
    var grid = document.getElementById('gatesGrid');
    var html = '';
    for (var i = 0; i < gateDefs.length; i++) {
      var g = gateDefs[i];
      var p = pillForGate(g.key);
      html += '<button type="button" class="gate-card" onclick="toggleGate(\'' + g.key + '\')">' +
        '<div class="gate-top"><span class="gate-step">' + g.step + '</span><span class="pill ' + p.cls + '">' + p.txt + '</span></div>' +
        '<div class="gate-name">' + g.name + '</div>' +
        '<div class="gate-sub">' + g.sub + '</div>' +
        '</button>';
    }
    grid.innerHTML = html;
  }

  function renderSvg(ev) {
    var svg = document.getElementById('pipelineSvg');
    var xs = [108, 222, 336, 450, 564, 678];
    var gw = 98, gh = 64, gy = 64;
    var out = '';

    // Defs for arrowheads
    out += '<defs>' +
      '<marker id="arrGood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--good)"/></marker>' +
      '<marker id="arrBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--bad)"/></marker>' +
      '<marker id="arrAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--accent)"/></marker>' +
      '<marker id="arrMut" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--border)"/></marker>' +
      '</defs>';

    // Caller Request Box on far left
    var targetAcct = state.mode === 'same' ? '111122223333' : '222233334444';
    out += '<rect x="8" y="58" width="84" height="76" rx="7" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.5"/>';
    out += '<text x="50" y="77" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent)">API REQUEST</text>';
    out += '<text x="50" y="93" text-anchor="middle" font-size="9.5" font-family="monospace" fill="var(--ink)">s3:GetObject</text>';
    out += '<text x="50" y="108" text-anchor="middle" font-size="8.8" fill="var(--muted)">Src: 1111..3333</text>';
    out += '<text x="50" y="121" text-anchor="middle" font-size="8.8" fill="var(--muted)">Dst: ' + (state.mode === 'same' ? '1111..3333' : '2222..4444') + '</text>';

    // Top Same-Account Union Bypass Arc (from G3 center x=385 to Final Allow x=838)
    var unionActive = ev.unionJump;
    var unionStroke = unionActive ? 'var(--good)' : 'var(--border)';
    var unionDash = unionActive ? 'class="flow-active"' : 'stroke-dasharray="4 4"';
    out += '<path d="M 385 64 C 385 16, 838 16, 838 56" fill="none" stroke="' + unionStroke + '" stroke-width="' + (unionActive ? 2.4 : 1.2) + '" ' + unionDash + ' marker-end="url(#' + (unionActive ? 'arrGood' : 'arrMut') + ')"/>';
    out += '<rect x="488" y="10" width="236" height="18" rx="4" fill="var(--panel)" stroke="' + unionStroke + '" stroke-width="1"/>';
    out += '<text x="606" y="22.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (unionActive ? 'var(--good)' : 'var(--muted)') + '">' +
      (state.mode === 'same' ? 'SAME-ACCOUNT UNION BYPASS (R ∪ I)' : 'CROSS-ACCOUNT: BYPASS LOCKED (NEEDS R ∩ I)') + '</text>';

    // Bottom Deny Bus Rail
    var denyBusActive = !ev.allowed;
    out += '<rect x="108" y="166" width="778" height="34" rx="6" fill="' +
      (denyBusActive ? 'color-mix(in srgb, var(--bad) 11%, var(--panel-alt))' : 'var(--panel-alt)') +
      '" stroke="' + (denyBusActive ? 'var(--bad)' : 'var(--border)') + '" stroke-width="' + (denyBusActive ? 1.6 : 1) + '"/>';
    out += '<text x="497" y="187" text-anchor="middle" font-size="11" font-weight="700" fill="' + (denyBusActive ? 'var(--bad)' : 'var(--muted)') + '">' +
      (denyBusActive ? ('SHORT-CIRCUIT -> ' + ev.denyKind + ' (HTTP 403 AccessDenied)') : 'DENY TERMINATION RAIL (Default Implicit Deny if unpermitted)') + '</text>';

    // Entry wire Caller -> G1
    out += '<line x1="92" y1="96" x2="' + xs[0] + '" y2="96" stroke="var(--accent)" stroke-width="2.2" class="flow-active" marker-end="url(#arrAcc)"/>';

    // Render 6 Gate Boxes + Horizontal & Drop Wires
    for (var i = 0; i < 6; i++) {
      var gx = xs[i];
      var g = gateDefs[i];
      var p = pillForGate(g.key);
      var reached = i <= ev.stop && !(ev.unionJump && i > 2);
      var passed = reached && (i < ev.stop || (i === ev.stop && ev.allowed));
      var failedHere = (!ev.allowed && ev.stop === i);

      var borderCol = 'var(--border)';
      var fillCol = 'var(--panel-alt)';
      if (failedHere) {
        borderCol = 'var(--bad)';
        fillCol = 'color-mix(in srgb, var(--bad) 12%, var(--panel))';
      } else if (passed) {
        borderCol = (ev.unionJump && i === 2) ? 'var(--good)' : 'var(--accent)';
        fillCol = 'var(--panel)';
      }

      out += '<g style="cursor:pointer" onclick="toggleGate(\'' + g.key + '\')">';
      out += '<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" rx="7" fill="' + fillCol + '" stroke="' + borderCol + '" stroke-width="' + (reached ? 1.8 : 1.1) + '" opacity="' + (reached ? 1 : 0.52) + '"/>';
      out += '<text x="' + (gx + 8) + '" y="' + (gy + 16) + '" font-size="9.5" font-weight="700" fill="var(--muted)">' + g.step + '</text>';
      var statusCol = p.cls === 'good' ? 'var(--good)' : (p.cls === 'bad' ? 'var(--bad)' : (p.cls === 'warn' ? 'var(--warn)' : 'var(--muted)'));
      out += '<text x="' + (gx + gw - 7) + '" y="' + (gy + 16) + '" text-anchor="end" font-size="9" font-weight="700" fill="' + statusCol + '">' + p.txt + '</text>';
      out += '<text x="' + (gx + gw / 2) + '" y="' + (gy + 37) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + g.name + '</text>';
      var ruleHint = i === 0 ? 'Deny -> Stop' : (i === 2 ? (state.mode === 'same' ? 'Union Grant' : 'Must Allow') : 'Ceiling Check');
      if (i === 5) ruleHint = 'Principal Grant';
      out += '<text x="' + (gx + gw / 2) + '" y="' + (gy + 52) + '" text-anchor="middle" font-size="9" fill="var(--muted)">' + ruleHint + '</text>';
      out += '</g>';

      // Wire to next gate (or to Final Allow box for i===5)
      if (i < 5) {
        var wireActive = passed && !(ev.unionJump && i === 2);
        out += '<line x1="' + (gx + gw) + '" y1="96" x2="' + xs[i + 1] + '" y2="96" stroke="' +
          (wireActive ? 'var(--accent)' : 'var(--border)') + '" stroke-width="' + (wireActive ? 2.2 : 1.2) + '" ' +
          (wireActive ? 'class="flow-active" marker-end="url(#arrAcc)"' : 'marker-end="url(#arrMut)"') + '/>';
      } else {
        var finalAllowWire = ev.allowed && !ev.unionJump;
        out += '<line x1="' + (gx + gw) + '" y1="96" x2="792" y2="96" stroke="' +
          (finalAllowWire ? 'var(--good)' : 'var(--border)') + '" stroke-width="' + (finalAllowWire ? 2.4 : 1.2) + '" ' +
          (finalAllowWire ? 'class="flow-active" marker-end="url(#arrGood)"' : 'marker-end="url(#arrMut)"') + '/>';
      }

      // Drop wire to Deny Rail
      var dropActive = failedHere;
      out += '<line x1="' + (gx + gw / 2) + '" y1="' + (gy + gh) + '" x2="' + (gx + gw / 2) + '" y2="166" stroke="' +
        (dropActive ? 'var(--bad)' : 'var(--border)') + '" stroke-width="' + (dropActive ? 2.3 : 1) + '" ' +
        (dropActive ? 'class="flow-active" marker-end="url(#arrBad)"' : 'stroke-dasharray="2 3"') + '/>';
    }

    // Final ALLOW Sink Box on right (x=792..888)
    var allowGlow = ev.allowed;
    out += '<rect x="792" y="58" width="96" height="76" rx="7" fill="' +
      (allowGlow ? 'color-mix(in srgb, var(--good) 14%, var(--panel))' : 'var(--panel-alt)') +
      '" stroke="' + (allowGlow ? 'var(--good)' : 'var(--border)') + '" stroke-width="' + (allowGlow ? 2 : 1.2) + '" opacity="' + (allowGlow ? 1 : 0.55) + '"/>';
    out += '<text x="840" y="84" text-anchor="middle" font-size="10" font-weight="800" fill="' + (allowGlow ? 'var(--good)' : 'var(--muted)') + '">DECISION</text>';
    out += '<text x="840" y="103" text-anchor="middle" font-size="13" font-weight="800" fill="' + (allowGlow ? 'var(--good)' : 'var(--muted)') + '">ALLOW</text>';
    out += '<text x="840" y="120" text-anchor="middle" font-size="9" fill="var(--muted)">HTTP 200 OK</text>';

    svg.innerHTML = out;
  }

  function renderFooter(ev) {
    var badge = document.getElementById('verdictBadge');
    badge.className = 'verdict-badge ' + (ev.allowed ? 'allow' : 'deny');
    badge.textContent = ev.allowed ? 'FINAL ALLOW' : ev.denyKind;

    var r = document.getElementById('reasonTxt');
    r.innerHTML = '<strong>' + (ev.allowed ? 'Access Granted' : 'Access Denied') + '</strong><span>' + ev.reason + '</span>';

    var bVal = state.boundary === 'omit' ? '0' : '1';
    var sVal = state.session === 'omit' ? '0' : '1';
    var effId = (state.identity && state.boundary !== 'omit' && state.session !== 'omit') ? '1' : '0';
    var expr = state.mode === 'same'
      ? '!Deny(' + (state.explicitDeny ? '0' : '1') + ') & SCP(' + (state.scp ? '1' : '0') + ') & [Res(' + (state.resource ? '1' : '0') + ') | EffId(' + effId + ')]'
      : '!Deny(' + (state.explicitDeny ? '0' : '1') + ') & SCP(' + (state.scp ? '1' : '0') + ') & Res(' + (state.resource ? '1' : '0') + ') & Bnd(' + bVal + ') & Ses(' + sVal + ') & Id(' + (state.identity ? '1' : '0') + ')';
    document.getElementById('formulaExpr').textContent = expr + ' = ' + (ev.allowed ? '1' : '0');
    document.getElementById('metricsMeta').textContent = 'Gates evaluated: ' + (ev.stop + 1) + ' / 6';
  }

  function render() {
    var ev = evaluate();
    renderCards();
    renderSvg(ev);
    renderFooter(ev);
  }

  render();
})();
</script>
</body>
</html>
```

### 9.2 Permission Boundaries

A permission boundary limits the **maximum permissions** an IAM entity can have. Even if a policy grants `s3:*`, a permission boundary restricting to `s3:GetObject` means the entity can only read.

Use boundaries to let developers create their own roles without accidentally granting admin access.

### 9.3 Wildcard Pitfalls

**Dangerous -- grants all actions on all resources:**

```json
{
  "Effect": "Allow",
  "Action": "*",
  "Resource": "*"
}
```

**Still dangerous -- grants all S3 actions (including `s3:DeleteBucket`) on all buckets:**

```json
{
  "Effect": "Allow",
  "Action": "s3:*",
  "Resource": "*"
}
```

**Scoped -- restricted to specific actions on a single bucket's objects:**

```json
{
  "Effect": "Allow",
  "Action": ["s3:GetObject", "s3:PutObject"],
  "Resource": "arn:aws:s3:::my-app-bucket/*"
}
```

### 9.4 Access Keys Rotation

- Access keys do not expire by default
- Rotate keys every 90 days
- Use `aws iam generate-credential-report` to audit key age
- Better yet, stop using access keys entirely -- use roles and SSO

### 9.5 The "New Account" Trap

A brand-new IAM user has **zero permissions** by default. They cannot even see the console dashboard. This is by design (default deny). Always attach policies before handing out credentials.

---

## 10. Quick Reference: Trust Policy Templates

### EC2

```json
{ "Service": "ec2.amazonaws.com" }
```

### Lambda

```json
{ "Service": "lambda.amazonaws.com" }
```

### ECS Tasks

```json
{ "Service": "ecs-tasks.amazonaws.com" }
```

### Cross-Account

```json
{ "AWS": "arn:aws:iam::TARGET_ACCOUNT_ID:root" }
```

### SAML Federation

```json
{ "Federated": "arn:aws:iam::ACCOUNT_ID:saml-provider/PROVIDER_NAME" }
```

Each of these goes in the `Principal` field of the role's trust policy (the `AssumeRolePolicyDocument`).
