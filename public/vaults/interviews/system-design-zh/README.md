# 系统设计面试准备指南

## 概述

本目录包含全面的系统设计面试准备材料，涵盖**43个主题**，横跨经典基础、基础设施深度剖析、特定领域系统、SaaS与平台系统以及2025-2026年的新兴趋势。每份指南都遵循结构化方法，包含数据建模、架构图、权衡分析和扩展策略。

## 使用方法

1. **从框架开始** - 首先阅读 `00-FRAMEWORK.md`。它教你用4步法应对任何系统设计问题。
2. **按优先级学习主题** - 主题按面试出现频率排序。优先关注第一梯队。
3. **配合图表练习** - 每个主题都包含 Mermaid 架构图、ASCII 示意图，核心主题还配有交互式 HTML 模拟器，方便你在白板上重新绘制并直观验证底层机制。
4. **复习数据模型** - 理解 Schema 设计决策及其背后的原因。
5. **掌握权衡分析** - 面试官更关注你的推理过程，而非"正确"答案。

## 目录

### 框架

| #   | 文件                               | 描述                  |
| --- | ---------------------------------- | --------------------- |
| 0   | [00-FRAMEWORK.md](00-FRAMEWORK.md) | 系统设计面试的4步框架 |

### 第一梯队：必须掌握（80%以上的面试会考到）

| #   | 文件                                       | 主题                      | 核心概念                                            |
| --- | ------------------------------------------ | ------------------------- | --------------------------------------------------- |
| 1   | [01-URL-SHORTENER.md](01-URL-SHORTENER.md) | 短链接服务 (TinyURL)      | 哈希、Base62 编码、读密集型系统                     |
| 2   | [02-RATE-LIMITER.md](02-RATE-LIMITER.md)   | 限流器                    | Token Bucket、滑动窗口、分布式计数                  |
| 3   | [03-CHAT-SYSTEM.md](03-CHAT-SYSTEM.md)     | 聊天系统 (WhatsApp)       | WebSocket、消息队列、在线状态 (Presence)            |
| 4   | [04-NEWS-FEED.md](04-NEWS-FEED.md)         | 信息流 (Twitter/Facebook) | 扇出 (Fan-out)、排序推荐、多级缓存                  |

### 第二梯队：高频考题（50-80%的面试会考到）

| #   | 文件                                                   | 主题                 | 核心概念                              |
| --- | ------------------------------------------------------ | -------------------- | ------------------------------------- |
| 5   | [05-NOTIFICATION-SYSTEM.md](05-NOTIFICATION-SYSTEM.md) | 通知系统             | 推拉模式、优先级队列、消息去重        |
| 6   | [06-DISTRIBUTED-CACHE.md](06-DISTRIBUTED-CACHE.md)     | 分布式缓存 (Redis)   | 一致性哈希、驱逐策略、主从复制        |
| 7   | [07-SEARCH-AUTOCOMPLETE.md](07-SEARCH-AUTOCOMPLETE.md) | 搜索自动补全         | Trie 前缀树、前缀匹配、热度排序       |
| 8   | [08-VIDEO-STREAMING.md](08-VIDEO-STREAMING.md)         | 视频流媒体 (YouTube) | CDN 分发、视频转码、自适应码率 (ABR)  |

### 第三梯队：进阶主题（30-50%的面试会考到）

| #   | 文件                                               | 主题                   | 核心概念                                  |
| --- | -------------------------------------------------- | ---------------------- | ----------------------------------------- |
| 9   | [09-MESSAGE-QUEUE.md](09-MESSAGE-QUEUE.md)         | 分布式消息队列 (Kafka) | 分区机制、Offset 偏移量、消费者组         |
| 10  | [10-KEY-VALUE-STORE.md](10-KEY-VALUE-STORE.md)     | 键值存储               | LSM Tree、一致性哈希、Quorum 副本复制     |
| 11  | [11-WEB-CRAWLER.md](11-WEB-CRAWLER.md)             | 网络爬虫               | BFS 调度、抓取礼貌策略、内容去重          |
| 12  | [12-PROXIMITY-SERVICE.md](12-PROXIMITY-SERVICE.md) | 附近服务 (Yelp)        | Geohash、Quadtree 四叉树、空间索引        |

