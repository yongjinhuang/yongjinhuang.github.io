# Cloud Services Daily Operations Guide

A practical guide for the Suppr team on how each cloud service is used day-to-day. For full architecture topology, Helm environment matrices, and infrastructure risk analysis, see [OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md).

---

## 1. Xinnet (DNS)

**What it does**: Manages all `*.wilddata.cn` DNS records.

**When you touch it**:

- Adding a new subdomain (e.g., `newservice.wilddata.cn`)
- Changing where a subdomain points (e.g., migrating to a new CLB)

**How to use**:

1. Log in to Xinnet console
2. Navigate to domain management → `wilddata.cn`
3. Add/edit DNS records:
   - **A record**: Points subdomain to an IP (e.g., CLB IP)
   - **CNAME record**: Points subdomain to another domain (e.g., EdgeOne CNAME for CDN)
4. TTL: Use 600s (10 min) for records you might change; 3600s (1 hour) for stable ones

**Common tasks**:
| Task | Record Type | Example |
|------|------------|---------|
| New subdomain → CLB | A | `newapp.wilddata.cn → <CLB IP>` |
| New subdomain → EdgeOne | CNAME | `newapp.wilddata.cn → <EdgeOne CNAME>` |
| Verify domain ownership | TXT | `_acme-challenge.wilddata.cn → <verification string>` |

**Gotcha**: DNS changes can take up to the TTL duration to propagate. If you just changed a record and it's not working, wait for the old TTL to expire.

---

## 2. EdgeOne (WAF + CDN + SSL)

**What it does**: Sits in front of the entire `*.wilddata.cn` domain. Provides three functions:

1. **WAF** — Blocks malicious traffic before it reaches your servers
2. **CDN** — Caches page-level responses at edge nodes close to users
3. **SSL** — Auto-provisions and renews HTTPS certificates for all subdomains

**When you touch it**:

- A new attack pattern is hitting the site
- You need to purge cached pages after a deployment
- Adding a new subdomain that needs protection
- Debugging why a page shows stale content

**How to use**:

### Adding a new subdomain

1. Log in to EdgeOne console
2. Go to Site → Domain Management
3. Add the new subdomain
4. EdgeOne provides a CNAME — add this to Xinnet DNS
5. SSL certificate is auto-provisioned (no manual cert needed)

### Blocking an attack

1. Go to Security → WAF Rules
2. Create a custom rule:
   - Match condition: IP range, User-Agent pattern, request path, etc.
   - Action: Block / Challenge / Rate Limit
3. For emergency blocking, use the IP blocklist for immediate effect

### Purging cache

1. Go to Cache → Purge
2. Choose scope:
   - **URL purge**: Specific page (e.g., `https://suppr.wilddata.cn/some-page`)
   - **Prefix purge**: All pages under a path (e.g., `https://suppr.wilddata.cn/share/*`)
   - **Full purge**: Everything (use sparingly — causes origin traffic spike)
3. Cache usually clears within 30 seconds

### Checking traffic / attacks

1. Go to Analytics → Traffic Analysis for request volume, bandwidth, status codes
2. Go to Security → Security Analytics for blocked attacks, top attacker IPs
3. Useful filters: Time range, domain, attack type

**Gotcha**: If a user reports seeing old content after a deployment, it's likely cached by EdgeOne. Purge the specific URL first before investigating further.

---

## 3. Tencent CDN (Static Assets)

**What it does**: Serves `/_next/static/*` files (JS bundles, CSS, fonts) from a **dedicated CDN domain**, separate from EdgeOne. The Next.js frontend (`suppr-fed`) sets `assetPrefix` to this CDN domain.

**When you touch it**:

- Rarely — Next.js static assets are immutable (content-hashed filenames), so cache invalidation is almost never needed
- If you change the CDN domain or need to debug asset loading failures

**How to use**:

### Checking CDN status

1. Log in to Tencent CDN console
2. Go to Domain Management → select the CDN domain
3. Check: Origin server configuration, cache rules, HTTPS settings

### Cache rules (should already be set)

