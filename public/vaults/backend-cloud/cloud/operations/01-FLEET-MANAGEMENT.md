# Fleet Management — Managing Thousands of Servers

> Operations perspective: how teams actually run fleets of 100s to 10,000s of servers day-to-day.

---

## 1. Server Inventory & Asset Management

### The Core Problem

When you have 5000 servers, you need answers to:

- What hardware/instance types are running right now?
- Which servers are running which application version?
- Which are unpatched against CVE-2024-XXXX?
- Who owns this server and what cost center pays for it?

### CMDB (Configuration Management Database)

A CMDB is the single source of truth for your infrastructure state.

```
┌─────────────────────────────────────────────────────────┐
│                        CMDB                             │
│                                                         │
│  ┌──────────────┐    ┌──────────────┐                  │
│  │  CI Records  │    │Relationships │                  │
│  │              │    │              │                  │
│  │ server-001   │───▶│ runs:app-A   │                  │
│  │ server-002   │    │ in:az-1a     │                  │
│  │ server-003   │    │ owned-by:sre │                  │
│  └──────────────┘    └──────────────┘                  │
│                                                         │
│  Sources: AWS API, Ansible facts, custom agents         │
└─────────────────────────────────────────────────────────┘
          ▲                    ▲
          │                    │
   Discovery             Manual Entry
   (automated)           (exceptions)
```

Popular CMDBs: ServiceNow, NetBox (open source), AWS Config, Backstage (developer portal).

### Tagging Strategy (AWS)

Tagging is the foundation of fleet management. Without disciplined tagging, cost allocation and ownership become impossible.

**Mandatory tag schema:**

| Tag Key       | Example Value       | Purpose                      |
| ------------- | ------------------- | ---------------------------- |
| `env`         | `prod`, `staging`   | Environment classification   |
| `app`         | `checkout-api`      | Application identifier       |
| `team`        | `payments-eng`      | Ownership for alerts/billing |
| `cost-center` | `CC-1042`           | Finance allocation           |
| `managed-by`  | `terraform`         | IaC tracking                 |
| `ami-id`      | `ami-0abc123`       | Image version tracking       |
| `patch-group` | `linux-prod-weekly` | SSM Patch Manager grouping   |

**Enforce tags via AWS Config rule:**

```bash
# List EC2 instances missing required tags
aws ec2 describe-instances \
  --query "Reservations[].Instances[?!Tags[?Key=='env']].[InstanceId]" \
  --output text

# Config rule: required-tags
aws configservice put-config-rule --config-rule '{
  "ConfigRuleName": "required-tags",
  "Source": {
    "Owner": "AWS",
    "SourceIdentifier": "REQUIRED_TAGS"
  },
  "InputParameters": "{\"tag1Key\":\"env\",\"tag2Key\":\"app\",\"tag3Key\":\"team\"}"
}'
```

### AWS Systems Manager (SSM) Inventory

SSM Inventory collects metadata from managed instances automatically — OS, installed software, network config, running services.

```bash
# Query inventory for all instances running a specific package
aws ssm list-inventory-entries \
  --instance-id mi-0abc123 \
  --type-name "AWS:Application"

# Aggregate query: find all instances with nginx installed
aws ssm get-inventory \
  --filters '[{
    "Key": "AWS:Application.Name",
    "Type": "Equal",
    "Values": ["nginx"]
  }]' \
  --query "Entities[].Id"

# Resource Data Sync: push inventory to S3 for Athena querying
aws ssm create-resource-data-sync \
  --sync-name "fleet-inventory-sync" \
  --s3-destination '{
    "BucketName": "my-inventory-bucket",
    "Prefix": "ssm-inventory/",
    "SyncFormat": "JsonSerDe",
    "Region": "us-east-1"
  }'
```

**Fleet discovery with SSM Inventory + Athena:**

```sql
-- Find all instances not reporting inventory for 48 hours (offline/zombie)
SELECT instanceid, lastupdatetime
FROM "ssm_inventory"."aws_instanceinformation"
WHERE lastupdatetime < NOW() - INTERVAL '48' HOUR
  AND environmenttype = 'EC2'
ORDER BY lastupdatetime ASC;

-- Software version spread across fleet
SELECT name, version, COUNT(*) AS instance_count
FROM "ssm_inventory"."aws_application"
WHERE name = 'openssl'
GROUP BY name, version
ORDER BY instance_count DESC;
```

---

## 2. Provisioning at Scale

### The Problem with Snowflake Servers

```
ANTI-PATTERN: Configuration drift over time

Day 1:   server-A  ──── standard AMI ────▶ config v1
Day 30:  server-A  ──── manual patch ────▶ config v1 + hotfix
Day 60:  server-A  ──── chef run ────────▶ config v1 + hotfix + chef
Day 90:  server-A  ──── ad-hoc change ──▶ config v1 + hotfix + chef + ???

Result: unique "snowflake" server — impossible to reproduce, risky to touch
```

### Golden AMI Strategy

A golden AMI bakes in everything needed so instances launch ready-to-serve, with zero bootstrap time.

```
Base AMI (AWS/OS vendor)
    │
    ▼
┌───────────────────────────────────┐
│         Security Hardening        │
│  - CIS benchmarks                 │
│  - Remove unneeded packages       │
│  - Configure auditd, fail2ban     │
│  - Install CrowdStrike/Defender   │
└───────────────────────────────────┘
    │
    ▼
┌───────────────────────────────────┐
│      OS & Runtime Dependencies    │
│  - Java 21 / Node 22 / Python 3.12│
│  - Monitoring agents (datadog)    │
│  - Log shippers (fluentbit)       │
│  - SSM agent (if not pre-installed│
└───────────────────────────────────┘
    │
    ▼
┌───────────────────────────────────┐
│       Application Layer (opt.)    │
│  - App binary + config            │
│  - Startup scripts                │
│  - Health check endpoint          │
└───────────────────────────────────┘
    │
    ▼
Golden AMI  ──── tested ──── tagged ──── distributed to all regions
```

