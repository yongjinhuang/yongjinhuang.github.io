# Terraform State Management

Terraform state is the bridge between your configuration files and the real infrastructure they describe. Without state, Terraform has no way to know which real-world resources correspond to which blocks in your `.tf` files, what metadata those resources carry, or how to efficiently plan changes. Every `terraform plan` compares your desired configuration against the state file, then diffs the state against reality. Understanding state is not optional -- it is the single most important operational concept in Terraform.

---

## Why State Exists

Terraform needs state for three reasons:

| Purpose               | Explanation                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Resource mapping**  | Maps each `resource` block to a real cloud resource (e.g., `aws_instance.web` -> `i-0abc123def456`)                     |
| **Metadata tracking** | Stores dependency information, resource attributes, and provider details                                                |
| **Performance**       | Caches resource attributes so `terraform plan` does not need to query every resource from the provider API on every run |

Without state, Terraform would need to crawl your entire cloud account, attempt to match resources by name or tags, and guess which ones it manages. That approach is brittle and slow. State makes the mapping explicit.

---

## Local State

By default, Terraform stores state in a file called `terraform.tfstate` in the working directory.

```bash
# After your first apply, you'll see:
$ ls
main.tf  terraform.tfstate  terraform.tfstate.backup
```

The `.tfstate` file is JSON. The `.backup` file is the previous version (created on every write).

**Local state is fine for:**

- Learning Terraform
- Solo projects with no CI/CD
- Quick prototypes you will tear down

**Local state is dangerous for:**

- Any team environment (no locking, no shared access)
- CI/CD pipelines (state lives on ephemeral runners)
- Anything you care about losing (laptop dies, state is gone)

---

## Remote Backends

A remote backend stores state in a shared, durable location with locking to prevent concurrent writes.

### Backend Options

| Backend             | Locking                                          | Encryption       | Best For                                    |
| ------------------- | ------------------------------------------------ | ---------------- | ------------------------------------------- |
| **S3**              | Yes (`use_lockfile = true` in 1.10+, or DynamoDB)| Yes (SSE)        | AWS-native teams; most common in production |
| **GCS**             | Yes (built-in)                                   | Yes (default)    | GCP-native teams                            |
| **Azure Blob**      | Yes (blob lease)     | Yes (SSE)        | Azure-native teams                          |
| **Terraform Cloud** | Yes (built-in)       | Yes              | Teams wanting managed state + runs          |
| **Consul**          | Yes (built-in)       | Optional         | HashiCorp-stack shops                       |
| **pg (PostgreSQL)** | Yes (advisory locks) | Depends on setup | Teams with existing Postgres infrastructure |

### S3 Backend -- The Industry Standard

This is the most common production setup. Starting in **Terraform 1.10+**, S3 supports **native state locking** (`use_lockfile = true`) via S3 conditional writes (`If-None-Match`), eliminating the need to provision a separate DynamoDB lock table (though DynamoDB locking is still supported for older Terraform versions).

#### Step 1: Bootstrap the Backend Resources

You cannot use Terraform to create the backend that Terraform needs. Bootstrap these manually or with a one-time script:

```bash
# Create the S3 bucket
aws s3api create-bucket \
  --bucket my-company-terraform-state \
  --region us-east-1

# Enable versioning (critical -- lets you recover from bad state writes)
aws s3api put-bucket-versioning \
  --bucket my-company-terraform-state \
  --versioning-configuration Status=Enabled

# Enable server-side encryption by default
aws s3api put-bucket-encryption \
  --bucket my-company-terraform-state \
  --server-side-encryption-configuration '{
    "Rules": [
      {
        "ApplyServerSideEncryptionByDefault": {
          "SSEAlgorithm": "aws:kms"
        },
        "BucketKeyEnabled": true
      }
    ]
  }'

# Block all public access
aws s3api put-public-access-block \
  --bucket my-company-terraform-state \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# (Legacy / Terraform < 1.10 only) Create a DynamoDB table if not using use_lockfile = true
aws dynamodb create-table \
  --table-name terraform-state-lock \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

#### Step 2: Configure the Backend

```hcl
# Terraform 1.10+ recommended: native S3 lockfile (no DynamoDB needed)
terraform {
  backend "s3" {
    bucket       = "my-company-terraform-state"
    key          = "prod/networking/terraform.tfstate"
    region       = "us-east-1"
    use_lockfile = true
    encrypt      = true
  }
}