### 第四梯队：2025-2026年新兴主题

| #   | 文件                                                   | 主题                     | 核心概念                                                     |
| --- | ------------------------------------------------------ | ------------------------ | ------------------------------------------------------------ |
| 13  | [13-RAG-LLM-SERVING.md](13-RAG-LLM-SERVING.md)         | RAG 流水线与 LLM 服务    | Vector DB、向量嵌入、混合检索、文档分块、推理扩展            |
| 14  | [14-ML-RECOMMENDATION.md](14-ML-RECOMMENDATION.md)     | 机器学习推荐系统         | Feature Store、协同过滤、双塔模型、A/B 测试                  |
| 15  | [15-PAYMENT-SYSTEM.md](15-PAYMENT-SYSTEM.md)           | 支付系统 (Stripe)        | 精确一次语义、幂等性、复式记账账本、PCI 合规                 |
| 16  | [16-GOOGLE-MAPS.md](16-GOOGLE-MAPS.md)                 | 谷歌地图 / 导航          | 收缩层次结构 (CH)、瓦片渲染、实时路况、ETA 预估              |
| 17  | [17-RIDE-SHARING.md](17-RIDE-SHARING.md)               | 网约车 (Uber/Lyft)       | 地理空间匹配、动态溢价、行程状态机、ETA 预估                 |
| 18  | [18-DISTRIBUTED-LOGGING.md](18-DISTRIBUTED-LOGGING.md) | 分布式日志 (ELK/Datadog) | 日志采集、Elasticsearch、分布式链路追踪、告警、可观测性      |

### 第五梯队：基础设施与架构深度剖析（2025-2026）

| #   | 文件                                                                 | 主题                        | 核心概念                                                         |
| --- | -------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------- |
| 19  | [19-UNIQUE-ID-GENERATOR.md](19-UNIQUE-ID-GENERATOR.md)               | 唯一ID生成器 (Snowflake)    | Snowflake 位布局、ULID、UUID v7、时钟回拨、K-有序性              |
| 20  | [20-COLLABORATIVE-EDITOR.md](20-COLLABORATIVE-EDITOR.md)             | 协同编辑器 (Google Docs)    | CRDT、操作转换 (OT)、实时同步、在线光标、冲突消解                |
| 21  | [21-OBJECT-STORAGE.md](21-OBJECT-STORAGE.md)                         | 对象存储 (Amazon S3)        | 纠删码 (Erasure Coding)、11个9持久性、分片上传、生命周期策略     |
| 22  | [22-DISTRIBUTED-TASK-SCHEDULER.md](22-DISTRIBUTED-TASK-SCHEDULER.md) | 分布式任务调度器 (Temporal) | DAG 执行、持久化执行、Saga 模式、工作流编排                      |
| 23  | [23-AI-AGENT-ORCHESTRATION.md](23-AI-AGENT-ORCHESTRATION.md)         | AI Agent 编排平台           | 多智能体系统、工具调用、安全护栏、记忆系统、模型路由             |
| 24  | [24-EVENT-SOURCING-CQRS.md](24-EVENT-SOURCING-CQRS.md)               | 事件溯源与 CQRS             | 追加事件日志、读模型投影、Saga、Schema 演进、DDD                 |
| 25  | [25-CONTENT-DELIVERY-NETWORK.md](25-CONTENT-DELIVERY-NETWORK.md)     | 内容分发网络 (Cloudflare)   | 边缘计算、分层缓存、Anycast 路由、HTTP/3 QUIC、DDoS 防护         |
| 26  | [26-ECOMMERCE-INVENTORY.md](26-ECOMMERCE-INVENTORY.md)               | 电商库存与订单 (Amazon)     | 库存预占、Saga 模式、秒杀高并发、订单状态机                      |