### Packer: AMI Image Pipeline

```hcl
# packer/golden-ami.pkr.hcl

packer {
  required_plugins {
    amazon = {
      version = ">= 1.2.0"
      source  = "github.com/hashicorp/amazon"
    }
  }
}

variable "base_ami" {
  type    = string
  default = "ami-0abcdef1234567890"  # Latest Amazon Linux 2023
}

variable "app_version" {
  type = string
}

source "amazon-ebs" "golden" {
  region         = "us-east-1"
  source_ami     = var.base_ami
  instance_type  = "m5.large"
  ssh_username   = "ec2-user"
  ami_name       = "golden-checkout-api-${var.app_version}-{{timestamp}}"

  ami_regions = ["us-east-1", "us-west-2", "eu-west-1"]

  tags = {
    Name        = "golden-checkout-api"
    app         = "checkout-api"
    app_version = var.app_version
    built_at    = "{{timestamp}}"
    managed_by  = "packer"
  }

  launch_block_device_mappings {
    device_name           = "/dev/xvda"
    volume_size           = 30
    volume_type           = "gp3"
    delete_on_termination = true
    encrypted             = true
  }
}

build {
  sources = ["source.amazon-ebs.golden"]

  # Step 1: OS hardening
  provisioner "shell" {
    script = "scripts/harden-os.sh"
  }

  # Step 2: Install runtime & agents
  provisioner "ansible" {
    playbook_file = "ansible/install-runtime.yml"
    extra_arguments = ["--extra-vars", "app_version=${var.app_version}"]
  }

  # Step 3: Install application
  provisioner "shell" {
    inline = [
      "aws s3 cp s3://artifacts/checkout-api-${var.app_version}.tar.gz /opt/",
      "tar -xzf /opt/checkout-api-${var.app_version}.tar.gz -C /opt/app/",
      "systemctl enable checkout-api"
    ]
  }

  # Step 4: Validate
  provisioner "shell" {
    script = "scripts/validate-ami.sh"
  }

  # Step 5: CIS scan
  post-processor "shell-local" {
    command = "aws inspector2 start-ci-scan --resource-id ${PACKER_BUILD_NAME}"
  }
}
```

**Run the pipeline:**

```bash
# Validate template
packer validate -var "app_version=2.4.1" golden-ami.pkr.hcl

# Build
packer build -var "app_version=2.4.1" golden-ami.pkr.hcl

# Output: ami-0newgolden123456 (us-east-1)
#         ami-0newgolden234567 (us-west-2)
#         ami-0newgolden345678 (eu-west-1)
```

### Launch Templates

Launch templates capture the full instance config for reproducible launches.

```bash
# Create launch template from golden AMI
aws ec2 create-launch-template \
  --launch-template-name "checkout-api-prod" \
  --version-description "v2.4.1 golden AMI" \
  --launch-template-data '{
    "ImageId": "ami-0newgolden123456",
    "InstanceType": "m5.xlarge",
    "IamInstanceProfile": {"Name": "checkout-api-role"},
    "SecurityGroupIds": ["sg-0abc123"],
    "UserData": "base64-encoded-bootstrap-script",
    "BlockDeviceMappings": [{
      "DeviceName": "/dev/xvda",
      "Ebs": {"VolumeSize": 30, "VolumeType": "gp3", "Encrypted": true}
    }],
    "MetadataOptions": {
      "HttpTokens": "required",
      "HttpPutResponseHopLimit": 1
    },
    "TagSpecifications": [{
      "ResourceType": "instance",
      "Tags": [
        {"Key": "app", "Value": "checkout-api"},
        {"Key": "env", "Value": "prod"},
        {"Key": "team", "Value": "payments-eng"}
      ]
    }]
  }'

# Create new version when AMI updates
aws ec2 create-launch-template-version \
  --launch-template-name "checkout-api-prod" \
  --source-version 1 \
  --version-description "v2.4.2 golden AMI" \
  --launch-template-data '{"ImageId": "ami-0newergolden567890"}'
```

---

## 3. Immutable Infrastructure vs Mutable

### The Spectrum

```
MUTABLE (Pet model)                    IMMUTABLE (Cattle model)
─────────────────────────────────────────────────────────────
"Server Alice"                         "i-0abc123"
Has a name, history, feelings          ID only, disposable
SSH in and fix it                      Replace it, never patch in-place
Config drift accumulates               Always fresh from golden image
Hard to reproduce                      100% reproducible
Manual runbooks                        Automated pipelines
Works until it doesn't                 Fails fast, replaces fast
```

### Why Immutable Wins at Scale

| Factor            | Mutable (Pets)           | Immutable (Cattle)             |
| ----------------- | ------------------------ | ------------------------------ |
| Config drift      | Grows over time          | Zero — every instance is fresh |
| Patch rollout     | Run chef/ansible on all  | Roll new AMI via ASG           |
| Incident response | SSH in and debug         | Terminate + replace            |
| Reproducibility   | "Works on this server"   | Same everywhere, always        |
| Security posture  | Patching lag accumulates | New AMI = fully patched        |
| Rollback          | Hope the runbook works   | Roll back launch template ver. |
| Audit compliance  | Drift makes audits hard  | Immutable state = clean audits |

### Blue-Green Infrastructure Replacement

Instead of patching running servers, you build a new fleet and cut traffic over.