# Terraform < 1.10 legacy setup: DynamoDB lock table
# dynamodb_table = "terraform-state-lock"
```

The `key` is the path within the bucket. Use a structured convention like `{env}/{layer}/terraform.tfstate`.

#### Step 3: Initialize

```bash
terraform init
# Terraform detects the backend configuration and migrates local state if it exists
```

---

## State Locking

State locking prevents two people (or two CI jobs) from writing to state simultaneously. Without locking, concurrent applies can corrupt state or create duplicate resources.

### What Locking Prevents

```
Developer A: terraform apply  -->  reads state  -->  modifies infra  -->  writes state
Developer B: terraform apply  -->  reads state  -->  modifies infra  -->  writes state
                                     ^                                       ^
                                  Same state!                         Overwrites A's changes!
```

With locking, Developer B's `terraform apply` blocks until Developer A's lock is released.

```html preview title="Terraform 3-Way State Reconciliation, Drift & Concurrent Lock Simulator"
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12.5px; line-height: 1.42;
    font-variant-numeric: tabular-nums;
  }
  .wrap { padding: 11px 13px; display: flex; flex-direction: column; gap: 9px; }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 9px 11px;
  }
  .bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: space-between; margin-bottom: 7px; }
  .bar-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .btns { display: flex; flex-wrap: wrap; gap: 5px; }
  .btn {
    padding: 4px 8px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); font-size: 11px; font-weight: 600;
    cursor: pointer; transition: all 0.14s;
  }
  .btn:hover:not(:disabled) { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  svg { display: block; width: 100%; height: auto; }
  .plan-banner {
    margin-top: 6px; padding: 6px 9px; border-radius: 6px;
    background: var(--panel-alt); border: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px;
    display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px;
  }
  .good { color: var(--good); font-weight: 700; }
  .warn { color: var(--warn); font-weight: 700; }
  .bad { color: var(--bad); font-weight: 700; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="bar">
      <span class="bar-title">1. 3-Way State Reconciliation &amp; Drift Explorer (aws_instance.web)</span>
      <div class="btns" id="driftBtns">
        <button type="button" class="btn active" data-sc="sync">In Sync</button>
        <button type="button" class="btn" data-sc="inplace">Config Update (~)</button>
        <button type="button" class="btn" data-sc="drift">Console Drift (~)</button>
        <button type="button" class="btn" data-sc="replace">AMI Force-New (-/+)</button>
        <button type="button" class="btn" data-sc="deleted">Deleted in Cloud (+)</button>
      </div>
    </div>
    <svg id="driftSvg" viewBox="0 0 860 152" role="img" aria-label="Three-way comparison between Terraform HCL config, tfstate, and Cloud API"></svg>
    <div class="plan-banner" id="planOut"></div>
  </div>

  <div class="card">
    <div class="bar">
      <span class="bar-title">2. Concurrent CI Runner State-Lock Simulator</span>
      <div class="btns">
        <button type="button" class="btn active" id="modeS3">S3 Lockfile (.tflock · TF 1.10+)</button>
        <button type="button" class="btn" id="modeDdb">DynamoDB Lock Table</button>
      </div>
    </div>
    <div class="btns" style="margin-bottom:7px;">
      <button type="button" class="btn" id="actAStart">Runner A: Acquire Lock</button>
      <button type="button" class="btn" id="actBTry">Runner B: Concurrent Apply</button>
      <button type="button" class="btn" id="actACommit">Runner A: Write State &amp; Unlock</button>
      <button type="button" class="btn" id="actCrash">Simulate Runner A Crash</button>
      <button type="button" class="btn" id="actForce">terraform force-unlock</button>
    </div>
    <svg id="lockSvg" viewBox="0 0 860 132" role="img" aria-label="Concurrent CI runner state lock acquisition and contention diagram"></svg>
    <div class="plan-banner" id="lockLog"></div>
  </div>
</div>

<script>
(function () {
  var scenarios = {
    sync: {
      cfg: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443' },
      st:  { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      api: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      sym: 'No changes', symCls: 'good',
      refresh: 'Refresh: Cloud API == .tfstate (no external drift)',
      plan: 'Plan: 0 to add, 0 to change, 0 to destroy.'
    },
    inplace: {
      cfg: { ami: 'ami-0a1b2c3d', type: 't3.large', port: '443' },
      st:  { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      api: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      sym: '~ update in-place', symCls: 'warn',
      refresh: 'Refresh: Cloud API matches .tfstate; Config changed instance_type',
      plan: '~ aws_instance.web: instance_type "t3.micro" -> "t3.large" (Plan: 0 add, 1 change, 0 destroy)'
    },
    drift: {
      cfg: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443' },
      st:  { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      api: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '22+443', exists: true },
      sym: '~ reconcile drift', symCls: 'warn',
      refresh: 'Note: Objects have changed outside of Terraform (port 22 opened manually in Console)',
      plan: '~ aws_instance.web: ingress_ports "22+443" -> "443" (reverts manual drift to match .tf)'
    },
    replace: {
      cfg: { ami: 'ami-0999new0', type: 't3.micro', port: '443' },
      st:  { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      api: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      sym: '-/+ destroy & recreate', symCls: 'bad',
      refresh: 'Refresh: Immutable attribute ami differs (# forces replacement)',
      plan: '-/+ aws_instance.web: ami "ami-0a1b2c3d" -> "ami-0999new0" (Plan: 1 to add, 0 to change, 1 to destroy)'
    },
    deleted: {
      cfg: { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443' },
      st:  { ami: 'ami-0a1b2c3d', type: 't3.micro', port: '443', exists: true },
      api: { ami: '(404 NotFound)', type: '(terminated)', port: '—', exists: false },
      sym: '+ create replacement', symCls: 'bad',
      refresh: 'Drift: aws_instance.web was deleted outside Terraform; dropped from refreshed state',
      plan: '+ aws_instance.web will be created to restore desired configuration (Plan: 1 to add, 0 destroy)'
    }
  };

  var curSc = 'sync';
  var lockState = {
    backend: 's3',       // 's3' | 'ddb'
    holder: null,        // null | 'A' | 'A_crashed'
    bRejected: false,
    serial: 42,
    lockId: '8f3e1a90-4b2c',
    msg: 'IDLE — State unlocked. Ready for CI pipeline execution.'
  };

  function renderDrift() {
    var s = scenarios[curSc];
    var driftDetected = (s.st.port !== s.api.port) || (s.st.exists !== s.api.exists);
    var cfgDiff = (s.cfg.ami !== s.api.ami) || (s.cfg.type !== s.api.type) || (s.cfg.port !== s.api.port);

    var cStroke = cfgDiff ? 'var(--accent)' : 'var(--border)';
    var aStroke = driftDetected ? 'var(--bad)' : 'var(--good)';

    document.getElementById('driftSvg').innerHTML = ''
      // Col 1: Desired Config
      + '<rect x="10" y="8" width="240" height="136" rx="8" fill="var(--panel-alt)" stroke="' + cStroke + '" stroke-width="1.5"/>'
      + '<text x="22" y="28" fill="var(--ink)" font-size="11.5" font-weight="700">Desired Config (main.tf)</text>'
      + '<text x="22" y="43" fill="var(--muted)" font-size="9.5">Git HEAD · Declarative HCL</text>'
      + '<text x="22" y="68" fill="var(--ink)" font-size="10.5" font-family="monospace">ami           = "' + s.cfg.ami + '"</text>'
      + '<text x="22" y="88" fill="var(--ink)" font-size="10.5" font-family="monospace">instance_type = "' + s.cfg.type + '"</text>'
      + '<text x="22" y="108" fill="var(--ink)" font-size="10.5" font-family="monospace">ingress_ports = "' + s.cfg.port + '"</text>'
      + '<text x="22" y="130" fill="var(--accent)" font-size="10" font-weight="700">Action: ' + s.sym + '</text>'

      // Arrow 1 <-> 2
      + '<line x1="250" y1="76" x2="308" y2="76" stroke="var(--accent)" stroke-width="1.6"/>'
      + '<text x="279" y="67" text-anchor="middle" fill="var(--accent)" font-size="9.5" font-weight="700">plan diff</text>'

      // Col 2: Recorded State
      + '<rect x="310" y="8" width="240" height="136" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.4"/>'
      + '<text x="322" y="28" fill="var(--ink)" font-size="11.5" font-weight="700">State (terraform.tfstate)</text>'
      + '<text x="322" y="43" fill="var(--muted)" font-size="9.5" font-family="monospace">serial: ' + lockState.serial + ' · id: i-0abc123</text>'
      + '<text x="322" y="68" fill="var(--ink)" font-size="10.5" font-family="monospace">ami           = "' + s.st.ami + '"</text>'
      + '<text x="322" y="88" fill="var(--ink)" font-size="10.5" font-family="monospace">instance_type = "' + s.st.type + '"</text>'
      + '<text x="322" y="108" fill="var(--ink)" font-size="10.5" font-family="monospace">ingress_ports = "' + s.st.port + '"</text>'
      + '<text x="322" y="130" fill="var(--muted)" font-size="9.5">Maps address → real cloud ID</text>'

      // Arrow 2 <-> 3
      + '<line x1="550" y1="76" x2="608" y2="76" stroke="' + aStroke + '" stroke-width="1.6" stroke-dasharray="' + (driftDetected ? '4,2' : 'none') + '"/>'
      + '<text x="579" y="67" text-anchor="middle" fill="' + aStroke + '" font-size="9.5" font-weight="700">' + (driftDetected ? 'DRIFT!' : 'refresh') + '</text>'

      // Col 3: Actual Cloud API
      + '<rect x="610" y="8" width="240" height="136" rx="8" fill="var(--panel-alt)" stroke="' + aStroke + '" stroke-width="1.5"/>'
      + '<text x="622" y="28" fill="var(--ink)" font-size="11.5" font-weight="700">Cloud API (AWS EC2 Live)</text>'
      + '<text x="622" y="43" fill="var(--muted)" font-size="9.5">DescribeInstances response</text>'
      + '<text x="622" y="68" fill="var(--ink)" font-size="10.5" font-family="monospace">ami           = "' + s.api.ami + '"</text>'
      + '<text x="622" y="88" fill="var(--ink)" font-size="10.5" font-family="monospace">instance_type = "' + s.api.type + '"</text>'
      + '<text x="622" y="108" fill="' + (driftDetected ? 'var(--bad)' : 'var(--ink)') + '" font-size="10.5" font-weight="' + (driftDetected ? '700' : '400') + '" font-family="monospace">ingress_ports = "' + s.api.port + '"</text>'
      + '<text x="622" y="130" fill="' + aStroke + '" font-size="10" font-weight="700">' + (driftDetected ? 'Out-of-band change detected' : 'Matches recorded state') + '</text>';

    document.getElementById('planOut').innerHTML =
      '<span>' + s.refresh + '</span>'
      + '<span class="' + s.symCls + '">' + s.plan + '</span>';
  }

  function renderLock() {
    var isS3 = lockState.backend === 's3';
    var h = lockState.holder;
    var locked = h !== null;
    var crashed = h === 'A_crashed';

    document.getElementById('actAStart').disabled = locked;
    document.getElementById('actBTry').disabled = !locked;
    document.getElementById('actACommit').disabled = (h !== 'A');
    document.getElementById('actCrash').disabled = (h !== 'A');
    document.getElementById('actForce').disabled = !crashed;

    var lockStoreTitle = isS3
      ? 'S3 Lock Object: terraform.tfstate.tflock'
      : 'DynamoDB Table: terraform-state-lock';
    var lockMech = isS3
      ? 'PUT If-None-Match: "*" (Atomic Conditional Write)'
      : 'PutItem ConditionExpression: attribute_not_exists(LockID)';
    var errCode = isS3
      ? 'HTTP 412 Precondition Failed'
      : 'ConditionalCheckFailedException';

    var boxStroke = !locked ? 'var(--good)' : (crashed ? 'var(--bad)' : 'var(--warn)');
    var statusLabel = !locked
      ? 'UNLOCKED (Available)'
      : (crashed ? 'ORPHANED LOCK (Runner A Crashed!)' : 'LOCKED BY RUNNER A (ID: ' + lockState.lockId + ')');

    document.getElementById('lockSvg').innerHTML = ''
      // Runner A
      + '<rect x="10" y="12" width="205" height="48" rx="7" fill="var(--panel-alt)" stroke="' + (h === 'A' ? 'var(--accent)' : (crashed ? 'var(--bad)' : 'var(--border)')) + '" stroke-width="1.5"/>'
      + '<text x="20" y="31" fill="var(--ink)" font-size="11" font-weight="700">CI Runner A (PR #142 merge)</text>'
      + '<text x="20" y="47" fill="var(--muted)" font-size="9.5" font-family="monospace">' + (h === 'A' ? 'OperationTypeApply (holding)' : (crashed ? 'SIGKILL mid-apply!' : 'Idle')) + '</text>'

      // Runner B
      + '<rect x="10" y="72" width="205" height="48" rx="7" fill="var(--panel-alt)" stroke="' + (lockState.bRejected ? 'var(--bad)' : 'var(--border)') + '" stroke-width="1.5"/>'
      + '<text x="20" y="91" fill="var(--ink)" font-size="11" font-weight="700">CI Runner B (Concurrent job)</text>'
      + '<text x="20" y="107" fill="' + (lockState.bRejected ? 'var(--bad)' : 'var(--muted)') + '" font-size="9.5" font-family="monospace">' + (lockState.bRejected ? 'BLOCKED: ' + errCode : 'Waiting / Standby') + '</text>'

      // Arrows to Lock Store
      + '<line x1="215" y1="36" x2="292" y2="52" stroke="' + (locked ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.6"/>'
      + '<line x1="215" y1="96" x2="292" y2="80" stroke="' + (lockState.bRejected ? 'var(--bad)' : 'var(--border)') + '" stroke-dasharray="' + (lockState.bRejected ? '3,2' : 'none') + '" stroke-width="1.6"/>'

      // Lock Mechanism Box
      + '<rect x="294" y="14" width="318" height="104" rx="8" fill="var(--panel-alt)" stroke="' + boxStroke + '" stroke-width="1.7"/>'
      + '<text x="308" y="34" fill="var(--ink)" font-size="11.5" font-weight="700">' + lockStoreTitle + '</text>'
      + '<text x="308" y="50" fill="var(--muted)" font-size="9.5" font-family="monospace">' + lockMech + '</text>'
      + '<text x="308" y="74" fill="' + boxStroke + '" font-size="10.5" font-weight="700" font-family="monospace">' + statusLabel + '</text>'
      + '<text x="308" y="94" fill="var(--muted)" font-size="9.5" font-family="monospace">Path: s3://tf-state/prod/networking/terraform.tfstate</text>'

      // Arrow to State Bucket
      + '<line x1="612" y1="66" x2="652" y2="66" stroke="var(--border)" stroke-width="1.5"/>'

      // Remote State Object
      + '<rect x="654" y="14" width="196" height="104" rx="8" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.4"/>'
      + '<text x="666" y="34" fill="var(--ink)" font-size="11.5" font-weight="700">S3 State Object</text>'
      + '<text x="666" y="53" fill="var(--accent)" font-size="11" font-weight="700" font-family="monospace">serial: ' + lockState.serial + '</text>'
      + '<text x="666" y="71" fill="var(--muted)" font-size="9.5" font-family="monospace">SSE-KMS: Enabled</text>'
      + '<text x="666" y="88" fill="var(--muted)" font-size="9.5" font-family="monospace">Versioning: Enabled</text>'
      + '<text x="666" y="105" fill="var(--good)" font-size="9.5" font-weight="700">Zero corrupt writes</text>';

    var cls = lockState.bRejected || crashed ? 'bad' : (locked ? 'warn' : 'good');
    document.getElementById('lockLog').innerHTML =
      '<span>Backend: <strong>' + (isS3 ? 'use_lockfile = true (S3)' : 'dynamodb_table') + '</strong></span>'
      + '<span class="' + cls + '">' + lockState.msg + '</span>';
    renderDrift();
  }

  document.querySelectorAll('#driftBtns .btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#driftBtns .btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      curSc = b.getAttribute('data-sc');
      renderDrift();
    });
  });

  document.getElementById('modeS3').addEventListener('click', function () {
    lockState.backend = 's3';
    this.classList.add('active');
    document.getElementById('modeDdb').classList.remove('active');
    renderLock();
  });
  document.getElementById('modeDdb').addEventListener('click', function () {
    lockState.backend = 'ddb';
    this.classList.add('active');
    document.getElementById('modeS3').classList.remove('active');
    renderLock();
  });

  document.getElementById('actAStart').addEventListener('click', function () {
    lockState.holder = 'A';
    lockState.bRejected = false;
    lockState.lockId = Math.random().toString(16).slice(2, 10) + '-4b2c';
    lockState.msg = 'Runner A acquired lock (' + lockState.lockId + ') and started terraform apply.';
    renderLock();
  });
  document.getElementById('actBTry').addEventListener('click', function () {
    lockState.bRejected = true;
    lockState.msg = 'Error acquiring state lock! Runner B aborted safely — concurrent overwrite prevented.';
    renderLock();
  });
  document.getElementById('actACommit').addEventListener('click', function () {
    lockState.holder = null;
    lockState.bRejected = false;
    lockState.serial += 1;
    lockState.msg = 'Runner A wrote state (serial -> ' + lockState.serial + ') and deleted lock cleanly.';
    renderLock();
  });
  document.getElementById('actCrash').addEventListener('click', function () {
    lockState.holder = 'A_crashed';
    lockState.msg = 'Runner A died mid-apply! Lock ' + lockState.lockId + ' is orphaned; verify no process runs before force-unlock.';
    renderLock();
  });
  document.getElementById('actForce').addEventListener('click', function () {
    var old = lockState.lockId;
    lockState.holder = null;
    lockState.bRejected = false;
    lockState.msg = 'Executed terraform force-unlock ' + old + ' — stale lock cleared.';
    renderLock();
  });

  renderLock();
})();
</script>
</body>
</html>
```

### How S3 Native Locking Works (Terraform 1.10+)

With `use_lockfile = true`, Terraform writes a `.tflock` object next to the state file in S3 (e.g., `prod/networking/terraform.tfstate.tflock`) using an atomic S3 conditional write (`If-None-Match: *`). If another process already created `.tflock`, S3 returns `412 Precondition Failed` and the second runner fails/waits for the lock. Ensure IAM grants `s3:GetObject`, `s3:PutObject`, and `s3:DeleteObject` on `*.tflock`.

### How DynamoDB Locking Works (Legacy / Terraform < 1.10)

Terraform writes a lock record to the DynamoDB table with the state file path as the `LockID`. The record contains:

| Field    | Value                                                                                  |
| -------- | -------------------------------------------------------------------------------------- |
| `LockID` | S3 bucket + key (e.g., `my-company-terraform-state/prod/networking/terraform.tfstate`) |
| `Info`   | JSON with who acquired the lock, when, and the operation                               |

When the operation completes, Terraform deletes the lock record.

### Force Unlock

If a Terraform process crashes mid-apply, the lock can be left behind (orphaned lock). You will see:

```
Error: Error locking state: Error acquiring the state lock
Lock Info:
  ID:        a1b2c3d4-e5f6-7890-abcd-ef1234567890
  Path:      my-company-terraform-state/prod/networking/terraform.tfstate
  Operation: OperationTypeApply
  Who:       developer@laptop
  Version:   1.7.0
  Created:   2024-06-15 14:30:00.000000 +0000 UTC
```

To fix:

```bash
# Only do this if you are certain no other operation is running
terraform force-unlock a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

Never force-unlock if another apply is actually running. You will get state corruption.

---

## State File Structure

The state file is JSON. Here is a simplified view:

```json
{
  "version": 4,
  "terraform_version": "1.7.0",
  "serial": 42,
  "lineage": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "outputs": {
    "vpc_id": {
      "value": "vpc-0abc123",
      "type": "string"
    }
  },
  "resources": [
    {
      "mode": "managed",
      "type": "aws_instance",
      "name": "web",
      "provider": "provider[\"registry.terraform.io/hashicorp/aws\"]",
      "instances": [
        {
          "attributes": {
            "id": "i-0abc123def456",
            "ami": "ami-12345678",
            "instance_type": "t3.micro",
            "private_ip": "10.0.1.50",
            "tags": { "Name": "web-server" }
          }
        }
      ]
    }
  ]
}
```

Key fields:

| Field       | Purpose                                                                                |
| ----------- | -------------------------------------------------------------------------------------- |
| `serial`    | Incrementing counter; prevents stale writes                                            |
| `lineage`   | Unique ID for this state; prevents accidentally pointing two configs at the same state |
| `outputs`   | Values exported by `output` blocks                                                     |
| `resources` | Every managed resource with all its attributes                                         |

### Sensitive Data Warning

State stores **all** resource attributes in plain text. This includes:

- Database passwords
- API keys passed as resource arguments
- TLS private keys
- Any value Terraform knows about

This is why state encryption and access control are non-negotiable in production.

---

## State Encryption

### S3 Server-Side Encryption

With `encrypt = true` in the backend config, S3 encrypts state at rest using SSE-S3 or SSE-KMS:

```hcl
terraform {
  backend "s3" {
    bucket         = "my-company-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    kms_key_id     = "arn:aws:kms:us-east-1:111122223333:key/abcd-1234"
    dynamodb_table = "terraform-state-lock"
  }
}
```

This encrypts state at rest. State is still decrypted in memory during Terraform operations, and anyone with S3 read access can download and read it.

### Access Control

Lock down the state bucket with IAM policies:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::my-company-terraform-state/*"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::my-company-terraform-state"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem"],
      "Resource": "arn:aws:dynamodb:us-east-1:111122223333:table/terraform-state-lock"
    }
  ]
}
```

---

## State Operations

### List All Resources

```bash
$ terraform state list
aws_vpc.main
aws_subnet.public[0]
aws_subnet.public[1]
aws_subnet.private[0]
aws_subnet.private[1]
aws_instance.web
aws_security_group.web_sg
```

Filter with a partial address:

```bash
$ terraform state list aws_subnet
aws_subnet.public[0]
aws_subnet.public[1]
aws_subnet.private[0]
aws_subnet.private[1]
```

### Inspect a Resource

```bash
$ terraform state show aws_instance.web
# aws_instance.web:
resource "aws_instance" "web" {
    ami                          = "ami-12345678"
    instance_type                = "t3.micro"
    id                           = "i-0abc123def456"
    private_ip                   = "10.0.1.50"
    subnet_id                    = "subnet-0abc123"
    vpc_security_group_ids       = ["sg-0abc123"]
    tags                         = { "Name" = "web-server" }
}
```

### Move/Rename a Resource

When you refactor your code (rename a resource, move it into a module), Terraform sees a destroy + create. Use `state mv` to update the mapping without touching real infrastructure:

```bash
# Rename a resource
terraform state mv aws_instance.web aws_instance.app_server

# Move a resource into a module
terraform state mv aws_instance.web module.compute.aws_instance.web

# Move between modules
terraform state mv module.old.aws_instance.web module.new.aws_instance.web
```

### Remove from State

Remove a resource from Terraform management without destroying it in the cloud:

```bash
# Terraform forgets about this resource; the real resource remains
terraform state rm aws_instance.legacy_server
```

Use this when:

- Handing a resource to another team's Terraform config
- Migrating a resource to a different state file
- Removing something Terraform should no longer manage

### Pull and Push State

```bash
# Download state to stdout (useful for inspection or backup)
terraform state pull > backup.tfstate

# Upload state (dangerous -- use only for recovery)
terraform state pull > modified.tfstate
# ... careful edits ...
terraform state push modified.tfstate
```

`state push` increments the serial number. It will refuse to push if the serial is not higher than the remote, unless you use `-force` (which you should almost never do).

---

## Splitting State Files

Large monolithic state files are slow, risky, and create blast radius problems. Split state by infrastructure layer:

```
infrastructure/
  networking/        # VPC, subnets, NAT gateways, route tables
    main.tf
    backend.tf       # key = "prod/networking/terraform.tfstate"
  data/              # RDS, ElastiCache, S3 buckets
    main.tf
    backend.tf       # key = "prod/data/terraform.tfstate"
  compute/           # EC2, ECS, Lambda
    main.tf
    backend.tf       # key = "prod/compute/terraform.tfstate"
  dns/               # Route 53 records
    main.tf
    backend.tf       # key = "prod/dns/terraform.tfstate"
```

Benefits:

- Smaller blast radius (a bad apply in compute does not touch networking)
- Faster plans (fewer resources to refresh)
- Better team autonomy (networking team owns networking state)
- Independent apply cycles

### Referencing Other State Files

Use the `terraform_remote_state` data source to read outputs from another state:

```hcl
# In compute/main.tf -- read networking outputs
data "terraform_remote_state" "networking" {
  backend = "s3"
  config = {
    bucket = "my-company-terraform-state"
    key    = "prod/networking/terraform.tfstate"
    region = "us-east-1"
  }
}

resource "aws_instance" "web" {
  ami           = "ami-12345678"
  instance_type = "t3.micro"
  subnet_id     = data.terraform_remote_state.networking.outputs.public_subnet_ids[0]
}
```

The networking layer must export the values:

```hcl
# In networking/outputs.tf
output "vpc_id" {
  value = aws_vpc.main.id
}

output "public_subnet_ids" {
  value = aws_subnet.public[*].id
}
```

---

## State Migration

### Local to Remote

```bash
# 1. Add backend configuration to your .tf files
# 2. Run init -- Terraform detects the change and offers to migrate
terraform init

# Terraform will prompt:
# "Do you want to copy existing state to the new backend?"
# Answer: yes
```

### Remote to Remote (e.g., S3 to Terraform Cloud)

```bash
# 1. Update the backend block in your .tf files
# 2. Run init with migration flag
terraform init -migrate-state

# Terraform copies state from old backend to new backend
```

### Manual Migration

If automatic migration fails:

```bash
# Pull state from old backend
terraform state pull > state_backup.tfstate

# Update backend config in .tf files
# Re-initialize with the new backend
terraform init -reconfigure

# Push state to new backend
terraform state push state_backup.tfstate
```

---

## Common Gotchas

### 1. State Contains Secrets in Plain Text

Every attribute Terraform tracks is stored as-is. Database passwords, private keys, access tokens -- all visible to anyone who can read the state file. Encrypt the backend, restrict access, and never commit state to version control.

### 2. Never Edit State Manually

Editing `terraform.tfstate` by hand is tempting when things go wrong. Resist the urge. Use `terraform state mv`, `terraform state rm`, `terraform import`, or `terraform state push` after a `terraform state pull`. Manual edits frequently cause serial number conflicts, malformed JSON, or orphaned resources.

### 3. State File Corruption Recovery

If state gets corrupted:

```bash
# S3 versioning lets you recover previous state versions
aws s3api list-object-versions \
  --bucket my-company-terraform-state \
  --prefix prod/networking/terraform.tfstate

# Download a known-good version
aws s3api get-object \
  --bucket my-company-terraform-state \
  --key prod/networking/terraform.tfstate \
  --version-id "abc123" \
  recovered.tfstate

# Push the recovered state
terraform state push recovered.tfstate
```

This is why you always enable S3 bucket versioning for your state bucket.

### 4. Large State Performance

State files with thousands of resources become slow. Each `plan` refreshes every resource. Mitigations:

- Split into smaller state files (see above)
- Use `-target` for focused plans (sparingly -- it is not a long-term solution)
- Use `-refresh=false` when you know nothing changed externally (risky, but fast)

### 5. Cross-State Dependencies Create Coupling

Using `terraform_remote_state` couples your layers. If the networking layer renames an output, the compute layer breaks. Alternatives:

- Use data sources to look up resources by tags or names instead of remote state
- Use a parameter store (SSM Parameter Store, Consul KV) as an intermediary
- Keep remote state references to a minimum and document them

### 6. The .terraform Directory

`terraform init` creates a `.terraform` directory with provider plugins and backend config. This directory should be in `.gitignore`. It is local to each developer and CI runner.

```gitignore
# .gitignore
.terraform/
*.tfstate
*.tfstate.backup
*.tfvars          # May contain secrets
```

### 7. State and Workspaces

Terraform workspaces create separate state files within the same backend. Each workspace gets its own state:

```bash
terraform workspace new staging
terraform workspace new production
terraform workspace select staging
```

State keys become: `env:/staging/prod/networking/terraform.tfstate`. Workspaces are covered in detail in Guide 09.

---

## Quick Reference

| Task                           | Command                            |
| ------------------------------ | ---------------------------------- |
| List all managed resources     | `terraform state list`             |
| Inspect a resource             | `terraform state show <address>`   |
| Rename/move a resource         | `terraform state mv <old> <new>`   |
| Remove from management         | `terraform state rm <address>`     |
| Download state                 | `terraform state pull`             |
| Upload state                   | `terraform state push <file>`      |
| Force release a lock           | `terraform force-unlock <lock-id>` |
| Migrate backend                | `terraform init -migrate-state`    |
| Reinitialize without migration | `terraform init -reconfigure`      |