### 第六梯队：特定领域系统（面试高频）

| #   | 文件                                                   | 主题                         | 核心概念                                                     |
| --- | ------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------ |
| 27  | [27-AUTH-SSO-SYSTEM.md](27-AUTH-SSO-SYSTEM.md)         | 认证与单点登录系统           | OAuth 2.0、OIDC、SAML、JWT、MFA、WebAuthn、会话管理          |
| 28  | [28-AD-SERVING-RTB.md](28-AD-SERVING-RTB.md)           | 广告投放与实时竞价           | RTB 竞价、DSP/SSP、CTR 预估、频次控制、归因分析              |
| 29  | [29-BOOKING-RESERVATION.md](29-BOOKING-RESERVATION.md) | 预订系统 (Airbnb)            | 防止重复预订、超售策略、候补名单、动态定价                   |
| 30  | [30-FOOD-DELIVERY.md](30-FOOD-DELIVERY.md)             | 外卖配送 (DoorDash)          | 三方市场匹配、智能派单、骑手合单、ETA 预测                   |
| 31  | [31-SEARCH-ENGINE.md](31-SEARCH-ENGINE.md)             | 全文搜索引擎 (Elasticsearch) | 倒排索引、BM25、分面检索、混合搜索、近实时 (NRT) 索引        |

### 第七梯队：平台与信任系统（面试中频）

| #   | 文件                                                 | 主题                            | 核心概念                                                     |
| --- | ---------------------------------------------------- | ------------------------------- | ------------------------------------------------------------ |
| 32  | [32-ANALYTICS-PLATFORM.md](32-ANALYTICS-PLATFORM.md) | 数据分析平台 (Mixpanel)         | 事件摄入、漏斗分析、同期群、留存率、OLAP、HyperLogLog        |
| 33  | [33-MARKETPLACE.md](33-MARKETPLACE.md)               | 电商平台 (Airbnb/Etsy)          | 双边匹配、担保托管、信任与安全、评价体系、冷启动             |
| 34  | [34-CONTENT-MODERATION.md](34-CONTENT-MODERATION.md) | 内容审核 (Facebook)             | 机器学习分类、感知哈希匹配、人工审核、申诉流、策略引擎       |
| 35  | [35-DIGITAL-WALLET.md](35-DIGITAL-WALLET.md)         | 数字钱包与账本 (PayPal)         | 复式记账、P2P 转账、KYC/AML 合规、对账清算、反欺诈           |
| 36  | [36-API-GATEWAY.md](36-API-GATEWAY.md)               | API 网关与服务网格 (Kong/Envoy) | 路由转发、熔断器、mTLS、服务发现、Sidecar 代理               |

### 第八梯队：SaaS与平台系统

| #   | 文件                                                     | 主题                        | 核心概念                                                 |
| --- | -------------------------------------------------------- | --------------------------- | -------------------------------------------------------- |
| 37  | [37-SUBSCRIPTION-BILLING.md](37-SUBSCRIPTION-BILLING.md) | 订阅与计费系统              | 套餐管理、催缴流程 (Dunning)、按比例折算、用量计费、重试 |
| 38  | [38-MULTI-TENANT-SAAS.md](38-MULTI-TENANT-SAAS.md)       | 多租户 SaaS 平台            | Schema 隔离、资源配额、租户路由、数据分区                |
| 39  | [39-FEATURE-FLAGS.md](39-FEATURE-FLAGS.md)               | 功能开关系统 (LaunchDarkly) | 开关求值、定向规则、渐进式灰度发布、A/B 测试             |
| 40  | [40-CMS.md](40-CMS.md)                                   | 内容管理系统                | 内容建模、编辑审批流、版本控制、Headless API             |
| 41  | [41-TICKETING-SYSTEM.md](41-TICKETING-SYSTEM.md)         | 工单与客服系统 (Zendesk)    | 队列路由、SLA 追踪、工单升级、全渠道接入                 |
| 42  | [42-LOYALTY-REWARDS.md](42-LOYALTY-REWARDS.md)           | 会员与积分系统              | 积分账本、会员等级计算、积分兑换、生态伙伴集成           |
| 43  | [43-ELEARNING-PLATFORM.md](43-ELEARNING-PLATFORM.md)     | 在线学习平台 (Coursera)     | 学习进度跟踪、视频分发、可验证证书、自适应学习           |