```
/_next/static/*  →  Cache-Control: max-age=31536000 (1 year)
```

Since filenames contain content hashes (e.g., `main-abc123.js`), a 1-year TTL is safe. New deploys generate new filenames, so old cached files simply stop being requested.

### Debugging asset loading

1. Open browser DevTools → Network tab
2. Check if `/_next/static/*` requests are hitting the CDN domain
3. Check response headers: `X-Cache: HIT` means CDN served it; `MISS` means it went to origin
4. If assets fail to load, check CDN origin configuration points to the correct K8s service

**Gotcha**: After changing `assetPrefix` in `next.config.ts`, you must rebuild and redeploy `suppr-fed`. The prefix is baked into the HTML at build time.

---

## 4. CLB (Cloud Load Balancer)

**What it does**: Single entry point for all K8s traffic. Routes requests by subdomain to the NGINX Ingress Controller inside TKE.

**When you touch it**:

- Adding a new subdomain that needs to reach K8s
- Debugging connectivity issues (requests not reaching pods)
- Checking listener health and connection counts

**How to use**:

### Viewing current configuration

1. Log in to Tencent Cloud → CLB console
2. Find the CLB instance
3. Check **Listeners**: Each listener maps a port + protocol to a backend (K8s node)
4. Check **Health status**: Green = healthy, Red = backend unreachable

### Adding a new subdomain route

The CLB itself doesn't route by subdomain — it forwards all traffic to the NGINX Ingress Controller, which does the routing. So to add a new subdomain:

1. **DNS**: Add the subdomain in Xinnet pointing to CLB IP (or EdgeOne CNAME)
2. **EdgeOne**: Add the subdomain if it needs WAF protection
3. **Ingress**: Create a K8s Ingress resource for the new subdomain (see TKE section)
4. CLB doesn't need changes unless you need a new port/protocol

### Monitoring

- Check **Active connections** — if approaching the limit, consider upgrading CLB tier
- Check **Bandwidth** — spikes may indicate an attack (should be caught by EdgeOne first)

**Gotcha**: The CLB handles ALL subdomains and ALL environments on a single instance. Be careful with configuration changes — a mistake affects everything.

---

## 5. TKE (Tencent Kubernetes Engine)

**What it does**: Hosts all stateless services (backend, consumer, frontend, API gateway, payment, gotenberg). Environments are separated by K8s namespaces.

**When you touch it**:

- Deploying new versions (via Orbit CD, but sometimes manual kubectl)
- Scaling replicas up/down
- Debugging pod crashes or restarts
- Checking logs and resource usage

**How to use**:

### Checking pod status

```bash
# All pods in production
kubectl get pods -n production

# Detailed info on a specific pod
kubectl describe pod <pod-name> -n production

# Check why a pod is restarting
kubectl logs <pod-name> -n production --previous
```

### Scaling

```bash
# Scale backend to 10 replicas
kubectl scale deployment suppr-backend -n production --replicas=10

# Scale consumer (be careful — affects Kafka partition assignment)
kubectl scale deployment suppr-consumer -n production --replicas=2
```

Note: Scaling via `kubectl` is temporary. For permanent changes, update the Helm values file and redeploy.

### Deploying via Orbit CD

1. Jenkins builds and pushes the Docker image
2. Go to Coding.net → CD → Orbit
3. Select the application (e.g., `helm-suppr-backend`)
4. Select the environment (test or production)
5. Select the version (image tag)
6. Click Deploy → rolling update begins
7. Monitor: `kubectl rollout status deployment/suppr-backend -n production`

### Deploying manually (emergency)

```bash
# Update image directly (bypasses Helm)
kubectl set image deployment/suppr-backend suppr-backend=<registry>/<image>:<tag> -n production

# Watch rollout
kubectl rollout status deployment/suppr-backend -n production

# Rollback if something goes wrong
kubectl rollout undo deployment/suppr-backend -n production
```

### Adding a new Ingress route