```
BEFORE DEPLOYMENT:
┌─────────────────────────────────────────┐
│           Load Balancer                 │
└──────────────────┬──────────────────────┘
                   │ 100% traffic
         ┌─────────▼──────────┐
         │   BLUE Fleet       │
         │   50 instances     │
         │   AMI v2.3.0       │
         └────────────────────┘

DURING DEPLOYMENT:
┌─────────────────────────────────────────┐
│           Load Balancer                 │
└──────────┬──────────────────┬───────────┘
           │ 90%              │ 10% (canary)
  ┌────────▼───────┐  ┌───────▼────────┐
  │  BLUE Fleet    │  │  GREEN Fleet   │
  │  50 instances  │  │  5 instances   │
  │  AMI v2.3.0    │  │  AMI v2.4.0    │
  └────────────────┘  └────────────────┘

AFTER VALIDATION (shift 100% to green):
┌─────────────────────────────────────────┐
│           Load Balancer                 │
└──────────────────┬──────────────────────┘
                   │ 100% traffic
         ┌─────────▼──────────┐
         │   GREEN Fleet      │
         │   50 instances     │
         │   AMI v2.4.0       │
         └────────────────────┘
           (Blue fleet terminated)
```

---

## 4. Auto-Scaling Groups Deep Dive

### ASG Core Concepts

```
┌──────────────────────────────────────────────────────────┐
│                Auto-Scaling Group                        │
│                                                          │
│  Min: 10    Desired: 25    Max: 100                      │
│                                                          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐          │
│  │  i1  │ │  i2  │ │  i3  │ │ ... │ │  i25 │          │
│  │ AZ-a │ │ AZ-b │ │ AZ-c │ │     │ │ AZ-a │          │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘          │
│                                                          │
│  Launch Template: checkout-api-prod v3                   │
│  Health Check: ELB (port 8080 /health)                   │
│  Termination Policy: OldestInstance                      │
└──────────────────────────────────────────────────────────┘
```

### Scaling Policies

**1. Target Tracking (recommended for most workloads)**

```bash
# Scale to maintain 60% CPU utilization
aws autoscaling put-scaling-policy \
  --auto-scaling-group-name checkout-api-prod \
  --policy-name cpu-target-tracking \
  --policy-type TargetTrackingScaling \
  --target-tracking-configuration '{
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ASGAverageCPUUtilization"
    },
    "TargetValue": 60.0,
    "ScaleInCooldown": 300,
    "ScaleOutCooldown": 60
  }'

# Track custom CloudWatch metric (e.g., requests per instance)
aws autoscaling put-scaling-policy \
  --policy-name rps-target-tracking \
  --policy-type TargetTrackingScaling \
  --target-tracking-configuration '{
    "CustomizedMetricSpecification": {
      "MetricName": "RequestsPerTarget",
      "Namespace": "checkout-api/production",
      "Dimensions": [{"Name": "ASGName", "Value": "checkout-api-prod"}],
      "Statistic": "Average",
      "Unit": "None"
    },
    "TargetValue": 1000.0
  }'
```

**2. Step Scaling (for non-linear response)**

```bash
# Scale aggressively when CPU > 80%, gently when 60-80%
aws autoscaling put-scaling-policy \
  --policy-name cpu-step-scale-out \
  --policy-type StepScaling \
  --adjustment-type ChangeInCapacity \
  --step-adjustments '[
    {"MetricIntervalLowerBound": 0, "MetricIntervalUpperBound": 20, "ScalingAdjustment": 2},
    {"MetricIntervalLowerBound": 20, "ScalingAdjustment": 5}
  ]'
```

**3. Predictive Scaling**

AWS analyzes historical patterns and pre-provisions capacity before demand arrives.

```bash
aws autoscaling put-scaling-policy \
  --policy-name predictive-scaling \
  --policy-type PredictiveScaling \
  --predictive-scaling-configuration '{
    "MetricSpecifications": [{
      "TargetValue": 60.0,
      "PredefinedMetricPairSpecification": {
        "PredefinedMetricType": "ASGCPUUtilization"
      }
    }],
    "Mode": "ForecastAndScale",
    "SchedulingBufferTime": 300
  }'
```

### Cooldown Periods

Cooldown prevents thrashing — rapid scale-out followed immediately by scale-in.

```
Scale-Out Event
     │
     ▼
  Launch 10 instances
     │
     ▼
  Cooldown timer starts (300s default)
     │
  ┌──┴──────────────────────────────────┐
  │  During cooldown: scaling suspended  │
  │  (even if metric triggers again)     │
  └──┬──────────────────────────────────┘
     │ Timer expires
     ▼
  Resume normal scaling evaluation
```

**Cooldown recommendations:**

- Scale-out cooldown: 60-120s (you want fast scale-out)
- Scale-in cooldown: 300-600s (scale-in slowly to avoid premature termination)
- Instance warm-up: time for new instance to start contributing to metrics

### Lifecycle Hooks

Lifecycle hooks pause the instance at transition points, letting you run custom logic.

```
LAUNCH LIFECYCLE:
─────────────────
EC2 Pending ──▶ [Pending:Wait] ──▶ InService
                      │
                      │ Your hook runs here:
                      │ - Register with service mesh
                      │ - Pull secrets from Vault
                      │ - Wait for app health check
                      │ - Notify monitoring system
                      ▼
               CompleteLifecycleAction (CONTINUE or ABANDON)

TERMINATION LIFECYCLE:
──────────────────────
InService ──▶ [Terminating:Wait] ──▶ Terminated
                      │
                      │ Your hook runs here:
                      │ - Drain connections (ELB does this, but custom too)
                      │ - Flush in-memory queues
                      │ - Deregister from service discovery
                      │ - Upload final logs
                      ▼
               CompleteLifecycleAction (CONTINUE)
```

```bash
# Create termination lifecycle hook
aws autoscaling put-lifecycle-hook \
  --lifecycle-hook-name graceful-shutdown \
  --auto-scaling-group-name checkout-api-prod \
  --lifecycle-transition autoscaling:EC2_INSTANCE_TERMINATING \
  --heartbeat-timeout 120 \
  --default-result CONTINUE \
  --notification-target-arn arn:aws:sqs:us-east-1:123456789:lifecycle-hooks \
  --role-arn arn:aws:iam::123456789:role/asg-lifecycle-role

# Lambda or service processes the hook, then signals completion
aws autoscaling complete-lifecycle-action \
  --lifecycle-hook-name graceful-shutdown \
  --auto-scaling-group-name checkout-api-prod \
  --lifecycle-action-result CONTINUE \
  --instance-id i-0abc123def456
```