## 快速参考：常见构建模块

以下构建模块在多个系统设计问题中反复出现：

| 构建模块                | 使用场景            | 用途                                       |
| ----------------------- | ------------------- | ------------------------------------------ |
| **Load Balancer**       | 所有系统            | 将流量分发到多台服务器                     |
| **CDN**                 | 视频、信息流        | 将静态内容缓存到离用户更近的位置           |
| **Message Queue**       | 聊天、通知、信息流  | 异步处理、解耦                             |
| **Cache (Redis)**       | 所有读密集型系统    | 降低数据库负载                             |
| **Database Sharding**   | 所有大规模系统      | 水平数据分区                               |
| **Consistent Hashing**  | 缓存、键值存储      | 均匀数据分布                               |
| **Rate Limiter**        | 所有公开 API        | 防止滥用                                   |
| **WebSocket**           | 聊天、通知          | 实时双向通信                               |
| **Bloom Filter**        | 爬虫、缓存          | 概率性成员检测                             |
| **Zookeeper**           | 队列、键值存储      | 分布式协调                                 |
| **Vector Database**     | RAG、推荐系统       | 基于 Embeddings 的相似性搜索               |
| **Feature Store**       | 推荐系统、机器学习  | 在线/离线提供 ML 特征                      |
| **Graph Algorithms**    | 地图、社交网络      | 最短路径、匹配                             |
| **State Machine**       | 支付、网约车        | 建模实体生命周期                           |
| **OpenTelemetry**       | 日志、链路追踪      | 可观测性基础设施                           |
| **CRDT / OT**           | 协同编辑器          | 无冲突复制数据类型                         |
| **Erasure Coding**      | 对象存储            | 低开销的容错存储                           |
| **Snowflake IDs**       | ID 生成器、所有系统 | 时间可排序的分布式唯一 ID                  |
| **Saga Pattern**        | 任务调度器、电商    | 分布式事务协调                             |
| **Edge Compute**        | CDN                 | 在边缘节点运行代码（Workers、Lambda@Edge） |
| **Event Sourcing**      | CQRS、审计系统      | 以追加写入的事件日志作为数据源             |
| **LLM Routing**         | AI Agent 编排       | 成本/质量模型选择与级联                    |
| **Inverted Index**      | 搜索引擎            | 基于 BM25 评分的全文搜索                   |
| **Escrow**              | 电商平台、钱包      | 在交易完成前托管资金                       |
| **Double-Entry Ledger** | 钱包、支付          | 每笔借方都有对应的贷方                     |
| **Circuit Breaker**     | API 网关            | 防止跨服务级联故障                         |
| **RTB Auction**         | 广告投放            | 100ms 预算内的实时竞价                     |
| **Sidecar Proxy**       | Service Mesh        | 每个 Pod 的网络代理（Envoy）               |
| **Hash Matching**       | 内容审核            | 用 PhotoDNA/pHash 识别已知违规内容         |

## 覆盖范围对照：系统设计 vs 互联网业务知识

与[互联网业务知识](../../product-growth/web-business-zh/00-README.md)指南交叉参考。这有助于你同时学习**怎么做**（系统设计）和**为什么**（业务逻辑）。

### 已覆盖（已有对应的系统设计主题）

