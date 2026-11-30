# AWS Services Overview for Engineers

AWS has 200+ services. You do not need all of them. This guide covers the ~25 services that matter most for building and operating production systems, organized by function.

---

## Service Map

### Identity & Networking Foundation

| Service                        | One-Liner                              |
| ------------------------------ | -------------------------------------- |
| **[IAM](01-IAM.md)**           | Who can do what to which resource      |
| **[VPC](02-VPC.md)**           | Your private network in the cloud      |
| **[Route 53](11-ROUTE53.md)**  | DNS + health checks + routing policies |

### Compute

| Service                          | One-Liner                                             |
| -------------------------------- | ----------------------------------------------------- |
| **[EC2](03-EC2.md)**             | Virtual machines you fully control                    |
| **[Lambda](07-LAMBDA.md)**       | Run code without managing servers                     |
| **[ECS / EKS](08-ECS-EKS.md)**   | Run containers (Docker-managed vs Kubernetes-managed) |
| **[Fargate](08-ECS-EKS.md)**     | Serverless compute engine for containers              |

### Storage & Databases

| Service                              | One-Liner                                        |
| ------------------------------------ | ------------------------------------------------ |
| **[S3](04-S3.md)**                   | Infinite object storage with 11 nines durability |
| **[RDS / Aurora](05-RDS-AURORA.md)** | Managed relational databases (Postgres, MySQL)   |
| **[DynamoDB](06-DYNAMODB.md)**       | Serverless NoSQL with single-digit ms latency    |
| **[ElastiCache](16-ELASTICACHE.md)** | Managed Valkey, Redis OSS, or Memcached          |
| **[Redshift](26-REDSHIFT.md)**       | Columnar data warehouse for analytics            |

### Networking & Content Delivery

| Service                              | One-Liner                                       |
| ------------------------------------ | ----------------------------------------------- |
| **[ALB / NLB](10-ALB-NLB.md)**       | Layer 7 (HTTP) and Layer 4 (TCP) load balancers |
| **[CloudFront](12-CLOUDFRONT.md)**   | Global CDN with edge caching                    |
| **[API Gateway](09-API-GATEWAY.md)** | Managed REST/WebSocket/HTTP API front door      |

### Messaging & Events

| Service                              | One-Liner                                           |
| ------------------------------------ | --------------------------------------------------- |
| **[SQS](13-SQS-SNS.md)**             | Managed message queue (decoupling)                  |
| **[SNS](13-SQS-SNS.md)**             | Pub/sub fan-out notifications                       |
| **[EventBridge](14-EVENTBRIDGE.md)** | Serverless event bus for event-driven architectures |
| **[Kinesis](15-KINESIS.md)**         | Real-time data streaming                            |

### Security & Encryption

| Service                                    | One-Liner                                    |
| ------------------------------------------ | -------------------------------------------- |
| **[KMS](19-KMS-SECRETS.md)**               | Managed encryption keys                      |
| **[Secrets Manager](19-KMS-SECRETS.md)**   | Rotate and retrieve secrets programmatically |
| **[WAF / Shield](21-WAF-SHIELD.md)**       | Web application firewall + DDoS protection   |
| **[Cognito](20-COGNITO.md)**               | User sign-up, sign-in, and access control    |

### Observability

| Service                              | One-Liner                                   |
| ------------------------------------ | ------------------------------------------- |
| **[CloudWatch](17-CLOUDWATCH.md)**   | Metrics, logs, alarms, dashboards           |
| **[CloudTrail](17-CLOUDWATCH.md)**   | Audit log of every API call in your account |
| **[X-Ray](17-CLOUDWATCH.md)**        | Distributed tracing for microservices       |

### DevOps & IaC