### Mixed Instances (Spot + On-Demand)

```bash
# Create ASG with spot + on-demand mix
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name checkout-api-prod \
  --min-size 10 --max-size 100 --desired-capacity 30 \
  --mixed-instances-policy '{
    "LaunchTemplate": {
      "LaunchTemplateSpecification": {
        "LaunchTemplateName": "checkout-api-prod",
        "Version": "$Latest"
      },
      "Overrides": [
        {"InstanceType": "m5.xlarge"},
        {"InstanceType": "m5a.xlarge"},
        {"InstanceType": "m4.xlarge"},
        {"InstanceType": "r5.large"}
      ]
    },
    "InstancesDistribution": {
      "OnDemandBaseCapacity": 10,
      "OnDemandPercentageAboveBaseCapacity": 30,
      "SpotAllocationStrategy": "capacity-optimized",
      "SpotInstancePools": 4
    }
  }' \
  --vpc-zone-identifier "subnet-0a,subnet-0b,subnet-0c"
```

**Cost breakdown with mixed instances:**

- On-demand base (10 instances): always available, predictable cost
- 30% of remaining on-demand: buffer for critical headroom
- 70% spot: ~70% cheaper, tolerate interruptions with graceful draining

---

## 5. Instance Lifecycle

### Full Lifecycle State Machine

```
                    ┌─────────────────┐
                    │   Scale-Out /   │
                    │  Manual Launch  │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │    Pending      │
                    │  (booting)      │
                    └────────┬────────┘
                             │  (if lifecycle hook)
                    ┌────────▼────────┐
                    │  Pending:Wait   │
                    │  (hook running) │
                    └────────┬────────┘
                             │ CONTINUE
                    ┌────────▼────────┐
               ┌───▶  InService      │◀──── Normal operation
               │    │  (healthy)     │
               │    └────────┬───────┘
               │             │  health check fails /
               │             │  scale-in / termination
               │    ┌────────▼───────┐
  re-queue     │    │  Terminating   │
  if error     │    │  (draining)    │
               │    └────────┬───────┘
               │             │ (if lifecycle hook)
               │    ┌────────▼────────┐
               │    │Terminating:Wait │
               └────│  (hook running) │
                    └────────┬────────┘
                             │ CONTINUE
                    ┌────────▼────────┐
                    │   Terminated    │
                    └─────────────────┘
```

### Health Check Configuration

```bash
# ELB health check (preferred — validates app is actually serving traffic)
aws autoscaling update-auto-scaling-group \
  --auto-scaling-group-name checkout-api-prod \
  --health-check-type ELB \
  --health-check-grace-period 120  # seconds before health check starts

# EC2 health check (fallback — only checks instance reachability)
aws autoscaling update-auto-scaling-group \
  --auto-scaling-group-name checkout-api-prod \
  --health-check-type EC2 \
  --health-check-grace-period 60
```

### Graceful Shutdown on the Instance

Your application must handle SIGTERM to shut down cleanly:

```bash
# /etc/systemd/system/checkout-api.service
[Unit]
Description=Checkout API
After=network.target

[Service]
Type=simple
ExecStart=/opt/app/checkout-api
ExecStop=/bin/kill -TERM $MAINPID
TimeoutStopSec=90          # Allow 90s for graceful drain
KillMode=mixed
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
# Custom shutdown script triggered by lifecycle hook
#!/bin/bash
# /opt/scripts/graceful-shutdown.sh

INSTANCE_ID=$(curl -s http://169.254.169.254/latest/meta-data/instance-id)
ASG_NAME=$(aws autoscaling describe-auto-scaling-instances \
  --instance-ids $INSTANCE_ID \
  --query "AutoScalingInstances[0].AutoScalingGroupName" \
  --output text)

# Stop accepting new requests (ELB draining handles connections)
# Wait for in-flight requests to complete
sleep 30

# Flush job queue
/opt/scripts/drain-queue.sh

# Signal lifecycle hook complete
aws autoscaling complete-lifecycle-action \
  --lifecycle-hook-name graceful-shutdown \
  --auto-scaling-group-name $ASG_NAME \
  --lifecycle-action-result CONTINUE \
  --instance-id $INSTANCE_ID
```

---

## 6. Fleet-Wide Operations

### SSM Run Command — Running Commands Across 5000 Hosts

AWS Systems Manager Run Command lets you execute scripts on any number of managed instances without SSH.

```
OPS Team                SSM Service             Target Fleet
─────────               ───────────             ────────────
Submit command ──────▶  Queue command     ──── i-001 (agent polls)
                        Store results     ──── i-002 (agent polls)
                                          ──── ...
View results   ◀──────  Aggregate output  ──── i-5000 (agent polls)
```

**Basic Run Command:**

```bash
# Run a shell command on ALL prod instances (roll across 20% at a time, stop if >5% error rate)
aws ssm send-command \
  --document-name "AWS-RunShellScript" \
  --targets '[{"Key": "tag:env", "Values": ["prod"]}]' \
  --parameters '{"commands": ["systemctl status checkout-api"]}' \
  --max-concurrency "20%" \
  --max-errors "5%" \
  --timeout-seconds 60 \
  --output-s3-bucket-name "ssm-run-output" \
  --output-s3-key-prefix "commands/"

# Run on specific application tier
aws ssm send-command \
  --document-name "AWS-RunShellScript" \
  --targets '[
    {"Key": "tag:app", "Values": ["checkout-api"]},
    {"Key": "tag:env", "Values": ["prod"]}
  ]' \
  --parameters '{"commands": [
    "APP_VERSION=$(cat /opt/app/VERSION)",
    "echo \"Instance: $(hostname) | Version: $APP_VERSION\""
  ]}'

# Check command status
COMMAND_ID="abc-def-123"
aws ssm list-command-invocations \
  --command-id $COMMAND_ID \
  --details \
  --query "CommandInvocations[*].[InstanceId,Status,StatusDetails]" \
  --output table
```