| 互联网业务               | 系统设计                                                                                      | 备注                                 |
| ------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------ |
| 01 - 认证                | [27-AUTH-SSO-SYSTEM](27-AUTH-SSO-SYSTEM.md)                                                   | OAuth 2.0, OIDC, SAML, JWT, MFA, SSO |
| 02 - 支付处理            | [15-PAYMENT-SYSTEM](15-PAYMENT-SYSTEM.md)                                                     | 完整覆盖                             |
| 03 - 电子商务            | [26-ECOMMERCE-INVENTORY](26-ECOMMERCE-INVENTORY.md)                                           | 库存、订单、结算                     |
| 06 - 邮件与通知          | [05-NOTIFICATION-SYSTEM](05-NOTIFICATION-SYSTEM.md)                                           | Push/pull、优先级、去重              |
| 08 - 搜索与筛选          | [07-SEARCH-AUTOCOMPLETE](07-SEARCH-AUTOCOMPLETE.md) + [31-SEARCH-ENGINE](31-SEARCH-ENGINE.md) | 自动补全 + 全文搜索                  |
| 09 - 文件上传与存储      | [21-OBJECT-STORAGE](21-OBJECT-STORAGE.md)                                                     | S3 架构、Erasure Coding              |
| 11 - 数据分析与追踪      | [32-ANALYTICS-PLATFORM](32-ANALYTICS-PLATFORM.md)                                             | 漏斗、群组、OLAP、HLL                |
| 14 - 第三方集成          | [36-API-GATEWAY](36-API-GATEWAY.md)                                                           | 网关、路由、服务网格                 |
| 17 - 限流与 API          | [02-RATE-LIMITER](02-RATE-LIMITER.md)                                                         | Token Bucket、滑动窗口               |
| 18 - 缓存策略            | [06-DISTRIBUTED-CACHE](06-DISTRIBUTED-CACHE.md)                                               | Redis、一致性哈希                    |
| 20 - 日志与监控          | [18-DISTRIBUTED-LOGGING](18-DISTRIBUTED-LOGGING.md)                                           | ELK、链路追踪、告警                  |
| 22 - 业务中的 LLM 与 RAG | [13-RAG-LLM-SERVING](13-RAG-LLM-SERVING.md)                                                   | Vector DB、检索、推理                |
| 23 - 即时通讯            | [03-CHAT-SYSTEM](03-CHAT-SYSTEM.md)                                                           | WebSocket、在线状态、消息送达        |
| 24 - 社交信息流与审核    | [04-NEWS-FEED](04-NEWS-FEED.md) + [34-CONTENT-MODERATION](34-CONTENT-MODERATION.md)           | 信息流 + ML 审核流水线               |
| 25 - 电商平台            | [33-MARKETPLACE](33-MARKETPLACE.md)                                                           | 双边市场、托管、信任/安全            |
| 26 - 广告技术            | [28-AD-SERVING-RTB](28-AD-SERVING-RTB.md)                                                     | RTB、竞价、定向投放、归因分析        |
| 27 - 预订与预约          | [29-BOOKING-RESERVATION](29-BOOKING-RESERVATION.md)                                           | 防止重复预订、超售                   |
| 28 - 金融科技与钱包      | [35-DIGITAL-WALLET](35-DIGITAL-WALLET.md)                                                     | 复式记账、P2P、KYC                   |
| 29 - 视频与直播          | [08-VIDEO-STREAMING](08-VIDEO-STREAMING.md)                                                   | CDN、转码、ABR                       |
| 33 - 外卖配送            | [30-FOOD-DELIVERY](30-FOOD-DELIVERY.md)                                                       | 调度、批次、ETA                      |

### 部分覆盖