| Service                                          | One-Liner                                                 |
| ------------------------------------------------ | --------------------------------------------------------- |
| **[CloudFormation](18-CLOUDFORMATION-CDK.md)**   | Infrastructure as Code (YAML/JSON templates)              |
| **[CDK](18-CLOUDFORMATION-CDK.md)**              | IaC using real programming languages (TypeScript, Python) |
| **[CodePipeline](23-CODEPIPELINE.md)**           | Managed CI/CD pipeline                                    |
| **[Systems Manager](24-SYSTEMS-MANAGER.md)**     | Operational hub: parameter store, patching, run commands  |
| **[Step Functions](22-STEP-FUNCTIONS.md)**       | Visual workflow orchestration for distributed apps        |

### Other Essentials

| Service                        | One-Liner                         |
| ------------------------------ | --------------------------------- |
| **[ECR](08-ECS-EKS.md)**       | Private Docker container registry |
| **[SES](25-SES.md)**           | Transactional and bulk email      |

---

## How to Think About AWS

**Rule 1: Start with the problem, not the service.** AWS markets services aggressively. Ask "what problem am I solving?" before picking a service.

**Rule 2: Managed > Self-hosted.** Unless you have a very specific reason, use managed services. You're paying for someone else's on-call rotation.

**Rule 3: Region and AZ awareness.** Every resource lives in a Region (e.g., `us-east-1`) and usually an Availability Zone (e.g., `us-east-1a`). Design for multi-AZ from day one.

**Rule 4: Everything is an API call.** The AWS Console is just a GUI over the API. Learn the CLI and SDKs -- that's how you automate.

**Rule 5: Least privilege everywhere.** Every service, every role, every user gets the minimum permissions needed. No `*` wildcards in production.

---

## Essential CLI Setup

```bash
# Install AWS CLI
brew install awscli

# Configure credentials
aws configure
# AWS Access Key ID: ****
# AWS Secret Access Key: ****
# Default region name: us-east-1
# Default output format: json

# Use named profiles for multiple accounts
aws configure --profile staging
aws s3 ls --profile staging

# Use SSO (recommended for organizations)
aws configure sso
aws sso login --profile my-sso-profile
```

## Key CLI Patterns

```bash
# Describe / List (read)
aws ec2 describe-instances --filters "Name=tag:Env,Values=prod"
aws s3 ls s3://my-bucket/prefix/

# Create / Put (write)
aws s3 cp ./file.txt s3://my-bucket/
aws ec2 run-instances --image-id ami-xxx --instance-type t3.micro

# Use --query for JMESPath filtering
aws ec2 describe-instances --query 'Reservations[].Instances[].{ID:InstanceId,State:State.Name}'

# Use --output for format control
aws iam list-users --output table
```

---

## Chapter Index