**SSM Documents for complex operations:**

```yaml
# ssm-documents/rotate-tls-cert.yaml
schemaVersion: '2.2'
description: 'Rotate TLS certificate across fleet'
parameters:
  CertArn:
    type: String
    description: 'ACM cert ARN to deploy'
mainSteps:
  - action: aws:runShellScript
    name: downloadCert
    inputs:
      runCommand:
        - aws acm export-certificate --certificate-arn {{ CertArn }} --passphrase $(openssl rand -base64 32) > /tmp/cert.pem
  - action: aws:runShellScript
    name: deployCert
    inputs:
      runCommand:
        - cp /tmp/cert.pem /etc/ssl/certs/app.pem
        - systemctl reload nginx
        - echo "Certificate deployed at $(date)"
  - action: aws:runShellScript
    name: validate
    inputs:
      runCommand:
        - openssl x509 -in /etc/ssl/certs/app.pem -noout -enddate
```

### Patch Management with SSM Patch Manager

```bash
# Create patch baseline (what to patch)
aws ssm create-patch-baseline \
  --name "ProductionLinuxBaseline" \
  --operating-system "AMAZON_LINUX_2023" \
  --approval-rules '{
    "PatchRules": [{
      "PatchFilterGroup": {
        "PatchFilters": [
          {"Key": "CLASSIFICATION", "Values": ["Security", "Bugfix"]},
          {"Key": "SEVERITY", "Values": ["Critical", "Important"]}
        ]
      },
      "ApproveAfterDays": 7,
      "EnableNonSecurity": false
    }]
  }' \
  --rejected-patches "kernel*"  # Never auto-patch kernel

# Create maintenance window: 2 AM every Sunday, 4-hour window, stop scheduling 1h before end
aws ssm create-maintenance-window \
  --name "prod-patching-window" \
  --schedule "cron(0 2 ? * SUN *)" \
  --duration 4 \
  --cutoff 1 \
  --allow-unassociated-targets

# Register target (what to patch)
aws ssm register-target-with-maintenance-window \
  --window-id mw-0abc123 \
  --resource-type INSTANCE \
  --targets '[{"Key": "tag:patch-group", "Values": ["linux-prod-weekly"]}]'

# Register patch task
aws ssm register-task-with-maintenance-window \
  --window-id mw-0abc123 \
  --task-arn "AWS-RunPatchBaseline" \
  --task-type RUN_COMMAND \
  --max-concurrency "10%" \
  --max-errors "5%" \
  --task-parameters '{"Operation": {"Values": ["Install"]}}'
```

**Patch compliance reporting:**

```bash
# How patched is the fleet?
aws ssm describe-instance-patch-states-for-patch-group \
  --patch-group "linux-prod-weekly" \
  --query "InstancePatchStates[*].[InstanceId,MissingCount,FailedCount,InstalledPendingRebootCount]" \
  --output table

# Find critical unpatched instances
aws ssm describe-instance-patch-states \
  --filters '[{
    "Key": "FailedCount",
    "Type": "GreaterThan",
    "Values": ["0"]
  }]' \
  --query "InstancePatchStates[*].[InstanceId,FailedCount,InstalledPendingRebootCount]"
```

---

## 7. OS Image Pipeline

### Full Pipeline Architecture

```html preview title="Full Pipeline Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Full Pipeline Architecture</title>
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
      --motion-total: 3920ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Full Pipeline Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-fleet-management-0-0-title 01-fleet-management-0-0-desc">
        <title id="01-fleet-management-0-0-title">Full Pipeline Architecture</title>
        <desc id="01-fleet-management-0-0-desc">Steps diagram for Full Pipeline Architecture illustrating relationships across Base OS Image (Weekly), CIS Hardening &amp; Security Agents, Runtime Deps &amp; Observability Agents, InSpec + Trivy Verification Suite and 3 related</desc>
        <defs>
          <pattern id="01-fleet-management-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-fleet-management-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-fleet-management-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-fleet-management-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-fleet-management-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-fleet-management-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Base OS Image">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Base OS Image</text>
          <text class="dd-txt-muted" x="160" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Weekly)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: CIS Hardening">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CIS Hardening</text>
          <text class="dd-txt-muted" x="320" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Security Agents</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Runtime Deps &amp;">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Runtime Deps &amp;</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Observability Agents</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: InSpec + Trivy">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">InSpec + Trivy</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verification Suite</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Staging Golden AMI">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Staging Golden AMI</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Production Golden…">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Production Golden…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Distribute Across…">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distribute Across…</text>
          <text class="dd-txt-muted" x="1120" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Update Launch</text>
          <text class="dd-txt-muted" x="1120" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Templates</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### EC2 Image Builder (AWS Native Pipeline)

```bash
# Define image recipe (layers to apply)
aws imagebuilder create-image-recipe \
  --name "checkout-api-recipe" \
  --semantic-version "1.0.0" \
  --parent-image "arn:aws:imagebuilder:us-east-1:aws:image/amazon-linux-2023-x86/x.x.x" \
  --block-device-mappings '[{
    "deviceName": "/dev/xvda",
    "ebs": {"volumeSize": 30, "volumeType": "gp3", "encrypted": true}
  }]' \
  --components '[
    {"componentArn": "arn:aws:imagebuilder:...:component/cis-hardening/1.0.0"},
    {"componentArn": "arn:aws:imagebuilder:...:component/datadog-agent/7.x.x"},
    {"componentArn": "arn:aws:imagebuilder:...:component/checkout-api-runtime/2.4.0"}
  ]'

# Create distribution (which regions to copy to)
aws imagebuilder create-distribution-configuration \
  --name "checkout-api-distribution" \
  --distributions '[
    {
      "region": "us-east-1",
      "amiDistributionConfiguration": {
        "name": "golden-checkout-api-{{ imagebuilder:buildDate }}",
        "description": "Production checkout API AMI",
        "amiTags": {"env": "prod", "managed-by": "imagebuilder"}
      }
    },
    {"region": "us-west-2", "amiDistributionConfiguration": {...}},
    {"region": "eu-west-1", "amiDistributionConfiguration": {...}}
  ]'