| 互联网业务        | 系统设计                                                                        | 差距                                       |
| ----------------- | ------------------------------------------------------------------------------- | ------------------------------------------ |
| 21 - 配送与供应链 | [17-RIDE-SHARING](17-RIDE-SHARING.md) + [30-FOOD-DELIVERY](30-FOOD-DELIVERY.md) | 最后一公里已覆盖；仓储物流、车队管理缺失   |
| 31 - 工作流与审批 | [22-DISTRIBUTED-TASK-SCHEDULER](22-DISTRIBUTED-TASK-SCHEDULER.md)               | DAG 执行已覆盖；业务审批链、委托、SLA 缺失 |

### 新增覆盖（第八梯队：SaaS与平台系统）

| 互联网业务      | 系统设计                                              | 备注                             |
| --------------- | ----------------------------------------------------- | -------------------------------- |
| 04 - 订阅与计费 | [37-SUBSCRIPTION-BILLING](37-SUBSCRIPTION-BILLING.md) | 计划管理、催缴、按比例计费、计量 |
| 12 - 多租户     | [38-MULTI-TENANT-SAAS](38-MULTI-TENANT-SAAS.md)       | Schema 隔离、资源配额、路由      |
| 19 - 功能开关   | [39-FEATURE-FLAGS](39-FEATURE-FLAGS.md)               | Flag 评估、定向规则、灰度发布    |
| 07 - 内容管理   | [40-CMS](40-CMS.md)                                   | 内容建模、工作流、版本控制       |
| 30 - 客户支持   | [41-TICKETING-SYSTEM](41-TICKETING-SYSTEM.md)         | 队列路由、SLA 追踪、升级         |
| 32 - 会员与积分 | [42-LOYALTY-REWARDS](42-LOYALTY-REWARDS.md)           | 积分账本、等级计算、兑换         |
| 34 - 在线教育   | [43-ELEARNING-PLATFORM](43-ELEARNING-PLATFORM.md)     | 进度追踪、视频交付、证书         |

### 未覆盖（无需对应的系统设计主题）

| 互联网业务主题     | 原因                                                    |
| ------------------ | ------------------------------------------------------- |
| 05 - 用户管理      | 已包含在 [27-AUTH-SSO-SYSTEM](27-AUTH-SSO-SYSTEM.md) 中 |
| 10 - DevOps 流水线 | 属于 DevOps 面试，非系统设计                            |
| 13 - 数据隐私      | 跨领域关注点                                            |
| 15 - 国际化        | 非系统设计主题                                          |
| 16 - SEO           | 非系统设计主题                                          |

## 学习计划建议

| 周次   | 重点                 | 主题                                      |
| ------ | -------------------- | ----------------------------------------- |
| 第1周  | 框架 + 第一梯队      | 框架、短链接服务、限流器                  |
| 第2周  | 第一梯队（续）       | 聊天系统、信息流                          |
| 第3周  | 第二梯队             | 通知系统、缓存、自动补全、视频流媒体      |
| 第4周  | 第三梯队             | 消息队列、键值存储、爬虫、附近服务        |
| 第5周  | 第四梯队（新兴）     | RAG/LLM、ML 推荐系统、支付系统            |
| 第6周  | 第四梯队（续）       | 谷歌地图、网约车、分布式日志              |
| 第7周  | 第五梯队（深度剖析） | 唯一ID生成器、协同编辑器、对象存储        |
| 第8周  | 第五梯队（续）       | 任务调度器、AI Agent、事件溯源、CDN、电商 |
| 第9周  | 第六梯队（领域）     | 认证与SSO、广告投放/RTB、预订系统         |
| 第10周 | 第六梯队（续）       | 外卖配送、搜索引擎                        |
| 第11周 | 第七梯队（平台）     | 数据分析、电商平台、内容审核              |
| 第12周 | 第七梯队（续）       | 数字钱包、API 网关与服务网格              |
| 第13周 | 第八梯队（SaaS）     | 订阅与计费、多租户 SaaS、功能开关、CMS    |
| 第14周 | 第八梯队（续）       | 工单系统、会员与积分、在线学习平台        |

祝你面试顺利！