```yaml
# Example: Route new-service.wilddata.cn to a K8s service
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: new-service-ingress
  namespace: production
  annotations:
    kubernetes.io/ingress.class: nginx
spec:
  rules:
    - host: new-service.wilddata.cn
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: new-service
                port:
                  number: 8080
```

### Checking resource usage

```bash
# CPU and memory per pod
kubectl top pods -n production

# Per node
kubectl top nodes
```

### Common debugging

| Symptom                         | Check                                                                   |
| ------------------------------- | ----------------------------------------------------------------------- |
| Pod stuck in `CrashLoopBackOff` | `kubectl logs <pod> -n production --previous`                           |
| Pod stuck in `Pending`          | `kubectl describe pod <pod>` — usually node affinity or resource limits |
| Pod stuck in `ImagePullBackOff` | Image pull secret expired or image tag doesn't exist                    |
| 502 errors from Ingress         | Pod not ready — check readiness probe and logs                          |
| Slow responses                  | `kubectl top pods` — check if CPU/memory is maxed out                   |

**Gotcha**: Node affinity currently pins pods to 2 specific nodes. If a node is down, pods won't reschedule elsewhere.

---

## 6. COS (Cloud Object Storage)

**What it does**: Stores user-uploaded files, translated documents, avatars, and shared images. Two types of buckets: private (signed URLs) and public (open read access).

**When you touch it**:

- Checking if a file exists or debugging upload failures
- Cleaning up orphaned files
- Managing bucket permissions or lifecycle rules

**How to use**:

### Browsing files

1. Log in to Tencent COS console
2. Select the bucket (private or public)
3. Browse the file tree or search by path/prefix
4. Click a file to see metadata (size, type, upload time, URL)

### Generating a signed URL (for debugging)

1. Find the file in the console
2. Click "Get Temporary URL"
3. Set expiration (default: 1 hour)
4. Copy the URL — this is what the backend generates for users via the MinIO SDK

### File lifecycle

- Private files: Signed URLs expire after 24 hours (configured in backend)
- Public files: Accessible permanently via public URL
- No automatic cleanup rules currently — orphaned files accumulate

### Using COSCMD (CLI tool)

```bash
# Install
pip install coscmd

# Configure (use your COS credentials)
coscmd config -a <SecretId> -s <SecretKey> -b <bucket> -r ap-shanghai

# List files
coscmd list /production/

# Download a file
coscmd download /production/path/to/file.pdf ./local-file.pdf

# Upload a file
coscmd upload ./local-file.pdf /production/path/to/file.pdf

# Delete a file
coscmd delete /production/path/to/file.pdf
```

**Gotcha**: The backend uses MinIO SDK (S3-compatible) to talk to COS. If COS API changes or credentials rotate, update the Helm values for `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET`.

---

## 7. Tencent Cloud Log Service (CLS)

**What it does**: Collects stdout/stderr from all K8s pods. Enables centralized log search without `kubectl logs`.

**When you touch it**:

- Debugging production issues
- Searching logs across multiple pods/services
- Checking error frequency over time

**How to use**:

### Searching logs

1. Log in to CLS console
2. Select the log topic (mapped to K8s namespace)
3. Use the search bar with query syntax:

```
# Find errors in suppr-backend
container_name:suppr-backend AND level:ERROR

# Search by user ID
uid:abc123-def456

# Search by session ID
fileTranslationSessionId:xyz789

# Find slow operations (logs with "took" keyword)
"took" AND "ms"

# Time range: Use the time picker (last 1h, 6h, 24h, custom)
```

### Common queries

| Scenario                 | Query                                                           |
| ------------------------ | --------------------------------------------------------------- |
| All errors in last hour  | `level:ERROR` (set time to 1h)                                  |
| Translation failures     | `"Translation failed"` or `FileTranslateTaskConsumer AND ERROR` |
| Payment callback issues  | `WechatPayController AND ERROR`                                 |
| Point rollback events    | `"rollbackPointRecord"`                                         |
| Specific user's activity | `uid:<user-id>`                                                 |
| OOM or memory issues     | `"OutOfMemoryError"` or `"heap"`                                |

