# ShopBack 面试准备指南

## 面试形式

ShopBack 完整的工程面试流程共包含 **4 轮**（其中第二轮与第三轮通常连排为 **2 小时 15 分钟**的实时技术评估）：

| 轮次   | 时长     | 平台              | 重点                                             |
| ------ | -------- | ----------------- | ------------------------------------------------ |
| 第一轮 | 约 30 分钟 | 电话 / 视频       | HR 初筛 — 履历背景、求职动机与岗位匹配           |
| 第二轮 | 1 小时   | HackerRank（实时）| 技术评估 — 实时编程                              |
| _休息_ | 15 分钟  | -                 | _（当第二、三轮背靠背安排时）_                   |
| 第三轮 | 1 小时   | HackerRank（实时）| 领域知识 — 系统设计                              |
| 第四轮 | 1 小时   | Google Meet       | 文化与行为面试 — 工程经理 / Bar Raiser           |

## 准备材料

| #   | 文件                                                               | 描述                                             |
| --- | ------------------------------------------------------------------ | ------------------------------------------------ |
| 1   | [01-COMPANY-OVERVIEW.md](01-COMPANY-OVERVIEW.md)                   | ShopBack 商业模式、技术栈、工程文化              |
| 2   | [02-CODING-INTERVIEW.md](02-CODING-INTERVIEW.md)                   | 实时编程准备：模式、历年题目、策略               |
| 3   | [03-SYSTEM-DESIGN.md](03-SYSTEM-DESIGN.md)                         | 针对 ShopBack 定制的系统设计框架                 |
| 4   | [04-CASHBACK-TRACKING-SYSTEM.md](04-CASHBACK-TRACKING-SYSTEM.md)   | 设计：返现追踪与归因系统                         |
| 5   | [05-DEALS-PROMOTION-SYSTEM.md](05-DEALS-PROMOTION-SYSTEM.md)       | 设计：高流量优惠与促销平台                       |
| 6   | [06-MULTI-TENANT-ARCHITECTURE.md](06-MULTI-TENANT-ARCHITECTURE.md) | 设计：服务 13 个市场的多租户架构                 |
| 7   | [07-BEHAVIORAL.md](07-BEHAVIORAL.md)                               | 文化与行为面试准备（第四轮）                     |
| 8   | [08-FLIGHT-STATUS-SYSTEM.md](08-FLIGHT-STATUS-SYSTEM.md)           | 设计：GDS 航班状态查询系统（限流+缓存+降级）     |

## 学习计划

### 面试前一周

**第 1-3 天：编程基础**

- 复习 LeetCode 简单到中等难度的模式（数组、哈希表、字符串、贪心）
- 每天在 HackerRank 环境中练习 2-3 道题
- 注重代码整洁、解释清晰

**第 4-5 天：系统设计**

- 学习返现追踪系统（最可能出现的领域问题）
- 复习事件驱动架构模式
- 练习绘制架构图

**第 6-7 天：打磨**

- 模拟面试并计时（每轮 1 小时）
- 复习 ShopBack 公司概况以了解背景
- 准备行为面试故事（STAR 格式）

### 面试当天

- 提前 30 分钟测试 HackerRank 环境
- 准备好纸笔用于系统设计草图
- 牢记 ShopBack 的规模数据（5500 万用户、每日 50 万笔交易、13 个市场）