# Create pipeline (schedule + assemble)
aws imagebuilder create-image-pipeline \
  --name "checkout-api-pipeline" \
  --image-recipe-arn "arn:aws:imagebuilder:...:image-recipe/checkout-api-recipe/1.0.0" \
  --infrastructure-configuration-arn "arn:..." \
  --distribution-configuration-arn "arn:..." \
  --image-tests-configuration '{"imageTestsEnabled": true, "timeoutMinutes": 60}' \
  --schedule '{"scheduleExpression": "cron(0 0 * * 0)", "pipelineExecutionStartCondition": "EXPRESSION_MATCH_ONLY"}'
```

### Image Rotation and Retirement

```bash
#!/bin/bash
# scripts/rotate-amis.sh
# Keep last 3 golden AMIs, deprecate older ones

APP_NAME=$1
KEEP_COUNT=3

# List golden AMIs sorted by creation date (newest first)
AMIS=$(aws ec2 describe-images \
  --filters "Name=tag:app,Values=$APP_NAME" "Name=tag:managed-by,Values=imagebuilder" \
  --query "sort_by(Images, &CreationDate)[*].[ImageId,CreationDate,Name]" \
  --output text | tac)

TOTAL=$(echo "$AMIS" | wc -l)
RETIRE_COUNT=$((TOTAL - KEEP_COUNT))

if [ $RETIRE_COUNT -le 0 ]; then
  echo "Nothing to retire (only $TOTAL AMIs exist)"
  exit 0
fi

# Deprecate oldest AMIs
echo "$AMIS" | tail -n $RETIRE_COUNT | while read AMI_ID DATE NAME; do
  echo "Deprecating $AMI_ID ($NAME, created $DATE)"
  aws ec2 enable-image-deprecation \
    --image-id $AMI_ID \
    --deprecate-at "$(date -u +%Y-%m-%dT%H:%M:%SZ)"

  # Check if any ASGs still use this AMI
  IN_USE=$(aws autoscaling describe-auto-scaling-groups \
    --query "AutoScalingGroups[?contains(Instances[].ImageId, '$AMI_ID')].AutoScalingGroupName" \
    --output text)

  if [ -n "$IN_USE" ]; then
    echo "WARNING: AMI $AMI_ID still in use by ASG: $IN_USE"
    # Alert via SNS
    aws sns publish \
      --topic-arn arn:aws:sns:us-east-1:123456789:ops-alerts \
      --message "Deprecated AMI $AMI_ID still in use by $IN_USE"
  fi
done
```

---

## 8. Server Groups & Placement

### Availability Zone Distribution

```
Region: us-east-1
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   AZ: 1a     │  │   AZ: 1b     │  │   AZ: 1c     │ │
│  │              │  │              │  │              │ │
│  │  10 servers  │  │  10 servers  │  │  10 servers  │ │
│  │  checkout    │  │  checkout    │  │  checkout    │ │
│  │              │  │              │  │              │ │
│  │  5 servers   │  │  5 servers   │  │  5 servers   │ │
│  │  payments    │  │  payments    │  │  payments    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  Rule: Minimum 2 AZs always active.                     │
│  If 1 AZ fails, remaining 2 handle 100% traffic.        │
└─────────────────────────────────────────────────────────┘
```

**Enforce AZ balancing in Terraform:**

```hcl
resource "aws_autoscaling_group" "checkout_api" {
  name                = "checkout-api-prod"
  min_size            = 9   # Divisible by 3 AZs
  max_size            = 30
  desired_capacity    = 9

  vpc_zone_identifier = [
    aws_subnet.private_1a.id,
    aws_subnet.private_1b.id,
    aws_subnet.private_1c.id
  ]

  # Balance instances across AZs
  availability_zone_distribution {
    capacity_distribution_strategy = "balanced-best-effort"
  }
}
```

### Placement Groups

| Type      | Use Case                                    | Tradeoff                           |
| --------- | ------------------------------------------- | ---------------------------------- |
| Cluster   | HPC, ML training, low latency networking    | All in single AZ, no HA            |
| Spread    | Critical instances — must not fail together | Max 7 instances per AZ per group   |
| Partition | Kafka, Cassandra, Hadoop — rack-aware       | Partition = separate physical rack |

```bash
# Cluster placement group: maximum network throughput
aws ec2 create-placement-group \
  --group-name "ml-training-cluster" \
  --strategy cluster

# Spread placement group: critical instances never share hardware
aws ec2 create-placement-group \
  --group-name "zookeeper-spread" \
  --strategy spread \
  --spread-level rack  # Or 'host' for dedicated hosts

# Partition placement group: Kafka brokers across racks
aws ec2 create-placement-group \
  --group-name "kafka-partitioned" \
  --strategy partition \
  --partition-count 3  # 3 racks

# Launch Kafka broker into specific partition
aws ec2 run-instances \
  --image-id ami-0abc123 \
  --instance-type r5.2xlarge \
  --placement '{
    "GroupName": "kafka-partitioned",
    "PartitionNumber": 1
  }'
```

### Partition Placement for Kafka

```
Partition Group: kafka-partitioned
┌──────────────────────────────────────────────────┐
│                                                  │
│  Partition 1      Partition 2      Partition 3  │
│  (Rack A)         (Rack B)         (Rack C)      │
│                                                  │
│  ┌──────────┐     ┌──────────┐    ┌──────────┐  │
│  │ broker-1 │     │ broker-2 │    │ broker-3 │  │
│  │ broker-4 │     │ broker-5 │    │ broker-6 │  │
│  └──────────┘     └──────────┘    └──────────┘  │
│                                                  │
│  Kafka RF=3: each partition replica on diff rack │
└──────────────────────────────────────────────────┘
```

---

## 9. Bare Metal vs VMs vs Containers Decision Matrix

```
                BARE METAL       VMs (EC2)        CONTAINERS
                ──────────       ─────────        ──────────