### Exporting logs

1. Run your search query
2. Click Export → CSV or JSON
3. Useful for sharing with the AI services team when debugging cross-service issues

**Gotcha**: Logs are plain text (not JSON structured). Complex queries may require regex. Consider switching to structured JSON logging for better queryability (see [OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md#118-structured-logging--alerting) section 11.8).

---

## 8. SSL Certificates

**What it does**: EdgeOne handles SSL auto-renewal for all `*.wilddata.cn` subdomains. No manual certificate management needed.

**When you touch it**:

- Almost never — EdgeOne auto-renews certificates
- Only if adding a domain outside `*.wilddata.cn`

**How to verify SSL is working**:

```bash
# Check certificate details for a domain
curl -vI https://suppr.wilddata.cn 2>&1 | grep -E "subject:|expire"

# Or use openssl
echo | openssl s_client -servername suppr.wilddata.cn -connect suppr.wilddata.cn:443 2>/dev/null | openssl x509 -noout -dates
```

**If SSL breaks on a subdomain**:

1. Check EdgeOne console → Domain Management → ensure the subdomain is added
2. Check DNS → ensure the subdomain CNAME points to EdgeOne (not directly to CLB)
3. EdgeOne auto-provisions certs — if missing, remove and re-add the domain

---

## 9. Lightweight Servers (Stateful Services)

**What it does**: Hosts MySQL, Redis, MongoDB, and Kafka via Docker Compose. Also hosts Jenkins and Strapi.

**When you touch it**:

- Database maintenance (slow queries, disk space, connections)
- Restarting a crashed service
- Checking disk usage (especially MongoDB at 60GB)

**How to use**:

### SSH into a server

```bash
ssh root@<server-ip>
```

### Checking service status

```bash
# List all running containers
docker ps

# Check a specific service's logs
docker logs <container-name> --tail 100 -f

# Check disk usage (critical for MongoDB server)
df -h

# Check memory usage
free -h

# Check Docker disk usage
docker system df
```

### Restarting a service

```bash
# Navigate to the docker-compose directory
cd /path/to/docker-compose/

# Restart a specific service
docker compose restart mysql

# Restart everything
docker compose down && docker compose up -d

# If a container is stuck
docker kill <container-name> && docker compose up -d
```

### MySQL operations

```bash
# Connect to MySQL
docker exec -it <mysql-container> mysql -u root -p

# Check slow queries
SHOW PROCESSLIST;

# Check database size
SELECT table_schema AS 'Database',
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables
GROUP BY table_schema;

# Manual backup
docker exec <mysql-container> mysqldump --single-transaction suppr_db | gzip > backup_$(date +%Y%m%d).sql.gz
```

### Redis operations

```bash
# Connect to Redis
docker exec -it <redis-container> redis-cli -a <password>

# Check memory usage
INFO memory

# Check connected clients
INFO clients

# Check key count
DBSIZE

# Find large keys (careful in production)
redis-cli --bigkeys
```

### MongoDB operations

```bash
# Connect to MongoDB
docker exec -it <mongo-container> mongosh -u <user> -p <password>

# Check database size
use suppr_db
db.stats()

# Check collection sizes
db.getCollectionNames().forEach(function(c) {
  var stats = db.getCollection(c).stats();
  print(c + ": " + (stats.size / 1024 / 1024 / 1024).toFixed(2) + " GB, " + stats.count + " docs");
})

# Check current operations (find slow queries)
db.currentOp({"secs_running": {$gt: 5}})
```

### Kafka operations

```bash
# List topics
docker exec -it <kafka-container> kafka-topics.sh --list --bootstrap-server localhost:9092

# Check consumer group lag
docker exec -it <kafka-container> kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --group suppr-backend-group-prod \
  --describe

# Check topic partition details
docker exec -it <kafka-container> kafka-topics.sh \
  --describe --topic file-translate-tasks-production \
  --bootstrap-server localhost:9092
```

### Disk space emergency (MongoDB server)

```bash
# Check what's using space
du -sh /var/lib/docker/volumes/*

# If MongoDB data dir is full:
# 1. Check if there are old logs to clean
docker logs <mongo-container> --since 720h > /dev/null  # Check log size

# 2. Compact a collection (reclaims space from deleted docs)
# In mongosh:
db.runCommand({ compact: "large_collection_name" })

# 3. As last resort: add a bigger cloud disk and migrate Docker volume
```

**Gotcha**: The docker-compose files are NOT in any repository. If you need to rebuild a server, you'll need to reconstruct the configuration. Priority: persist these files to Git (see [OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md#116-persist-docker-compose-files-and-infrastructure-config) section 11.6).

---

## 10. Coding.net + Jenkins (CI/CD)

**What it does**: Coding.net hosts the Git repositories. Jenkins builds Docker images. Orbit CD deploys to K8s.

**When you touch it**:

- Every deployment
- When builds fail
- When adding a new service to the pipeline

**How to use**:

### Triggering a build

1. Push code to the target branch on coding.net
2. Coding.net webhook automatically triggers Jenkins
3. Monitor the build on Jenkins UI

### Checking build status

1. SSH into the Jenkins server or open Jenkins web UI
2. Navigate to the project → Build History
3. Click on the build number → Console Output for full logs
4. Common failure reasons:
   - Maven dependency download failed (network issue)
   - Test failure (check test output)
   - Docker push failed (registry credentials expired)

### Deploying to an environment

1. After Jenkins build succeeds, go to Coding.net → CD → Orbit
2. Select application and environment
3. Click deploy
4. Verify: `kubectl get pods -n <namespace> -w` (watch pods rolling)

### Adding a new service to CI/CD

1. **Coding.net**: Create a new repository for the service
2. **Jenkins**: Create a new pipeline job pointing to the repo
3. **Docker**: Add a Dockerfile to the repo
4. **Helm**: Create a new `helm-<service>` chart with values per environment
5. **Orbit CD**: Add `.orbit/` configuration to the Helm chart
6. **Permissions**: Set role-based access on the Helm repo

### Rotating registry credentials

If K8s can't pull images (`ImagePullBackOff`):

```bash
# Delete old secret
kubectl delete secret coding-registry-cred -n production

# Create new secret
kubectl create secret docker-registry coding-registry-cred \
  --docker-server=<registry-host> \
  --docker-username=<username> \
  --docker-password=<token> \
  -n production
```

**Gotcha**: Jenkins runs on a single lightweight server with no backup. If Jenkins dies, you lose all build history and job configurations. Consider periodically backing up Jenkins home directory (`/var/jenkins_home`) to COS.

---

## 11. Quick Reference: "Something Is Down"

### The site is completely unreachable

1. Check DNS: `dig suppr.wilddata.cn` — does it resolve?
2. Check EdgeOne: Is the domain active? Any global rules blocking all traffic?
3. Check CLB: Is the load balancer healthy in Tencent console?
4. Check TKE: `kubectl get nodes` — are worker nodes ready?

### API returns 502/504

1. Check pods: `kubectl get pods -n production` — any restarts or CrashLoopBackOff?
2. Check logs: `kubectl logs <pod> -n production --tail 50`
3. Check DB: SSH into production server → `docker ps` → is MySQL/Redis running?
4. Check Ingress: `kubectl describe ingress -n production`

### File translation is stuck

1. Check consumer pods: `kubectl get pods -n production | grep consumer`
2. Check Kafka lag: Use Kafka CLI to check consumer group lag
3. Check Redis: Is the active task counter stuck? (`file_translation:active_tasks:<uid>`)
4. Check translation service: Is it healthy? (pods in `ai-core-*` namespace)
5. Check CLS logs: Search for the session ID

### Users report stale content

1. Purge EdgeOne cache for the specific URL
2. Check if it's a static asset (`/_next/static/*`) — these have 1-year TTL but content-hashed names, so new deploys should automatically serve new URLs
3. If the issue persists, check if the deployment actually rolled out: `kubectl rollout status deployment/suppr-fed -n production`

### A lightweight server is down

1. Check Tencent Cloud console → Lighthouse → server status
2. If the server is running but services are down:
   ```bash
   ssh root@<server-ip>
   docker ps -a  # Check for exited containers
   docker compose up -d  # Restart everything
   ```
3. If the server is unreachable, restart it from Tencent console
4. After restart, verify all Docker containers came back up

### Jenkins build failed

1. Check Jenkins console output for the specific build
2. Common fixes:
   - Network issue → retry the build
   - Out of disk → clean up old Docker images: `docker system prune -a`
   - Maven/npm cache corrupted → clear `.m2` or `node_modules` cache

---

## 12. Service Dependency Map

When something is down, use this to understand the blast radius:

```html preview title="Service Dependency Map"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Service Dependency Map</title>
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
      --motion-total: 2240ms;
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
      max-width: 1532px;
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
    svg { display: block; width: 100%; min-width: 1532px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Service Dependency Map</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1532 1108" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="cloud-services-guide-0-0-title cloud-services-guide-0-0-desc">
        <title id="cloud-services-guide-0-0-title">Service Dependency Map</title>
        <desc id="cloud-services-guide-0-0-desc">Architecture diagram for 12. Service Dependency Map illustrating relationships across suppr-fed (Frontend), suppr-backend (API), Tencent CDN (Static assets), suppr-api (Public API) and 11 related components.</desc>
        <defs>
          <pattern id="cloud-services-guide-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="cloud-services-guide-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="cloud-services-guide-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="cloud-services-guide-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="cloud-services-guide-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#cloud-services-guide-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 371,116 V 128 Q 371,136 379,136 H 702 Q 710,136 710,144 V 356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#cloud-services-guide-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 325,116 V 144 Q 325,152 333,152 H 512 Q 520,152 520,160 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 517,116 V 160 Q 517,168 525,168 H 704 a 6,6 0 0,1 12,0 H 770 Q 778,168 778,176 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 563,116 V 176 Q 563,184 571,184 H 704 a 6,6 0 0,1 12,0 H 772 a 6,6 0 0,1 12,0 H 1244 Q 1252,184 1252,192 V 436 Q 1252,444 1244,444 H 158 Q 150,444 150,452 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 683,424 V 452 Q 683,460 675,460 H 383 Q 375,460 375,468 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 662,424 V 468 Q 662,476 654,476 H 381 a 6,6 0 0,0 -12,0 H 156 a 6,6 0 0,0 -12,0 H 118 Q 110,476 110,484 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 703,424 V 485 Q 703,492 696,492 H 695 Q 688,492 688,499 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 724,424 V 500 Q 724,508 732,508 H 898 Q 906,508 906,516 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 744,424 V 516 Q 744,524 752,524 H 900 a 6,6 0 0,1 12,0 H 1125 Q 1133,524 1133,532 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 764,424 V 532 Q 764,540 772,540 H 900 a 6,6 0 0,1 12,0 H 1127 a 6,6 0 0,1 12,0 H 1260 Q 1268,540 1268,548 V 808 Q 1268,816 1260,816 H 326 Q 318,816 318,824 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 785,424 V 548 Q 785,556 793,556 H 900 a 6,6 0 0,1 12,0 H 1127 a 6,6 0 0,1 12,0 H 1276 Q 1284,556 1284,564 V 824 Q 1284,832 1276,832 H 533 Q 525,832 525,840 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 805,424 V 564 Q 805,572 813,572 H 900 a 6,6 0 0,1 12,0 H 1127 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1292 Q 1300,572 1300,580 V 840 Q 1300,848 1292,848 H 757 Q 749,848 749,856 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 826,424 V 580 Q 826,588 834,588 H 900 a 6,6 0 0,1 12,0 H 1127 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1278 a 6,6 0 0,1 12,0 H 1308 Q 1316,588 1316,596 V 856 Q 1316,864 1308,864 H 1012 Q 1004,864 1004,872 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 679,116 V 192 Q 679,200 687,200 H 704 a 6,6 0 0,1 12,0 H 772 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1324 Q 1332,200 1332,208 V 596 Q 1332,604 1324,604 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1139 a 6,6 0 0,0 -12,0 H 912 a 6,6 0 0,0 -12,0 H 694 a 6,6 0 0,0 -12,0 H 436 Q 428,604 428,612 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 699,116 V 208 Q 699,216 707,216 H 772 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1340 Q 1348,216 1348,224 V 612 Q 1348,620 1340,620 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1139 a 6,6 0 0,0 -12,0 H 912 a 6,6 0 0,0 -12,0 H 694 a 6,6 0 0,0 -12,0 H 434 a 6,6 0 0,0 -12,0 H 381 a 6,6 0 0,0 -12,0 H 198 Q 190,620 190,628 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 720,116 V 224 Q 720,232 728,232 H 772 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1356 Q 1364,232 1364,240 V 628 Q 1364,636 1356,636 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1139 a 6,6 0 0,0 -12,0 H 978 Q 970,636 970,644 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,116 V 240 Q 740,248 748,248 H 772 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1342 a 6,6 0 0,1 12,0 H 1372 Q 1380,248 1380,256 V 644 Q 1380,652 1372,652 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1187 Q 1179,652 1179,660 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 761,116 V 256 Q 761,264 769,264 H 772 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1342 a 6,6 0 0,1 12,0 H 1358 a 6,6 0 0,1 12,0 H 1388 Q 1396,264 1396,272 V 872 Q 1396,880 1388,880 H 1010 a 6,6 0 0,0 -12,0 H 755 a 6,6 0 0,0 -12,0 H 587 Q 579,880 579,888 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 781,116 V 272 Q 781,280 789,280 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1342 a 6,6 0 0,1 12,0 H 1358 a 6,6 0 0,1 12,0 H 1374 a 6,6 0 0,1 12,0 H 1404 Q 1412,280 1412,288 V 888 Q 1412,896 1404,896 H 1010 a 6,6 0 0,0 -12,0 H 823 Q 815,896 815,904 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 913,116 V 288 Q 913,296 921,296 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1342 a 6,6 0 0,1 12,0 H 1358 a 6,6 0 0,1 12,0 H 1374 a 6,6 0 0,1 12,0 H 1390 a 6,6 0 0,1 12,0 H 1420 Q 1428,296 1428,304 V 660 Q 1428,668 1420,668 H 1418 a 6,6 0 0,0 -12,0 H 1402 a 6,6 0 0,0 -12,0 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1185 a 6,6 0 0,0 -12,0 H 1139 a 6,6 0 0,0 -12,0 H 976 a 6,6 0 0,0 -12,0 H 912 a 6,6 0 0,0 -12,0 H 694 a 6,6 0 0,0 -12,0 H 489 Q 481,668 481,676 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 967,116 V 304 Q 967,312 975,312 H 1246 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1342 a 6,6 0 0,1 12,0 H 1358 a 6,6 0 0,1 12,0 H 1374 a 6,6 0 0,1 12,0 H 1390 a 6,6 0 0,1 12,0 H 1406 a 6,6 0 0,1 12,0 H 1436 Q 1444,312 1444,320 V 676 Q 1444,684 1436,684 H 1418 a 6,6 0 0,0 -12,0 H 1402 a 6,6 0 0,0 -12,0 H 1322 a 6,6 0 0,0 -12,0 H 1306 a 6,6 0 0,0 -12,0 H 1290 a 6,6 0 0,0 -12,0 H 1274 a 6,6 0 0,0 -12,0 H 1185 a 6,6 0 0,0 -12,0 H 1139 a 6,6 0 0,0 -12,0 H 976 a 6,6 0 0,0 -12,0 H 912 a 6,6 0 0,0 -12,0 H 694 a 6,6 0 0,0 -12,0 H 487 a 6,6 0 0,0 -12,0 H 434 a 6,6 0 0,0 -12,0 H 381 a 6,6 0 0,0 -12,0 H 238 Q 230,684 230,692 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#cloud-services-guide-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 371,116 V 128 Q 371,136 379,136 H 702 Q 710,136 710,144 V 356"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: suppr-fed, suppr-api, suppr-consumer">
          <rect class="dd-mask" x="272" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="280" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="294" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="348" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">suppr-fed</text>
          <text class="dd-txt-muted" x="348" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Frontend)</text>
          <rect class="dd-mask" x="464" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="540" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">suppr-api</text>
          <text class="dd-txt-muted" x="540" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Public API)</text>
          <rect class="dd-mask" x="656" y="48" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="656" y="48" width="156" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="664" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="680" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="734" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">suppr-consumer</text>
          <text class="dd-txt-muted" x="734" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Async Workers)</text>
          <rect class="dd-mask" x="852" y="48" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="852" y="48" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="860" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="874" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="940" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">wilddata-module-pay</text>
          <text class="dd-txt-muted" x="940" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Payment Service)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: suppr-backend, Tencent CDN">
          <rect class="dd-mask" x="636" y="356" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="636" y="356" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="644" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="658" y="371" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="744" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">suppr-backend</text>
          <text class="dd-txt-muted" x="744" y="411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(API)</text>
          <text class="dd-wm-accent" x="844" y="418" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="444" y="356" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="444" y="356" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="452" y="362" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="470" y="371" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="520" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tencent CDN</text>
          <text class="dd-txt-muted" x="520" y="411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Static assets)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Redis, MySQL, MongoDB">
          <rect class="dd-mask" x="64" y="728" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="728" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="72" y="734" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="90" y="743" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="170" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="170" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(JWT, pub/sub, locks, counters)</text>
          <rect class="dd-mask" x="316" y="728" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="316" y="728" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="324" y="734" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="338" y="743" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="428" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MySQL</text>
          <text class="dd-txt-muted" x="428" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Users, orders, points, sessions)</text>
          <rect class="dd-mask" x="580" y="728" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="580" y="728" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="588" y="734" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="606" y="743" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="688" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MongoDB</text>
          <text class="dd-txt-muted" x="688" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Academic articles, link caches)</text>
          <rect class="dd-mask" x="836" y="728" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="836" y="728" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="844" y="734" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="862" y="743" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="938" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
          <text class="dd-txt-muted" x="938" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Translation / research tasks)</text>
          <rect class="dd-mask" x="1080" y="728" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1080" y="728" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1088" y="734" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1102" y="743" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1156" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tencent COS</text>
          <text class="dd-txt-muted" x="1156" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(File storage)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: paper-search [External], translation-service [External], deep-research ">
          <rect class="dd-mask" x="216" y="948" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="216" y="948" width="204" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="224" y="954" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="238" y="963" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="318" y="985" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">paper-search [External]</text>
          <text class="dd-txt-muted" x="318" y="1003" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Document search)</text>
          <rect class="dd-mask" x="460" y="940" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="460" y="940" width="176" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="468" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="482" y="955" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="548" y="978" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">translation-service</text>
          <text class="dd-txt-ink" x="548" y="993" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[External]</text>
          <text class="dd-txt-muted" x="548" y="1011" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(File translation)</text>
          <rect class="dd-mask" x="676" y="948" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="676" y="948" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="684" y="954" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="698" y="963" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="782" y="985" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">deep-research [External]</text>
          <text class="dd-txt-muted" x="782" y="1003" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Research reports)</text>
          <rect class="dd-mask" x="928" y="948" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="928" y="948" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="936" y="954" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="950" y="963" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1004" y="985" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">gotenberg</text>
          <text class="dd-txt-muted" x="1004" y="1003" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PDF conversion)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1056" x2="1492" y2="1056" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1072" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1084" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="1084" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="1092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="1084" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="400" y="1084" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="1092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-store" x="520" y="1084" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="540" y="1092" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

If MySQL is down → everything is down.
If Redis is down → auth fails, SSE breaks, but read-only pages may still work.
If Kafka is down → new translations/research won't start, but existing API requests still work.
If an External AI service is down → only that specific feature is affected.