| #  | File                                                 | Topic                                  | Key Concepts                                                           |
| -- | ---------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| 01 | [01-IAM.md](01-IAM.md)                               | Identity & Access Management (IAM)     | Users, roles, policies, evaluation logic, permission boundaries, STS   |
| 02 | [02-VPC.md](02-VPC.md)                               | VPC & Networking                       | CIDR blocks, subnets, IGW/NAT, route tables, Security Groups vs NACLs  |
| 03 | [03-EC2.md](03-EC2.md)                               | Elastic Compute Cloud (EC2)            | Instance families, EBS volumes, AMIs, Auto Scaling Groups, purchasing  |
| 04 | [04-S3.md](04-S3.md)                                 | Simple Storage Service (S3)            | Buckets, storage classes, lifecycle rules, versioning, presigned URLs  |
| 05 | [05-RDS-AURORA.md](05-RDS-AURORA.md)                 | RDS & Aurora                           | Multi-AZ failover, read replicas, Aurora storage architecture, proxies |
| 06 | [06-DYNAMODB.md](06-DYNAMODB.md)                     | DynamoDB                               | Partition/sort keys, RCU/WCU, GSIs, single-table design, Streams       |
| 07 | [07-LAMBDA.md](07-LAMBDA.md)                         | AWS Lambda                             | Execution environments, cold starts, concurrency, event source mapping |
| 08 | [08-ECS-EKS.md](08-ECS-EKS.md)                       | ECS, EKS, Fargate & ECR                | Task definitions, Fargate vs EC2, Service Connect, Kubernetes scaling  |
| 09 | [09-API-GATEWAY.md](09-API-GATEWAY.md)               | API Gateway                            | REST vs HTTP vs WebSocket APIs, authorizers, throttling, stages        |
| 10 | [10-ALB-NLB.md](10-ALB-NLB.md)                       | Elastic Load Balancing (ALB & NLB)     | Layer 7 vs Layer 4 routing, target groups, health checks, TLS offload  |
| 11 | [11-ROUTE53.md](11-ROUTE53.md)                       | Route 53 (DNS)                         | Hosted zones, alias records, latency/weighted/failover routing         |
| 12 | [12-CLOUDFRONT.md](12-CLOUDFRONT.md)                 | CloudFront (CDN)                       | Edge caching, OAC, VPC origins, CloudFront Functions vs Lambda@Edge    |
| 13 | [13-SQS-SNS.md](13-SQS-SNS.md)                       | SQS & SNS (Messaging)                  | Standard vs High-Throughput FIFO, visibility timeouts, DLQs, fan-out   |
| 14 | [14-EVENTBRIDGE.md](14-EVENTBRIDGE.md)               | EventBridge                            | Event buses, content-based rules, schema registry, archive & replay    |
| 15 | [15-KINESIS.md](15-KINESIS.md)                       | Kinesis (Data Streaming)               | Data Streams shards, enhanced fan-out, Data Firehose delivery          |
| 16 | [16-ELASTICACHE.md](16-ELASTICACHE.md)               | ElastiCache (Valkey, Redis, Memcached) | Cluster mode sharding, Multi-AZ failover, Serverless, caching patterns |
| 17 | [17-CLOUDWATCH.md](17-CLOUDWATCH.md)                 | CloudWatch, CloudTrail & X-Ray         | Metrics, Logs Insights, composite alarms, API audit trails, tracing    |
| 18 | [18-CLOUDFORMATION-CDK.md](18-CLOUDFORMATION-CDK.md) | CloudFormation & CDK                   | Stacks, change sets, drift detection, L1/L2/L3 CDK constructs          |
| 19 | [19-KMS-SECRETS.md](19-KMS-SECRETS.md)               | KMS & Secrets Manager                  | Envelope encryption, key policies, automatic secret rotation, caching  |
| 20 | [20-COGNITO.md](20-COGNITO.md)                       | Cognito                                | User Pools (OIDC/JWT), Identity Pools, OAuth flows, MFA                |
| 21 | [21-WAF-SHIELD.md](21-WAF-SHIELD.md)                 | WAF & Shield                           | Web ACL rules, rate-based blocking, managed rule groups, L3-L7 DDoS    |
| 22 | [22-STEP-FUNCTIONS.md](22-STEP-FUNCTIONS.md)         | Step Functions                         | Standard vs Express workflows, ASL states, retries, saga orchestration |
| 23 | [23-CODEPIPELINE.md](23-CODEPIPELINE.md)             | CodePipeline, CodeBuild & CodeDeploy   | CI/CD stages, buildspecs, blue/green & canary deployments              |
| 24 | [24-SYSTEMS-MANAGER.md](24-SYSTEMS-MANAGER.md)       | Systems Manager (SSM)                  | Parameter Store, Session Manager, Run Command, Patch Manager           |
| 25 | [25-SES.md](25-SES.md)                               | Simple Email Service (SES)             | DKIM/SPF/DMARC authentication, bounce/complaint handling, reputation   |
| 26 | [26-REDSHIFT.md](26-REDSHIFT.md)                     | Redshift (Data Warehouse)              | MPP columnar storage, DISTKEY/SORTKEY, COPY/UNLOAD, Spectrum           |
| 27 | [27-IAC-BEST-PRACTICES.md](27-IAC-BEST-PRACTICES.md) | IaC Best Practices                     | State locking, module design, GitOps CI/CD, blast radius reduction     |