Performance     ████████████     ████████░░       ██████████
(CPU/mem)       No hypervisor    ~5% overhead     ~1% overhead

Isolation       ████████████     ████████████     ████████░░░
(security)      Physical         Hypervisor       Namespace/cgroup

Density         ████░░░░░░░░     ██████████░░     ████████████
(workloads/hw)  1 per server     10-50 per server 100s per server

Provisioning    ████░░░░░░░░     ████████░░░░     ████████████
Speed           Minutes-hours    30-90 seconds    1-10 seconds

Cost            ████████████     ██████████░░     ████████████
Efficiency      High fixed cost  Flexible/varied  Best at scale

Operational     ████░░░░░░░░     ████████░░░░     ██████████░░
Complexity      Very high        Moderate         High (orchestration)
```

**Decision guide:**

| Workload                             | Recommendation             | Reasoning                                |
| ------------------------------------ | -------------------------- | ---------------------------------------- |
| ML training (GPU-intensive)          | Bare metal / p4d.24xlarge  | No hypervisor overhead on GPU ops        |
| High-frequency trading               | Bare metal                 | Microsecond latency, no jitter           |
| Standard web services                | EC2 + containers (ECS/EKS) | Cost efficiency, fast scaling            |
| Stateful databases (Postgres, MySQL) | EC2 (large instances)      | Persistent storage, memory control       |
| Stateless microservices              | Containers on ECS/EKS      | Density, fast deploys, easy scaling      |
| Batch jobs                           | Spot containers (Fargate)  | Cheapest, disposable                     |
| Legacy apps needing full OS          | EC2 VMs                    | Compatibility, can't containerize easily |

---

## 10. Real-World Fleet Architecture: 3000-Server E-Commerce Platform

### Platform Overview

```
3000 instances across 3 regions (us-east-1, eu-west-1, ap-southeast-1)
Peak traffic: Black Friday — 10x normal load
Steady state: 1000 instances per region
```

### Architecture Diagram

```
                         ┌─────────────────────────────┐
                         │   Global Traffic Manager     │
                         │   (Route53 latency routing)  │
                         └──────┬──────────┬────────────┘
                                │          │
               ┌────────────────▼───┐  ┌───▼─────────────────┐
               │    us-east-1       │  │    eu-west-1         │
               │    400 instances   │  │    400 instances     │
               └────────┬───────────┘  └──────────────────────┘
                        │
          ┌─────────────┼──────────────┐
          │             │              │
    ┌─────▼─────┐ ┌─────▼─────┐ ┌─────▼─────┐
    │  AZ: 1a   │ │  AZ: 1b   │ │  AZ: 1c   │
    │           │ │           │ │           │
    │ Tier:     │ │ Tier:     │ │ Tier:     │
    │  Web ×40  │ │  Web ×40  │ │  Web ×40  │
    │  API ×30  │ │  API ×30  │ │  API ×30  │
    │  Worker×10│ │  Worker×10│ │  Worker×10│
    │  Cache ×5 │ │  Cache ×5 │ │  Cache ×5 │
    └───────────┘ └───────────┘ └───────────┘

    Total per region: ~400 active instances
    Black Friday peak: ~1200 instances (3x via predictive scaling)
```

### ASG Configuration per Tier

| ASG Name           | Min | Desired | Max | Instance Type | Spot % |
| ------------------ | --- | ------- | --- | ------------- | ------ |
| web-frontend-prod  | 30  | 120     | 600 | m5.large      | 70%    |
| checkout-api-prod  | 15  | 90      | 300 | m5.xlarge     | 50%    |
| inventory-api-prod | 10  | 30      | 150 | m5.large      | 60%    |
| search-api-prod    | 6   | 24      | 60  | r5.2xlarge    | 40%    |
| order-worker-prod  | 5   | 30      | 200 | m5.large      | 80%    |
| session-cache-prod | 3   | 9       | 9   | r6g.2xlarge   | 0%     |

Note: Session cache uses 0% spot — cache loss would degrade all users.

### Fleet Operations Runbook

```bash
#!/bin/bash
# daily-fleet-health.sh — Run every morning

echo "=== Fleet Health Report $(date) ==="

# 1. Instance counts by tier
for ASG in web-frontend-prod checkout-api-prod inventory-api-prod; do
  DESIRED=$(aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names $ASG \
    --query "AutoScalingGroups[0].DesiredCapacity")
  HEALTHY=$(aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names $ASG \
    --query "AutoScalingGroups[0].Instances[?HealthStatus=='Healthy'] | length(@)")
  echo "$ASG: $HEALTHY/$DESIRED healthy"
done

# 2. Patch compliance
aws ssm describe-patch-group-state \
  --patch-group "linux-prod-weekly" \
  --query "Instances | {Total: length(@), Patched: length([?PatchComplianceStatus=='COMPLIANT'])}"

# 3. AMI age check (alert if golden AMI > 30 days old)
AMI_AGE=$(aws ec2 describe-images \
  --filters "Name=tag:app,Values=checkout-api" "Name=tag:env,Values=prod" \
  --query "sort_by(Images, &CreationDate)[-1].CreationDate" \
  --output text)
echo "Latest golden AMI created: $AMI_AGE"

# 4. Spot interruption risk
aws ec2 describe-spot-instance-requests \
  --filters "Name=state,Values=active" \
  --query "SpotInstanceRequests[*].[InstanceId,Status.Code,LaunchSpecification.InstanceType]" \
  --output table
```

### Incident Response: 100 Instances Suddenly Unhealthy

```
TIMELINE:
T+0:00  Alarm fires: checkout-api ELB 5xx > 5%
T+0:02  On-call receives PagerDuty alert
T+0:03  Check ASG status

$ aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names checkout-api-prod \
    --query "AutoScalingGroups[0].{Desired:DesiredCapacity,Healthy:Instances[?HealthStatus=='Healthy']|length(@),Unhealthy:Instances[?HealthStatus=='Unhealthy']|length(@)}"

Output: {Desired: 90, Healthy: 45, Unhealthy: 45}

T+0:05  Check recent ASG activities
$ aws autoscaling describe-scaling-activities \
    --auto-scaling-group-name checkout-api-prod \
    --max-items 10

T+0:07  Hypothesis: bad AMI deployment
        Check which AMI unhealthy instances are running

$ aws ec2 describe-instances \
    --filters "Name=tag:app,Values=checkout-api" \
    --query "Reservations[].Instances[*].[InstanceId,ImageId,State.Name]" \
    --output text | sort -k2

T+0:08  Confirm: unhealthy instances all running ami-0bad123 (new)
        Healthy instances running ami-0good456 (previous)

T+0:09  ROLLBACK: Update launch template to previous version
$ aws ec2 modify-launch-template \
    --launch-template-name checkout-api-prod \
    --default-version 3  # Previous good version

T+0:10  Terminate unhealthy instances (ASG will replace with old AMI)
$ aws autoscaling set-instance-health \
    --instance-id i-0bad001 \
    --health-status Unhealthy

T+0:15  ASG replaces instances with previous AMI
T+0:20  Error rate returns to baseline
T+0:25  Post-incident review scheduled
```

### Black Friday Pre-Scaling Runbook

```bash
#!/bin/bash
# pre-scale-black-friday.sh

echo "Pre-scaling fleet for Black Friday..."

# Scale ASGs to Black Friday capacity 2 hours before
declare -A ASG_TARGETS=(
  ["web-frontend-prod"]=400
  ["checkout-api-prod"]=250
  ["inventory-api-prod"]=100
  ["search-api-prod"]=60
  ["order-worker-prod"]=150
)

for ASG in "${!ASG_TARGETS[@]}"; do
  TARGET=${ASG_TARGETS[$ASG]}
  echo "Scaling $ASG to $TARGET..."
  aws autoscaling update-auto-scaling-group \
    --auto-scaling-group-name $ASG \
    --desired-capacity $TARGET
done

# Verify all instances healthy before traffic surge
echo "Waiting for instances to become healthy..."
for ASG in "${!ASG_TARGETS[@]}"; do
  while true; do
    HEALTHY=$(aws autoscaling describe-auto-scaling-groups \
      --auto-scaling-group-names $ASG \
      --query "AutoScalingGroups[0].Instances[?HealthStatus=='Healthy'] | length(@)")
    TARGET=${ASG_TARGETS[$ASG]}
    echo "$ASG: $HEALTHY/$TARGET healthy"
    [ "$HEALTHY" -ge "$TARGET" ] && break
    sleep 30
  done
done

echo "Fleet pre-scaled and healthy. Ready for Black Friday."
```

---

## Quick Reference: Key Commands

```bash
# --- Fleet Status ---
# All running instances with tags
aws ec2 describe-instances --filters "Name=instance-state-name,Values=running" \
  --query "Reservations[].Instances[*].[InstanceId,InstanceType,Tags[?Key=='app'].Value|[0],Tags[?Key=='env'].Value|[0]]" \
  --output table

# ASG health summary
aws autoscaling describe-auto-scaling-groups \
  --query "AutoScalingGroups[*].{Name:AutoScalingGroupName,Min:MinSize,Desired:DesiredCapacity,Max:MaxSize,Healthy:Instances[?HealthStatus=='Healthy']|length(@)}" \
  --output table

# --- AMI Operations ---
# Find latest golden AMI for an app
aws ec2 describe-images \
  --filters "Name=tag:app,Values=checkout-api" "Name=is-public,Values=false" \
  --query "sort_by(Images, &CreationDate)[-1].[ImageId,CreationDate,Name]" \
  --output text

# --- SSM Operations ---
# Count managed vs unmanaged instances
aws ssm describe-instance-information \
  --query "length(InstanceInformationList)"

# Run command and wait for results
COMMAND_ID=$(aws ssm send-command \
  --document-name "AWS-RunShellScript" \
  --targets '[{"Key":"tag:env","Values":["prod"]}]' \
  --parameters '{"commands":["uptime"]}' \
  --query "Command.CommandId" --output text)

aws ssm list-command-invocations --command-id $COMMAND_ID --details \
  --query "CommandInvocations[*].[InstanceId,Status,CommandPlugins[0].Output]" \
  --output table

# --- Scaling Operations ---
# Trigger immediate scale-out
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name checkout-api-prod \
  --desired-capacity 50 \
  --honor-cooldown

# Suspend scale-in during maintenance
aws autoscaling suspend-processes \
  --auto-scaling-group-name checkout-api-prod \
  --scaling-processes Terminate

# Resume after maintenance
aws autoscaling resume-processes \
  --auto-scaling-group-name checkout-api-prod \
  --scaling-processes Terminate
```

---

## Summary: Fleet Management Principles

| Principle                                  | Implementation                                             |
| ------------------------------------------ | ---------------------------------------------------------- |
| Every server is tagged                     | Enforce with AWS Config rules and IAM SCPs                 |
| Images are immutable                       | Golden AMIs via Packer/Image Builder, never patch in-place |
| State is in launch templates               | Version controlled, rollback is changing default version   |
| Scale horizontally                         | ASGs with mixed instances, target tracking policies        |
| Patch via image replacement                | New AMI + rolling ASG update instead of SSM patching       |
| Audit everything                           | SSM Inventory + Athena for fleet-wide queries              |
| Graceful shutdown everywhere               | Lifecycle hooks + SIGTERM handlers in every service        |
| Spread across AZs                          | Min 2 AZs, ideally 3, capacity divisible by AZ count       |
| Spot for stateless, on-demand for stateful | Session stores, DBs never on spot                          |
| Automate runbooks                          | SSM Documents replace manual SSH runbooks                  |
