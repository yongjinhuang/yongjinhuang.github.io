# 设计附近搜索服务 (Yelp / Nearby Search)

附近搜索服务为 Yelp、Google Maps、Uber 和 DoorDash 等应用中的"查找附近"功能提供支持。给定用户的位置和搜索半径，它会返回按距离、相关性或评分排序的商家或兴趣点 (POI)。

本指南深入介绍地理空间索引算法、系统架构、缓存、扩展以及常见面试追问。

---

## 1. 需求澄清

### 1.1 功能需求

| 需求          | 描述                                             |
| ------------- | ------------------------------------------------ |
| **附近搜索**  | 根据位置 (lat/lng) + 半径搜索商家                |
| **商家详情**  | 查看详细信息（名称、地址、营业时间、照片、评价） |
| **商家 CRUD** | 商家所有者可以添加、更新、删除商家列表           |
| **筛选**      | 按类别筛选（餐厅、加油站、酒店等）               |
| **排序**      | 按距离、评分、热门度或相关性排序                 |
| **自动补全**  | 用户输入时建议商家（此处不在范围内）             |

### 1.2 非功能需求

| 需求         | 目标                       |
| ------------ | -------------------------- |
| **延迟**     | 搜索 < 200ms (p99)         |
| **可用性**   | 99.99% 正常运行时间        |
| **一致性**   | 商家更新的最终一致性可接受 |
| **可扩展性** | 处理每天数十亿次查询       |
| **准确性**   | 在搜索半径内准确计算距离   |

### 1.3 规模估算

```
商家总数:              200,000,000 (200M)
日活跃用户 (DAU):      500,000,000 (500M)
每用户每日搜索次数:    5
总搜索 QPS:            500M * 5 / 86,400 ~ 29,000 QPS
峰值 QPS (3倍平均值):  ~87,000 QPS

商家数据大小:
  - 平均记录大小:      ~1 KB（名称、纬度、经度、类别、元数据）
  - 商家数据总量:      200M * 1 KB = 200 GB

地理空间索引大小:
  - 每条记录 (id + geohash): ~50 bytes
  - 索引总量:               200M * 50 B = 10 GB（可放入内存！）

读写比:                ~1000:1（读密集型）
每日商家更新:          ~100,000（新增 + 编辑）
```

### 1.4 关键观察

1. 系统**压倒性地以读为主** -- 针对搜索进行优化。
2. 地理空间索引（~10 GB）**可放入单机内存**。
3. 商家数据变化不频繁 -- 非常适合缓存。
4. 位置数据具有内在的**空间局部性**（用户搜索附近区域）。

---

## 2. API 设计

### 2.1 搜索附近商家

```
GET /v1/search/nearby
```

**查询参数：**

| 参数        | 类型   | 必填 | 描述                           |
| ----------- | ------ | ---- | ------------------------------ |
| `lat`       | float  | 是   | 搜索中心的纬度                 |
| `lng`       | float  | 是   | 搜索中心的经度                 |
| `radius`    | int    | 否   | 搜索半径（米，默认 5000）      |
| `category`  | string | 否   | 商家类别筛选                   |
| `sort_by`   | string | 否   | distance, rating, popularity   |
| `page`      | int    | 否   | 页码（默认 1）                 |
| `page_size` | int    | 否   | 每页结果数（默认 20，最大 50） |

**响应：**

```json
{
  "success": true,
  "data": {
    "businesses": [
      {
        "id": "biz_abc123",
        "name": "Joe's Pizza",
        "lat": 40.758,
        "lng": -73.9855,
        "distance_meters": 234,
        "category": "restaurant",
        "rating": 4.5,
        "review_count": 1203,
        "price_level": 2,
        "is_open": true,
        "thumbnail_url": "https://cdn.example.com/biz_abc123/thumb.jpg"
      }
    ],
    "total": 145
  },
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 145,
    "has_next": true
  }
}
```

### 2.2 获取商家详情

```
GET /v1/businesses/{business_id}
```

**响应：**

```json
{
  "success": true,
  "data": {
    "id": "biz_abc123",
    "name": "Joe's Pizza",
    "lat": 40.758,
    "lng": -73.9855,
    "address": "123 Broadway, New York, NY 10001",
    "phone": "+1-212-555-0123",
    "category": "restaurant",
    "subcategories": ["pizza", "italian"],
    "rating": 4.5,
    "review_count": 1203,
    "price_level": 2,
    "hours": {
      "monday": { "open": "10:00", "close": "23:00" },
      "tuesday": { "open": "10:00", "close": "23:00" }
    },
    "photos": ["url1", "url2"],
    "attributes": { "outdoor_seating": true, "delivery": true }
  }
}
```

### 2.3 商家 CRUD

```
POST   /v1/businesses              -- 创建新商家
PUT    /v1/businesses/{id}         -- 更新商家信息
DELETE /v1/businesses/{id}         -- 删除商家
GET    /v1/businesses/{id}/reviews -- 获取商家评价
POST   /v1/businesses/{id}/reviews -- 添加评价
```

---

## 3. 地理空间索引算法（深入分析）

核心挑战是：**给定一个点 (lat, lng) 和半径 r，找到距离 r 以内的所有商家。** 扫描所有 200M 商家的朴素方法是每次查询 O(n)，这太慢了。我们需要空间索引。

### 3.1 Geohash

#### Geohash 工作原理

Geohash 通过递归地二分坐标空间并交错比特位，将 2D 坐标（纬度、经度）编码为 1D 字符串。

**逐步编码 (37.7749, -122.4194)：**

```
初始经度范围: [-180.0, 180.0]   （偶数位：L0, L1, L2, ...）
初始纬度范围: [-90.0,  90.0]    （奇数位：l0, l1, l2, ...）

步骤  1 (经度 L0): -122.4194 >=    0.0   ? 否 -> bit 0，经度范围收缩为 [-180.0,     0.0]
步骤  2 (纬度 l0):   37.7749 >=    0.0   ? 是 -> bit 1，纬度范围收缩为 [   0.0,    90.0]
步骤  3 (经度 L1): -122.4194 >=  -90.0   ? 否 -> bit 0，经度范围收缩为 [-180.0,   -90.0]
步骤  4 (纬度 l1):   37.7749 >=   45.0   ? 否 -> bit 0，纬度范围收缩为 [   0.0,    45.0]
步骤  5 (经度 L2): -122.4194 >= -135.0   ? 是 -> bit 1，经度范围收缩为 [-135.0,   -90.0]
步骤  6 (纬度 l2):   37.7749 >=   22.5   ? 是 -> bit 1，纬度范围收缩为 [  22.5,    45.0]
步骤  7 (经度 L3): -122.4194 >= -112.5   ? 否 -> bit 0，经度范围收缩为 [-135.0,  -112.5]
步骤  8 (纬度 l3):   37.7749 >=   33.75  ? 是 -> bit 1，纬度范围收缩为 [  33.75,   45.0]
步骤  9 (经度 L4): -122.4194 >= -123.75  ? 是 -> bit 1，经度范围收缩为 [-123.75, -112.5]
步骤 10 (纬度 l4):   37.7749 >=   39.375 ? 否 -> bit 0，纬度范围收缩为 [  33.75,  39.375]
...（继续交替二分）

交错后的比特流: 0 1 0 0 1  1 0 1 1 0  0 1 0 0 0 ...
                ^L^l^L^l^L ^l^L^l^L^l ^L^l^L^l^L
                (L = 经度位, l = 纬度位)

每 5 位一组映射到 Geohash Base32（字符表 0-9, b-z，排除易混淆的 a, i, l, o）：
01001₂ =  9 -> '9'
10110₂ = 22 -> 'q'
01000₂ =  8 -> '8'
...

结果: "9q8yyk..." (旧金山)
```

#### Geohash 网格层级

每增加一个字符，网格单元就会缩小：

```
精度 1: "9"
+-----------------------------------------------+
|                                               |
|                                               |
|          覆盖 ~5,000 km x 5,000 km            |
|                                               |
|                                               |
+-----------------------------------------------+

精度 2: "9q"
+-------------------+
|                   |
|  ~1,250 x 625 km |
|                   |
+-------------------+

精度 4: "9q8y"              精度 6: "9q8yyk"
+--------+                       +--+
| ~40 km |                       |1 | ~1.2 km x 0.6 km
| x 20km |                       +--+
+--------+

精度 8: "9q8yykbv"
+--+
|  | ~38 m x 19 m
+--+
```

#### 精度级别表

| 精度 | 单元宽度  | 单元高度  | 用途                   |
| ---- | --------- | --------- | ---------------------- |
| 1    | ~5,000 km | ~5,000 km | 大陆级别               |
| 2    | ~1,250 km | ~625 km   | 大型国家区域           |
| 3    | ~156 km   | ~156 km   | 州/省                  |
| 4    | ~39 km    | ~19.5 km  | 城市级别               |
| 5    | ~4.9 km   | ~4.9 km   | 区/街道                |
| 6    | ~1.2 km   | ~0.6 km   | 街道级别（~1 km 半径） |
| 7    | ~153 m    | ~153 m    | 建筑群                 |
| 8    | ~38 m     | ~19 m     | 单个建筑               |

#### 半径到 Geohash 精度的映射

```
搜索半径    -> Geohash 精度
  500 m     -> 6 (单元 ~1.2 km)
  1 km      -> 5 (单元 ~4.9 km)
  5 km      -> 5 (单元 ~4.9 km)
  20 km     -> 4 (单元 ~39 km)
```

#### 边界问题

一个关键问题：两个距离很近的点如果跨越了单元边界，可能会有完全不同的 geohash。

```
    Geohash "9q8y"        Geohash "9q8z"
  +-----------------++-----------------+
  |                 ||                 |
  |            A *  || * B             |
  |                 ||                 |
  +-----------------++-----------------+

  A 和 B 相距 50 米，但在不同的 geohash 单元中。
  只搜索 "9q8y" 会遗漏 B！
```

**解决方案：搜索中心单元和所有 8 个相邻单元。**

```
  +--------+--------+--------+
  | 西北   | 北     | 东北   |
  | 9q8x   | 9q8z   | 9q90   |
  +--------+--------+--------+
  | 西     | 中心   | 东     |
  | 9q8v   | 9q8y   | 9q91   |
  +--------+--------+--------+
  | 西南   | 南     | 东南   |
  | 9q8t   | 9q8w   | 9q92   |
  +--------+--------+--------+

  查询: SELECT * FROM businesses
        WHERE geohash IN ('9q8y', '9q8z', '9q8x', '9q90',
                          '9q8v', '9q91', '9q8t', '9q8w', '9q92')
        -- 然后按精确距离后过滤
```

#### Geohash 前缀匹配进行范围查询

所有以相同前缀开头的 geohash 都在同一区域内。这个特性使得使用 B-tree 索引进行高效范围查询成为可能：

```sql
-- 所有以 "9q8y" 开头的单元中的商家
SELECT * FROM businesses
WHERE geohash LIKE '9q8y%'

-- 等价的范围扫描（更高效）：
SELECT * FROM businesses
WHERE geohash >= '9q8y' AND geohash < '9q8z'
```

这就是为什么 geohash 在标准数据库中表现出色 -- 它将 2D 空间查询转换为 B-tree 索引上的 1D 范围扫描。

#### Geohash 实现（伪代码）

```python
BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz'

def encode_geohash(lat, lng, precision=6):
    lat_range = (-90.0, 90.0)
    lng_range = (-180.0, 180.0)
    is_longitude = True
    bits = 0
    count = 0
    geohash = []

    while len(geohash) < precision:
        if is_longitude:
            mid = (lng_range[0] + lng_range[1]) / 2
            if lng >= mid:
                bits = bits * 2 + 1
                lng_range = (mid, lng_range[1])
            else:
                bits = bits * 2
                lng_range = (lng_range[0], mid)
        else:
            mid = (lat_range[0] + lat_range[1]) / 2
            if lat >= mid:
                bits = bits * 2 + 1
                lat_range = (mid, lat_range[1])
            else:
                bits = bits * 2
                lat_range = (lat_range[0], mid)

        is_longitude = not is_longitude
        count += 1

        if count == 5:
            geohash.append(BASE32[bits])
            bits = 0
            count = 0

    return ''.join(geohash)

# 示例:
# encode_geohash(37.7749, -122.4194, 6) -> "9q8yyk"
```

---

### 3.2 Quadtree

#### Quadtree 工作原理

Quadtree 递归地将 2D 空间划分为四个象限。每个节点要么：

- 包含点（叶节点），要么
- 恰好有四个子节点（内部节点）

当节点超过容量阈值（如 100 个商家）时进行分裂。

```
  世界 (根节点)
  +-------------------------------------------+
  |                     |                      |
  |        西北         |         东北          |
  |    (稀疏, 叶节点)   |   (密集, 已分裂)      |
  |                     |   +--------+------+  |
  |                     |   | 西北(10)|东北(8)|  |
  |                     |   +--------+------+  |
  |                     |   | 西南(95)|东南(12)|  |
  |---------------------+---+--------+------+  |
  |                     |                      |
  |        西南         |         东南          |
  |    (稀疏, 叶节点)   |    (稀疏, 叶节点)     |
  |                     |                      |
  +-------------------------------------------+

  密集的城市区域 -> 更深的树（更多分裂）
  稀疏的农村区域 -> 更浅的树（更少分裂）
```

#### Quadtree 节点结构

```
                      [根: 世界]
                     /    |    |    \
                   /      |    |      \
                 /        |    |        \
    [西北: 叶]  [东北: 内部节点]  [西南: 叶]  [东南: 叶]
     15 商家     继续分裂          3 商家      22 商家
                /    |    |    \
              西北  东北  西南   东南
             10商家 8商家 95商家 12商家
                         |
                      (如果 >100 则分裂)
```

#### 构建 Quadtree（伪代码）

```python
class Point:
    def __init__(self, lat, lng, business_id):
        self.lat = lat
        self.lng = lng
        self.business_id = business_id

class BoundingBox:
    def __init__(self, min_lat, max_lat, min_lng, max_lng):
        self.min_lat = min_lat
        self.max_lat = max_lat
        self.min_lng = min_lng
        self.max_lng = max_lng

    def contains(self, point):
        return (self.min_lat <= point.lat <= self.max_lat and
                self.min_lng <= point.lng <= self.max_lng)

    def intersects_circle(self, center_lat, center_lng, radius):
        # 检查边界框是否与搜索圆相交
        closest_lat = clamp(center_lat, self.min_lat, self.max_lat)
        closest_lng = clamp(center_lng, self.min_lng, self.max_lng)
        return haversine(center_lat, center_lng, closest_lat, closest_lng) <= radius

class QuadTreeNode:
    MAX_CAPACITY = 100

    def __init__(self, boundary):
        self.boundary = boundary
        self.points = []        # 商家位置
        self.children = None    # [西北, 东北, 西南, 东南] 或 None
        self.is_leaf = True

    def insert(self, point):
        if not self.boundary.contains(point):
            return False

        if self.is_leaf:
            self.points.append(point)
            if len(self.points) > self.MAX_CAPACITY:
                self._subdivide()
            return True

        # 内部节点：委托给子节点
        for child in self.children:
            if child.insert(point):
                return True
        return False

    def _subdivide(self):
        mid_lat = (self.boundary.min_lat + self.boundary.max_lat) / 2
        mid_lng = (self.boundary.min_lng + self.boundary.max_lng) / 2
        b = self.boundary

        self.children = [
            QuadTreeNode(BoundingBox(mid_lat, b.max_lat, b.min_lng, mid_lng)),  # 西北
            QuadTreeNode(BoundingBox(mid_lat, b.max_lat, mid_lng, b.max_lng)),  # 东北
            QuadTreeNode(BoundingBox(b.min_lat, mid_lat, b.min_lng, mid_lng)),  # 西南
            QuadTreeNode(BoundingBox(b.min_lat, mid_lat, mid_lng, b.max_lng)),  # 东南
        ]
        self.is_leaf = False

        # 将点重新分配给子节点
        for point in self.points:
            for child in self.children:
                if child.insert(point):
                    break
        self.points = []

    def query_range(self, center_lat, center_lng, radius):
        """查找中心点半径范围内的所有点。"""
        results = []

        if not self.boundary.intersects_circle(center_lat, center_lng, radius):
            return results

        if self.is_leaf:
            for point in self.points:
                dist = haversine(center_lat, center_lng, point.lat, point.lng)
                if dist <= radius:
                    results.append((point, dist))
            return results

        for child in self.children:
            results.extend(child.query_range(center_lat, center_lng, radius))

        return results
```

#### Quadtree 内存估算

```
200M 商家，每个叶节点最多 100 个：

叶节点:    ~200M / 100 = 2M 叶节点
内部节点:  ~2M / 3 = ~670K（每个内部节点有 4 个子节点）
总节点数:  ~2.67M

每个叶节点:
  - 边界: 4 个浮点数 * 8 字节 = 32 字节
  - 点数组: 100 * (8+8+8) 字节 = 2,400 字节（纬度、经度、id）
  - 开销: ~50 字节
  总计: ~2,500 字节

每个内部节点:
  - 边界: 32 字节
  - 4 个子指针: 32 字节
  - 开销: ~50 字节
  总计: ~114 字节

总内存:
  叶节点:   2M * 2,500 B = 5.0 GB
  内部节点: 670K * 114 B = 76.4 MB
  总计:     ~5.1 GB

这可以轻松放入单台服务器的 RAM 中（通常 64-128 GB）。
```

#### 动态与静态 Quadtree

| 方面       | 静态 Quadtree         | 动态 Quadtree      |
| ---------- | --------------------- | ------------------ |
| 构建时间   | 批量（离线）          | 增量（在线）       |
| 更新       | 需要完整重建          | O(log n) 插入/删除 |
| 平衡性     | 构建时最优            | 可能变得不平衡     |
| 用途       | 不常变化的数据        | 频繁变化的数据     |
| 我们的选择 | **首选**（200M 商家， | 用于移动对象       |
|            | 不频繁更新）          | 如 Uber 司机       |

---

### 3.3 S2 Geometry（Google 的方案）

#### Hilbert 曲线映射

S2 Geometry 由 Google 开发，将地球表面投影到一个立方体上，然后使用 **Hilbert 空间填充曲线**将 2D 区域映射到 1D 区间。

```
  Hilbert 曲线 (级别 3):

  +--+  +--+  +--+--+
  |  |  |  |  |     |
  +  +--+  +  +  +--+
  |        |  |  |
  +--+  +--+  +--+  +
     |  |        |  |
  +--+  +--+--+--+  +
  |                  |
  +--+--+--+--+--+--+

  关键洞察：曲线上接近的点在 2D 空间中也接近。
  （不像 Z-order / Morton 编码有不连续性）
```

#### S2 Cell 和级别

S2 将地球划分为层级结构的 cell：

```
级别 0:  6 个面 cell（立方体投影）
级别 1:  24 个 cell
级别 2:  96 个 cell
...
级别 12: 每个 cell ~1.3 km^2（适合城市级搜索）
级别 14: 每个 cell ~80,000 m^2
级别 16: 每个 cell ~5,000 m^2
...
级别 30: 每个 cell ~1 cm^2（最大分辨率）

Cell ID 是 64 位整数 -> 高效存储和比较
```

#### 为什么 S2 强大

1. **可变大小覆盖**：S2 可以用不同级别的 cell 集合覆盖任意形状，最小化过度获取。

```
  搜索半径：以用户为中心的圆

  Geohash 方式:            S2 方式:
  (固定大小网格)           (可变大小 cell)

  +---+---+---+              +---+---+
  |   | X |   |              | L | L |
  +---+---+---+              +---+---+---+
  | X |*U*| X |              | L |*S*|*S*| S |
  +---+---+---+              +---+*S*|*S*|---+
  |   | X |   |              | L | L |
  +---+---+---+              +---+---+

  Geohash: 9 个固定 cell     S2: 混合大小，更紧密贴合
  过度获取更多               过度获取更少
```

2. **在极点或反子午线处没有边界不连续性**。
3. **包含和相交**在 cell ID 上是 O(1) 操作。
4. **被 Google Maps 使用**，Google S2 库是开源的。

---

### 3.4 R-tree

#### 包围矩形方法

R-tree 使用**最小包围矩形 (MBR)** 组织空间数据。内部节点存储包围其子节点的 MBR。叶节点包含实际数据条目。

```
  R-tree 结构:

                     [根 MBR]
                    /          \
           [MBR A]              [MBR B]
          /   |   \            /   |   \
       [r1] [r2] [r3]      [r4] [r5] [r6]

  MBR A:                     MBR B:
  +------------------+       +------------------+
  |  +---+           |       |       +------+   |
  |  | r1|  +----+   |       |       |  r5  |   |
  |  +---+  | r2 |   |       |  +--+ +------+   |
  |         +----+   |       |  |r4|    +----+   |
  |    +------+      |       |  +--+    | r6 |   |
  |    |  r3  |      |       |          +----+   |
  |    +------+      |       |                   |
  +------------------+       +------------------+
```

#### 何时使用 R-tree

| 场景                   | 最佳索引            |
| ---------------------- | ------------------- |
| 矩形区域查询           | **R-tree**          |
| 点在多边形内查询       | R-tree 或 S2        |
| 半径搜索（我们的用例） | Geohash 或 S2       |
| 空间连接（重叠区域）   | **R-tree**          |
| 使用 PostGIS 的数据库  | R-tree (GiST)       |
| 内存分布式系统         | Geohash 或 Quadtree |

R-tree 在 PostGIS（PostgreSQL + GIS 扩展）中表现优异，是大多数关系数据库中的默认空间索引。对于自定义内存系统，geohash 或 quadtree 实现更简单、更易分片。

---

### 3.5 对比表

| 特性           | Geohash         | Quadtree      | S2 Geometry       | R-tree           |
| -------------- | --------------- | ------------- | ----------------- | ---------------- |
| **类型**       | 空间填充        | 树（内存）    | 空间填充          | 平衡树           |
|                | 曲线 + 哈希     |               | 曲线 (Hilbert)    |                  |
| **维度**       | 2D -> 1D 字符串 | 2D 细分       | 球面 -> 1D 整数   | nD 包围矩形      |
| **存储**       | 字符串列        | 内存树        | 64 位整数         | 磁盘树           |
| **数据库友好** | 非常（B-tree）  | 否（自定义）  | 是（整数范围）    | 是 (GiST/R\*)    |
| **精度**       | 每级固定        | 自适应        | 自适应            | 自适应           |
| **边界问题**   | 有（需要 8      | 无（树自然    | 无（Hilbert 曲线  | 无（MBR 重叠）   |
|                | 个邻居）        | 处理）        | 连续性）          |                  |
| **更新成本**   | O(1) 重新哈希   | O(log n) 或   | O(1) 重新计算     | O(log n) 再平衡  |
|                |                 | 完整重建      |                   |                  |
| **分片**       | 容易（前缀）    | 困难          | 容易（cell 范围） | 困难             |
| **复杂度**     | 简单            | 中等          | 复杂              | 中等             |
| **使用者**     | Redis, Elastic  | 自定义 (Uber) | Google Maps       | PostGIS, MongoDB |
| **最适合**     | 简单附近        | 密集/稀疏     | 全球规模          | 多边形/区域      |
|                | 搜索            | 自适应需求    | 可变覆盖          | 查询             |

**本系统推荐：Geohash** -- 最简单，兼容标准数据库，易于分片，对基于半径的搜索足够用。如需 Google 级别的全球覆盖需求可使用 S2。

---

## 4. 高层架构

```html preview title="高层架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>高层架构</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 816" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-0-0-title 12-proximity-service-0-0-desc">
        <title id="12-proximity-service-0-0-title">高层架构</title>
        <desc id="12-proximity-service-0-0-desc">4. 高层架构：Architecture图，展示 Clients (Mobile / Web), CDN / API Gateway + Auth, Location-Based Service (LBS) (Read-only, high QPS, stateless), Business Service (CRUD operations, low QPS, writes) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 470,112 V 132 H 474 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 437,240 V 252 Q 437,260 429,260 H 344 Q 336,260 336,268 V 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 503,240 V 268 Q 503,276 511,276 H 590 Q 598,276 598,284 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 289,404 V 416 Q 289,424 281,424 H 246 Q 238,424 238,432 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 340,404 V 432 Q 340,440 348,440 H 452 Q 460,440 460,448 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 602,396 V 448 Q 602,456 610,456 H 684 Q 692,456 692,464 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 696,584 V 596 Q 696,604 688,604 H 457 Q 449,604 449,612 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 391,404 V 464 Q 391,472 399,472 H 454 a 6,6 0 0,1 12,0 H 686 a 6,6 0 0,1 12,0 H 820 Q 828,472 828,480 V 612 Q 828,620 820,620 H 503 Q 495,620 495,628 V 664" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 437,240 V 252 Q 437,260 429,260 H 344 Q 336,260 336,268 V 320"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Clients (Mobile / Web)">
          <rect class="dd-mask" x="372" y="48" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="48" width="196" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="396" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="470" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clients (Mobile / Web)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN / API Gateway + Auth">
          <rect class="dd-mask" x="364" y="176" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="364" y="176" width="212" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="372" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="470" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / API Gateway + Auth</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Location-Based Service (LBS), Business Service">
          <rect class="dd-mask" x="228" y="320" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="228" y="320" width="216" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="236" y="326" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="252" y="335" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="336" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location-Based Service</text>
          <text class="dd-txt-ink" x="336" y="373" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(LBS)</text>
          <text class="dd-txt-muted" x="336" y="391" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Read-only, high QPS, stateless)</text>
          <text class="dd-wm-accent" x="436" y="398" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="484" y="328" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="328" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="598" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Service</text>
          <text class="dd-txt-muted" x="598" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(CRUD operations, low QPS, writes)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Geospatial Index, Business Cache, Business Database (Primary)">
          <rect class="dd-mask" x="132" y="516" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="132" y="516" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="140" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="158" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="238" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geospatial Index</text>
          <text class="dd-txt-muted" x="238" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Geohash in Redis or in-memory)</text>
          <rect class="dd-mask" x="384" y="516" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="516" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="460" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Cache</text>
          <text class="dd-txt-muted" x="460" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis)</text>
          <rect class="dd-mask" x="576" y="516" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="576" y="516" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="584" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="602" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="692" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Database (Primary)</text>
          <text class="dd-txt-muted" x="692" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(MySQL / PostgreSQL)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Read Replicas">
          <rect class="dd-mask" x="396" y="664" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="664" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="670" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="679" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="472" y="701" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Replicas</text>
          <text class="dd-txt-muted" x="472" y="719" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(for LBS queries)</text>
        </g>
        <line class="dd-rule" x1="40" y1="764" x2="920" y2="764" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="780" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="792" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="800" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="792" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="800" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="280" y="792" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="800" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="400" y="792" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="800" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="515" y="792" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="800" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### 架构原则

```
+----------------------------------------------------------------------+
|                         关键设计决策                                   |
+----------------------------------------------------------------------+
|                                                                      |
|  1. 分离读写路径                                                      |
|     - LBS 处理搜索（高 QPS，只读）                                    |
|     - 商家服务处理 CRUD（低 QPS，写操作）                              |
|     - 独立扩展                                                       |
|                                                                      |
|  2. LBS 无状态                                                       |
|     - 易于水平扩展                                                    |
|     - 负载均衡器均匀分配                                              |
|     - 地理空间索引加载到每个 LBS 服务器内存中                          |
|       或通过 Redis 集群共享                                           |
|                                                                      |
|  3. 地理空间索引在内存中                                              |
|     - 10 GB 索引适合放入 RAM                                         |
|     - 亚毫秒级查找                                                    |
|     - 跨 LBS 节点复制                                                |
|                                                                      |
|  4. 商家数据最终一致性                                                |
|     - 新商家需要几分钟才能出现在搜索结果中                             |
|     - 对此用例可接受                                                  |
|                                                                      |
+----------------------------------------------------------------------+
```

---

## 5. 数据模型

### 5.1 商家表（主数据库）

```sql
CREATE TABLE businesses (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    lat             DECIMAL(10, 7) NOT NULL,
    lng             DECIMAL(10, 7) NOT NULL,
    geohash         VARCHAR(12) NOT NULL,        -- 预计算的 geohash
    address         VARCHAR(500),
    city            VARCHAR(100),
    state           VARCHAR(50),
    country         VARCHAR(50),
    zip_code        VARCHAR(20),
    phone           VARCHAR(20),
    category_id     INT NOT NULL,
    owner_id        BIGINT NOT NULL,
    rating          DECIMAL(2, 1) DEFAULT 0.0,
    review_count    INT DEFAULT 0,
    price_level     TINYINT,                     -- 1-4 ($-$$$$)
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW(),

    INDEX idx_geohash (geohash),
    INDEX idx_category (category_id),
    INDEX idx_geohash_category (geohash, category_id)
);
```

### 5.2 地理空间索引结构

**选项 A：MySQL/PostgreSQL 中的 Geohash（简单）**

带有 B-tree 索引的 `geohash` 列支持前缀范围扫描：

```sql
-- 在 geohash 单元及其邻居中查找商家
SELECT id, name, lat, lng, rating
FROM businesses
WHERE geohash LIKE '9q8yy%'
   OR geohash LIKE '9q8yz%'
   OR geohash LIKE '9q8yx%'
   -- ... (8 个邻居)
AND is_active = TRUE
AND category_id = 42;
```

**选项 B：Redis 地理空间索引（高性能）**

```
GEOADD businesses:restaurant -122.4194 37.7749 "biz_abc123"
GEOADD businesses:restaurant -122.4089 37.7837 "biz_def456"

GEORADIUS businesses:restaurant -122.4194 37.7749 5 km
  COUNT 20 ASC
```

**选项 C：内存 Geohash HashMap（自定义）**

```
HashMap<String, List<BusinessId>>:
  "9q8yyk" -> [biz_001, biz_002, biz_045, ...]
  "9q8yym" -> [biz_003, biz_017, ...]
  "9q8yys" -> [biz_008, biz_023, biz_099, ...]
```

### 5.3 辅助表

```sql
CREATE TABLE categories (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    name            VARCHAR(100) NOT NULL,
    parent_id       INT,
    icon_url        VARCHAR(500),

    INDEX idx_parent (parent_id)
);

CREATE TABLE reviews (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    business_id     BIGINT NOT NULL,
    user_id         BIGINT NOT NULL,
    rating          TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    content         TEXT,
    created_at      TIMESTAMP DEFAULT NOW(),

    INDEX idx_business (business_id),
    INDEX idx_user (user_id),
    FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE business_photos (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    business_id     BIGINT NOT NULL,
    url             VARCHAR(500) NOT NULL,
    caption         VARCHAR(255),
    uploaded_at     TIMESTAMP DEFAULT NOW(),

    INDEX idx_business (business_id)
);
```

### 5.4 为什么同时需要 SQL 和地理空间索引？

```
+-------------------------------------------+-------------------------------------------+
|        SQL 数据库 (MySQL/Postgres)         |      地理空间索引 (Redis/内存)              |
+-------------------------------------------+-------------------------------------------+
| 商家数据的真实来源                         | 为空间查询优化                              |
| 复杂查询（连接、聚合）                     | 亚毫秒级附近查找                            |
| 写操作的 ACID 事务                         | 最终一致的副本                              |
| 丰富的商家详情                             | 最少数据（id、纬度、经度、geohash）          |
| 评价、照片、营业时间                       | 完全放入内存                                |
| 低 QPS（写操作）                           | 高 QPS（读操作）                            |
+-------------------------------------------+-------------------------------------------+

流程: SQL 数据库 --(异步同步)--> 地理空间索引
      (写路径)                    (读路径)
```

---

## 6. 详细设计

### 6.1 读路径（搜索流程）

```html preview title="1 读路径（搜索流程）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 读路径（搜索流程）</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>1 读路径（搜索流程）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 688" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-1-1-title 12-proximity-service-1-1-desc">
        <title id="12-proximity-service-1-1-title">1 读路径（搜索流程）</title>
        <desc id="12-proximity-service-1-1-desc">6.1 读路径（搜索流程）：Sequence图，展示 Client, LBS, Geo Index, Cache 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="92" x2="110" y2="612" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="92" x2="290" y2="612" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="470" y1="92" x2="470" y2="612" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="650" y1="92" x2="650" y2="612" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="830" y1="92" x2="830" y2="612" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="70" y="116" width="800" height="464" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="70" y="116" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="92" y="127" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to LBS">
          <line class="dd-line-link" x1="110" y1="168" x2="290" y2="168" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow-link)"/>
          <rect class="dd-mask" x="142" y="149" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="158" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /SEARCH/NEARBY…</text>
          <line class="dd-line-muted" x1="290" y1="216" x2="470" y2="216" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="197" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="206" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUERY 9 GEOHASH CEL…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Geo Index to LBS">
          <line class="dd-line-muted" x1="470" y1="264" x2="290" y2="264" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="245" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BUSINESS IDS IN CEL…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: LBS to Cache">
          <line class="dd-line-muted" x1="290" y1="312" x2="650" y2="312" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="293" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="302" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET BUSINESS DETAILS</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Cache to LBS">
          <line class="dd-line-muted" x1="650" y1="360" x2="290" y2="360" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="350" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN CACHED BUSIN…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: LBS to DB">
          <line class="dd-line-muted" x1="290" y1="408" x2="830" y2="408" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="389" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="398" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUERY DB FOR MISSIN…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: DB to LBS">
          <line class="dd-line-muted" x1="830" y1="456" x2="290" y2="456" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="437" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="446" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN BUSINESS DET…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: LBS to Cache">
          <line class="dd-line-muted" x1="290" y1="504" x2="650" y2="504" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow)"/>
          <rect class="dd-mask" x="334" y="485" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="494" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POPULATE CACHE</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: LBS to Client">
          <line class="dd-line-accent" x1="290" y1="552" x2="110" y2="552" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="158" y="533" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="542" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">JSON RESPONSE</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="220" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="244" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LBS</text>
        <rect class="dd-mask" x="400" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="400" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="408" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="426" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="470" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geo Index</text>
        <rect class="dd-mask" x="580" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="580" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="588" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="606" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="650" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache</text>
        <rect class="dd-mask" x="760" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="760" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="768" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="782" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="830" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DB</text>
        <line class="dd-rule" x1="40" y1="636" x2="920" y2="636" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="652" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="668" x2="68" y2="668" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-proximity-service-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="671" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="668" x2="212" y2="668" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="671" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="668" x2="352" y2="668" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="671" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

#### 逐步分解

**步骤 1：将半径转换为 Geohash 精度**

```python
def radius_to_precision(radius_meters):
    """将搜索半径映射到最优 geohash 精度。"""
    if radius_meters <= 50:
        return 8    # ~38m 单元
    elif radius_meters <= 400:
        return 7    # ~153m 单元
    elif radius_meters <= 2000:
        return 6    # ~1.2km 单元
    elif radius_meters <= 10000:
        return 5    # ~4.9km 单元
    elif radius_meters <= 50000:
        return 4    # ~39km 单元
    else:
        return 3    # ~156km 单元
```

**步骤 2：计算中心 + 邻居 Geohash**

```python
def get_search_geohashes(lat, lng, radius_meters):
    precision = radius_to_precision(radius_meters)
    center_hash = encode_geohash(lat, lng, precision)
    neighbors = get_8_neighbors(center_hash)  # 库函数
    return [center_hash] + neighbors  # 共 9 个 geohash 单元
```

**步骤 3：查询和后过滤**

```python
def search_nearby(lat, lng, radius_meters, category=None):
    geohashes = get_search_geohashes(lat, lng, radius_meters)

    # 从地理空间索引获取候选商家
    candidates = []
    for gh in geohashes:
        business_ids = geo_index.get_businesses_by_geohash(gh)
        candidates.extend(business_ids)

    # 按精确距离后过滤（haversine 公式）
    results = []
    for biz_id in candidates:
        biz = cache.get(biz_id) or db.get(biz_id)
        distance = haversine(lat, lng, biz.lat, biz.lng)
        if distance <= radius_meters:
            if category is None or biz.category == category:
                results.append((biz, distance))

    return results
```

**步骤 4：Haversine 距离公式**

```python
import math

def haversine(lat1, lng1, lat2, lng2):
    """计算地球上两点之间的距离（米）。"""
    R = 6_371_000  # 地球半径（米）

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (math.sin(delta_phi / 2) ** 2 +
         math.cos(phi1) * math.cos(phi2) *
         math.sin(delta_lambda / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c  # 距离（米）
```

**步骤 5：结果排名**

```python
def rank_results(results, sort_by='relevance'):
    if sort_by == 'distance':
        return sorted(results, key=lambda x: x[1])  # (商家, 距离)

    if sort_by == 'rating':
        return sorted(results, key=lambda x: -x[0].rating)

    # 默认：相关性分数（加权组合）
    def relevance_score(biz, distance):
        distance_score = 1.0 / (1.0 + distance / 1000)   # 随距离衰减
        rating_score = biz.rating / 5.0                    # 归一化 0-1
        popularity_score = min(biz.review_count / 1000, 1) # 上限 1000 条评价
        recency_score = recency_factor(biz.updated_at)     # 新鲜度

        return (0.35 * distance_score +
                0.30 * rating_score +
                0.20 * popularity_score +
                0.15 * recency_score)

    return sorted(results, key=lambda x: -relevance_score(x[0], x[1]))
```

### 6.2 写路径（商家 CRUD）

```html preview title="2 写路径（商家 CRUD）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 写路径（商家 CRUD）</title>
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
      --motion-total: 4480ms;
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
      max-width: 1076px;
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
    svg { display: block; width: 100%; min-width: 1076px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>2 写路径（商家 CRUD）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1076 628" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-2-2-title 12-proximity-service-2-2-desc">
        <title id="12-proximity-service-2-2-title">2 写路径（商家 CRUD）</title>
        <desc id="12-proximity-service-2-2-desc">6.2 写路径（商家 CRUD）：Sequence图，展示 Owner, API Gateway, Business Service, Database 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="552" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="108" x2="290" y2="552" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="472" y1="108" x2="472" y2="552" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="552" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="834" y1="108" x2="834" y2="552" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Owner to API Gateway">
          <line class="dd-line-link" x1="110" y1="152" x2="290" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow-link)"/>
          <rect class="dd-mask" x="138" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /BUSINESSES {N…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: API Gateway to Business Service">
          <line class="dd-line-muted" x1="290" y1="200" x2="472" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="333" y="181" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="381" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTH + VALIDATE</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Business Service to Business Service">
          <path class="dd-line-muted" d="M 472 248 H 508 V 272 H 474" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="516" y="254" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="578" y="263" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMPUTE GEOHASH FRO…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Business Service to Database">
          <line class="dd-line-muted" x1="472" y1="304" x2="654" y2="304" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="515" y="285" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSERT BUSINESS</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Database to Business Service">
          <line class="dd-line-muted" x1="654" y1="352" x2="472" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="537" y="333" width="52" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUCCESS</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Business Service to Async Worker">
          <line class="dd-line-muted" x1="472" y1="400" x2="834" y2="400" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="501" y="381" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="390" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENT TO MS…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: API Gateway to Owner">
          <line class="dd-line-accent" x1="290" y1="448" x2="110" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="164" y="429" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="438" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">201 CREATED</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Async Worker to Async Worker">
          <path class="dd-line-muted" d="M 834 496 H 870 V 520 H 836" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow)"/>
          <rect class="dd-mask" x="878" y="502" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="940" y="511" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE GEOSPATIAL I…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Owner</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="244" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        <rect class="dd-mask" x="400" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="426" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="472" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Service</text>
        <rect class="dd-mask" x="584" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="584" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="592" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="606" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database</text>
        <rect class="dd-mask" x="764" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="764" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="772" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="790" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="834" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Async Worker</text>
        <text class="dd-txt-muted" x="834" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka</text>
        <line class="dd-rule" x1="40" y1="576" x2="1036" y2="576" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="592" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="608" x2="68" y2="608" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-proximity-service-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="611" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="608" x2="212" y2="608" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-proximity-service-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="611" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="608" x2="352" y2="608" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="611" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

#### 索引重建策略

```
+------------------------------------------------------------------+
|                  索引更新策略                                      |
+------------------------------------------------------------------+
|                                                                  |
|  选项 1：实时（事件驱动）                                         |
|  - 商家写入 -> Kafka 事件 -> 索引更新器                           |
|  - 延迟：秒级                                                    |
|  - 复杂度：中等                                                   |
|  - 适用于：需要接近实时的新鲜度时                                 |
|                                                                  |
|  选项 2：定期批量重建                                             |
|  - Cron 作业每 N 分钟从数据库重建索引                             |
|  - 延迟：分钟级                                                   |
|  - 复杂度：低                                                    |
|  - 适用于：数据不常变化时（我们的情况！）                         |
|                                                                  |
|  选项 3：混合方式                                                 |
|  - 定期完整重建 + 实时增量更新                                    |
|  - 两全其美                                                      |
|  - 复杂度：高                                                    |
|  - 适用于：大规模混合更新模式                                     |
|                                                                  |
|  推荐：选项 1（通过 Kafka 的实时事件）                             |
|  - 简单消费者更新 geohash 索引                                    |
|  - 传播延迟 < 5 秒                                               |
|  - 完整重建作为后备（每日）                                       |
|                                                                  |
+------------------------------------------------------------------+
```

### 6.3 排名

#### 多因素排名系统

```html preview title="多因素排名系统"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>多因素排名系统</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>多因素排名系统</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 928" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-3-3-title 12-proximity-service-3-3-desc">
        <title id="12-proximity-service-3-3-title">多因素排名系统</title>
        <desc id="12-proximity-service-3-3-desc">多因素排名系统：Architecture图，展示 Raw Candidates (from geo index), Distance Filter (Exact Haversine within radius), Scoring Engine, Distance Score (35%) 1 / (1 + d/1000) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,116 V 133 Q 480,136 483,136 H 483 Q 486,136 486,139 V 180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 490,248 V 261 Q 490,268 483,268 H 483 Q 476,268 476,275 V 312" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,376 V 388 Q 437,396 429,396 H 250 Q 242,396 242,404 V 480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 472,376 V 412 H 468 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 507,376 V 420 Q 507,428 515,428 H 704 Q 712,428 712,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 246,548 V 568 Q 246,576 254,576 H 444 Q 452,576 452,584 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 464,556 V 584 Q 464,592 472,592 H 486 Q 494,592 494,600 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 716,556 V 600 Q 716,608 708,608 H 544 Q 536,608 536,616 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 482,716 V 736 H 480 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 490,248 V 261 Q 490,268 483,268 H 483 Q 476,268 476,275 V 312"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Raw Candidates">
          <rect class="dd-mask" x="404" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="404" y="48" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="412" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="430" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw Candidates</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(from geo index)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Distance Filter">
          <rect class="dd-mask" x="376" y="180" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="180" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distance Filter</text>
          <text class="dd-txt-muted" x="482" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Exact Haversine within radius)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Scoring Engine">
          <rect class="dd-mask" x="404" y="312" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="312" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="318" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="327" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="355" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scoring Engine</text>
          <text class="dd-wm-accent" x="548" y="370" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Distance Score (35%), Quality Score (45%), Business Boost (20%)">
          <rect class="dd-mask" x="152" y="480" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="152" y="480" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="160" y="486" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="174" y="495" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="242" y="517" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distance Score (35%)</text>
          <text class="dd-txt-muted" x="242" y="535" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1 / (1 + d/1000)</text>
          <rect class="dd-mask" x="372" y="472" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="472" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="478" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="487" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quality Score (45%)</text>
          <text class="dd-txt-muted" x="472" y="529" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rating, Review count, Photos,</text>
          <text class="dd-txt-muted" x="472" y="542" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Response rate</text>
          <rect class="dd-mask" x="612" y="472" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="472" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="478" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="487" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="712" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Boost (20%)</text>
          <text class="dd-txt-muted" x="712" y="529" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sponsored, Updated, Verified,</text>
          <text class="dd-txt-muted" x="712" y="542" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Category match</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Weighted Final Score">
          <rect class="dd-mask" x="392" y="652" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="652" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="667" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Weighted Final Score</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Sort &amp; Paginate">
          <rect class="dd-mask" x="404" y="780" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="780" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="786" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="795" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="823" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sort &amp; Paginate</text>
        </g>
        <line class="dd-rule" x1="40" y1="876" x2="920" y2="876" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="892" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="904" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="912" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="904" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="912" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="904" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="912" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

---

## 7. 缓存策略

### 7.1 缓存架构

```
                  +-------------------------------------------+
                  |              缓存层                        |
                  +-------------------------------------------+
                  |                                           |
                  |  第 1 层: CDN / 边缘缓存                   |
                  |  - 静态资源（照片、图标）                   |
                  |  - 热门搜索结果（按区域）                   |
                  |  - TTL: 5 分钟                             |
                  |                                           |
                  |  第 2 层: 应用缓存 (Redis)                  |
                  |  - 按 ID 的商家详情                         |
                  |  - 按 geohash+类别的搜索结果                |
                  |  - TTL: 15-60 分钟                          |
                  |                                           |
                  |  第 3 层: 地理空间索引（内存）               |
                  |  - Geohash -> 商家 ID 映射                  |
                  |  - 通过事件流更新                           |
                  |  - 始终在内存中（并非真正的"缓存"）          |
                  |                                           |
                  +-------------------------------------------+
```

### 7.2 缓存键设计

```
商家详情缓存:
  键:    "biz:{business_id}"
  值:    商家详情的 JSON 数据
  TTL:   60 分钟
  示例:  "biz:abc123" -> {"name": "Joe's Pizza", ...}

搜索结果缓存:
  键:    "search:{geohash}:{category}:{sort}"
  值:    商家 ID 列表（预排序）
  TTL:   15 分钟
  示例:  "search:9q8yyk:restaurant:distance" -> [id1, id2, id3, ...]

Geohash 单元缓存:
  键:    "geo:{geohash_prefix}"
  值:    该单元中的商家 ID 集合
  TTL:   无（事件驱动的失效）
  示例:  "geo:9q8yyk" -> {id1, id2, id3, ...}
```

### 7.3 缓存失效

```html preview title="3 缓存失效"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 缓存失效</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>3 缓存失效</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-4-4-title 12-proximity-service-4-4-desc">
        <title id="12-proximity-service-4-4-title">3 缓存失效</title>
        <desc id="12-proximity-service-4-4-desc">7.3 缓存失效：Architecture图，展示 Business Updated, Publish event to Kafka, Invalidate biz:{id} cache key, Update geo index entry (re-geohash if location changed) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,240 V 252 Q 444,260 436,260 H 232 Q 224,260 224,268 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 490,240 V 269 Q 490,276 483,276 H 483 Q 476,276 476,283 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 536,240 V 284 Q 536,292 544,292 H 728 Q 736,292 736,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Business Updated">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="430" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Updated</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Publish event to Kafka">
          <rect class="dd-mask" x="384" y="176" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="176" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="410" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="482" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish event to Kafka</text>
          <text class="dd-wm-accent" x="572" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Invalidate biz:{id} cache key, Update geo index entry, Invalidate searc">
          <rect class="dd-mask" x="116" y="344" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="116" y="344" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="124" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="142" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="224" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invalidate biz:{id} cache</text>
          <text class="dd-txt-ink" x="224" y="397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">key</text>
          <rect class="dd-mask" x="372" y="344" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="344" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update geo index entry</text>
          <text class="dd-txt-muted" x="480" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(re-geohash if location changed)</text>
          <rect class="dd-mask" x="628" y="336" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="628" y="336" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="636" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="654" y="351" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="736" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invalidate search:* cache</text>
          <text class="dd-txt-ink" x="736" y="389" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">keys</text>
          <text class="dd-txt-muted" x="736" y="407" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for affected geohash cells</text>
        </g>
        <line class="dd-rule" x1="40" y1="452" x2="920" y2="452" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="468" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="480" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="480" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="480" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 7.4 Redis 地理空间命令

Redis 原生支持地理空间索引，可以同时作为地理索引和缓存使用：

```redis
-- 添加带坐标的商家
GEOADD businesses -122.4194 37.7749 "biz_001"
GEOADD businesses -122.4089 37.7837 "biz_002"
GEOADD businesses -122.3940 37.7895 "biz_003"

-- 查找某点 5 km 范围内的商家
GEOSEARCH businesses FROMLONLAT -122.4194 37.7749 BYRADIUS 5 km
  ASC COUNT 20
-- 返回: ["biz_001", "biz_002", "biz_003"]

-- 获取两个商家之间的距离
GEODIST businesses "biz_001" "biz_002" km
-- 返回: "1.2345"

-- 获取商家的 geohash
GEOHASH businesses "biz_001"
-- 返回: ["9q8yyk0000"]

-- 按类别的索引
GEOADD biz:restaurant -122.4194 37.7749 "biz_001"
GEOADD biz:hotel      -122.4089 37.7837 "biz_002"

-- 按类别搜索
GEOSEARCH biz:restaurant FROMLONLAT -122.4194 37.7749 BYRADIUS 2 km ASC
```

---

## 8. 扩展

### 8.1 数据库分片

```
策略: 按 geohash 前缀分片（前 2-3 个字符）

  分片 1: geohash 00-3f  (北美西部)
  分片 2: geohash 40-7f  (北美东部 + 南美)
  分片 3: geohash 80-bf  (欧洲 + 非洲)
  分片 4: geohash c0-ff  (亚洲 + 大洋洲)

  +----------+    +----------+    +----------+    +----------+
  | 分片 1   |    | 分片 2   |    | 分片 3   |    | 分片 4   |
  | 北美西部 |    | 北美东部 |    | 欧洲+非洲|    | 亚洲     |
  | 50M 商家 |    | 30M 商家 |    | 60M 商家 |    | 60M 商家 |
  +----------+    +----------+    +----------+    +----------+

  问题: 分布不均（曼哈顿 vs 撒哈拉沙漠）
  解决方案: 虚拟分片 + 基于 geohash 前缀的一致性哈希
```

### 8.2 处理密集与稀疏区域

```
  曼哈顿（密集）:                蒙大拿农村（稀疏）:

  Geohash "dr5ru" 一个单元中    Geohash "c80" 整个区域
  有 50,000 个商家              只有 5 个商家

  解决方案:                     解决方案:
  - 使用更高精度 (7-8)          - 使用更低精度 (3-4)
  - 更多索引条目                - 更少索引条目
  - 可能需要子分片              - 单次查询覆盖整个区域

  自适应精度算法:

  def get_adaptive_precision(lat, lng, base_precision):
      count = estimate_density(lat, lng, base_precision)
      if count > 10000:
          return base_precision + 1  # 密集区域更精确
      elif count < 10:
          return base_precision - 1  # 稀疏区域更粗略
      return base_precision
```

### 8.3 只读副本架构

```
                     +------------------+
                     |   主数据库       |
                     |   (仅写操作)     |
                     +--------+---------+
                              |
                   复制流      |
                              |
            +-----------------+-----------------+
            |                 |                 |
            v                 v                 v
   +--------+------+  +------+--------+  +-----+---------+
   | 只读副本 1    |  | 只读副本 2    |  | 只读副本 3    |
   | (LBS 查询)   |  | (LBS 查询)   |  | (分析)        |
   +---------------+  +---------------+  +---------------+

   - LBS 从副本读取（不影响写性能）
   - 复制延迟 < 1 秒（对我们的一致性模型可接受）
   - 分析副本用于报表（与生产读取隔离）
```

### 8.4 地理空间索引扩展

```
  选项 A: 复制方式（我们对 200M 商家的选择）

  +----------+    +----------+    +----------+
  | LBS-1    |    | LBS-2    |    | LBS-3    |
  | +------+ |    | +------+ |    | +------+ |
  | |索引  | |    | |索引  | |    | |索引  | |
  | |副本 1| |    | |副本 2| |    | |副本 3| |
  | +------+ |    | +------+ |    | +------+ |
  +----------+    +----------+    +----------+

  每个 LBS 拥有索引的完整副本（~5-10 GB）
  通过 Kafka 消费者独立更新


  选项 B: 分片 Redis 集群（更大规模时）

  +--------------------+
  | Redis 集群         |
  | +------+ +------+  |
  | |分片1 | |分片2 |  |
  | |geo:0*| |geo:4*|  |
  | +------+ +------+  |
  | +------+ +------+  |
  | |分片3 | |分片4 |  |
  | |geo:8*| |geo:c*|  |
  | +------+ +------+  |
  +--------------------+

  按 geohash 前缀分片
  每个分片处理一个地理区域
```

### 8.5 负载均衡考量

```
  方式 1: 轮询（简单，忽略局部性）

  方式 2: 地理感知路由（最优）

  纽约的用户 -----> us-east-1 的 LBS 实例
  东京的用户 ----> ap-northeast-1 的 LBS 实例
  伦敦的用户 ---> eu-west-1 的 LBS 实例

  优势:
  - 更低延迟（更近的服务器）
  - 缓存局部性（同区域用户共享缓存）
  - 减少跨区域数据传输
```

---

## 9. 实时位置更新

### 9.1 静态与移动商家

```
  静态商家 (99%):             移动商家 (1%):
  - 餐厅                     - 餐车
  - 酒店                     - 快闪店
  - 加油站                   - 配送车辆（Uber, DoorDash）
  - 医院                     - 移动摊贩

  静态: 在罕见的位置编辑时更新 geohash
  移动: 高频率的持续位置流
```

### 9.2 实时位置管道（移动对象）

```
  餐车              位置服务              流              索引
  GPS 设备          (WebSocket)         处理器           更新器
      |                     |                      |                  |
      | 每 5 秒 lat/lng     |                      |                  |
      |-------------------->|                      |                  |
      |                     | 发布到 Kafka         |                  |
      |                     |--------------------->|                  |
      |                     |                      |                  |
      |                     |                 [计算新 geohash]        |
      |                     |                 [与旧的比较]            |
      |                     |                      |                  |
      |                     |                 [如果 geohash 变了:]    |
      |                     |                      |  更新索引        |
      |                     |                      |----------------->|
      |                     |                      |                  |
      |                     |                 [如果 geohash 没变:]    |
      |                     |                      |  无操作（跳过）   |
      |                     |                      |                  |

  优化: 仅当 geohash 单元发生变化时才更新索引。
  在同一 geohash 单元内移动的餐车不需要索引更新。

  示例: 在精度 6 下，一个单元约 1.2 km 宽。
  缓慢移动的餐车可能在同一单元中停留 10 分钟以上。
```

### 9.3 地理围栏

```
  定义一个地理边界，当对象进入或离开时触发事件。

  +-------------------------------------------+
  |                                           |
  |     配送区域（多边形）                     |
  |                                           |
  |        +----+                             |
  |        |    |  <-- 餐厅                   |
  |        +----+                             |
  |                    * <-- 司机进入          |
  |                         触发: "司机       |
  |                         接近餐厅"          |
  |                                           |
  +-------------------------------------------+

  使用 geohash 实现:
  1. 预计算与地理围栏多边形重叠的 geohash
  2. 当对象的 geohash 匹配其中任何一个单元时，进行精细的
     点在多边形内检查
  3. 如果在多边形内，触发地理围栏事件

  用途: 当用户在商家附近时发送推送通知
```

---

## 10. 部署架构

### 10.1 多区域部署

```html preview title="1 多区域部署"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 多区域部署</title>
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
      --motion-total: 2800ms;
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
    svg { display: block; width: 100%; min-width: 976px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>1 多区域部署</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 976 1112" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-5-5-title 12-proximity-service-5-5-desc">
        <title id="12-proximity-service-5-5-title">1 多区域部署</title>
        <desc id="12-proximity-service-5-5-desc">10.1 多区域部署：Architecture图，展示 Global DNS (GeoDNS routing), US Region (us-east-1), EU Region (eu-west-1), APAC Region (ap-northeast-1) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="12-proximity-service-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 503,144 V 172 Q 503,180 511,180 H 682 Q 690,180 690,188 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 468,144 V 188 Q 468,196 460,196 H 458 Q 450,196 450,204 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 433,144 V 204 Q 433,212 425,212 H 236 Q 228,212 228,220 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 661,344 V 376 Q 661,384 653,384 H 580 Q 572,384 572,392 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 576,564 V 596 Q 576,600 572,600 H 572 Q 568,600 568,604 V 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 719,344 V 392 Q 719,400 727,400 H 768 Q 776,400 776,408 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 780,564 V 612 Q 780,616 776,616 H 776 Q 772,616 772,620 V 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 454,344 V 408 Q 454,416 446,416 H 376 Q 368,416 368,424 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 345,564 V 624 Q 345,632 353,632 H 364 Q 372,632 372,640 V 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 391,564 V 640 Q 391,648 399,648 H 562 a 6,6 0 0,1 12,0 H 766 a 6,6 0 0,1 12,0 H 864 Q 872,648 872,656 V 840 Q 872,848 864,848 H 655 Q 647,848 647,856 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 232,348 V 424 Q 232,432 224,432 H 172 Q 164,432 164,440 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 141,564 V 656 Q 141,664 149,664 H 160 Q 168,664 168,672 V 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 187,564 V 672 Q 187,680 195,680 H 366 a 6,6 0 0,1 12,0 H 562 a 6,6 0 0,1 12,0 H 766 a 6,6 0 0,1 12,0 H 880 Q 888,680 888,688 V 856 Q 888,864 880,864 H 653 a 6,6 0 0,0 -12,0 H 383 Q 375,864 375,872 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 799,812 V 872 Q 799,880 791,880 H 653 a 6,6 0 0,0 -12,0 H 589 Q 581,880 581,888 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 753,812 V 888 Q 753,896 745,896 H 653 a 6,6 0 0,0 -12,0 H 587 a 6,6 0 0,0 -12,0 H 381 a 6,6 0 0,0 -12,0 H 313 Q 305,896 305,904 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-5-5-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 503,144 V 172 Q 503,180 511,180 H 682 Q 690,180 690,188 V 280"/>
        <rect class="dd-mask" x="640" y="861" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="690" y="870" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION RE…</text>
        <rect class="dd-mask" x="479" y="877" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="529" y="886" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION RE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global DNS">
          <rect class="dd-mask" x="392" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="76" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="468" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global DNS</text>
          <text class="dd-txt-muted" x="468" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(GeoDNS routing)</text>
          <text class="dd-wm-accent" x="536" y="138" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: US Region (us-east-1), EU Region (eu-west-1), APAC Region (ap-northeast">
          <rect class="dd-mask" x="596" y="280" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="280" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="690" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US Region (us-east-1)</text>
          <rect class="dd-mask" x="356" y="280" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="280" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="450" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EU Region (eu-west-1)</text>
          <rect class="dd-mask" x="152" y="280" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="152" y="280" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="160" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="174" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="228" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APAC Region</text>
          <text class="dd-txt-ink" x="228" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(ap-northeast-1)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: LBS Cluster, Business Service, LBS Cluster">
          <rect class="dd-mask" x="496" y="500" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="500" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="520" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="572" y="543" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LBS Cluster</text>
          <rect class="dd-mask" x="700" y="500" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="500" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="506" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="776" y="543" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Business Service</text>
          <rect class="dd-mask" x="292" y="500" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="500" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="316" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="368" y="543" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LBS Cluster</text>
          <rect class="dd-mask" x="88" y="500" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="500" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="112" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="164" y="543" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LBS Cluster</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis Cluster, MySQL Primary, Redis Cluster">
          <rect class="dd-mask" x="496" y="748" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="748" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="754" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="763" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="572" y="791" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster</text>
          <rect class="dd-mask" x="700" y="748" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="700" y="748" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="708" y="754" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="722" y="763" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="776" y="791" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MySQL Primary</text>
          <rect class="dd-mask" x="292" y="748" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="292" y="748" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="300" y="754" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="318" y="763" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="368" y="791" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster</text>
          <rect class="dd-mask" x="88" y="748" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="748" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="754" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="763" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="164" y="791" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: MySQL Read Replicas (EU), MySQL Read Replicas (APAC)">
          <rect class="dd-mask" x="500" y="964" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="964" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="970" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="979" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="606" y="1007" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MySQL Read Replicas (EU)</text>
          <rect class="dd-mask" x="224" y="964" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="224" y="964" width="224" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="232" y="970" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="246" y="979" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="336" y="1007" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MySQL Read Replicas (APAC)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1060" x2="936" y2="1060" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1076" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1088" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="1088" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="1088" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### 10.2 热门地点的边缘缓存

```
  热门地点检测:

  1. 按 geohash 单元跟踪搜索查询频率
  2. 识别"热门"单元（时代广场、涩谷等）
  3. 为热门单元预热边缘缓存

  缓存预热管道:

  分析         热门单元         CDN 边缘
  系统         检测器           节点
     |               |               |
     | 查询日志      |               |
     |-------------->|               |
     |               |               |
     |          [识别查询量          |
     |           前 1% 的            |
     |           geohash 单元]       |
     |               |               |
     |               | 推送结果      |
     |               | 到边缘缓存   |
     |               |-------------->|
     |               |               |
     |               |          [在边缘 PoP
     |               |           缓存热门
     |               |           单元的搜索
     |               |           结果]
     |               |               |

  结果: 时代广场的搜索从边缘服务 (< 50ms)
  而不是命中 LBS 后端 (< 200ms)
```

---

## 11. 融会贯通 -- 端到端示例

### 用户在旧金山搜索 "pizza near me"

```
步骤 1: 客户端发送请求
  GET /v1/search/nearby?lat=37.7749&lng=-122.4194&radius=2000&category=restaurant

步骤 2: API Gateway 认证、限流、路由到 LBS

步骤 3: LBS 计算 geohash
  中心: encode(37.7749, -122.4194, precision=6) -> "9q8yyk"
  邻居: ["9q8yym", "9q8yyh", "9q8yys", "9q8yye",
          "9q8yy7", "9q8yyt", "9q8yyj", "9q8yyn"]

步骤 4: 查询地理空间索引
  对 9 个 geohash 中的每一个，获取商家 ID:
  "9q8yyk" -> [biz_001, biz_045, biz_089, ...]
  "9q8yym" -> [biz_003, biz_067, ...]
  ... 总候选数: 340 个商家

步骤 5: 按精确距离后过滤
  对每个候选项计算 haversine 距离。
  只保留 2000m 以内的。
  结果: 半径内 187 个商家。

步骤 6: 应用类别过滤
  只筛选餐厅。
  结果: 89 家餐厅。

步骤 7: 从缓存/数据库获取商家详情
  批量获取: MGET biz:biz_001 biz:biz_045 ...
  缓存命中: 72 / 89 (81% 命中率)
  剩余 17: 查询只读副本，然后填充缓存。

步骤 8: 结果排名
  按相关性分数排序 = 0.35*距离 + 0.30*评分 + 0.20*热门度 + 0.15*新鲜度
  排名第一: "Joe's Pizza" (距离=234m, 评分=4.5, 1203 条评价)

步骤 9: 分页并返回
  返回前 20 个结果（第 1 页，共 5 页）。
  总延迟: ~80ms（远低于 200ms SLA）。
```

---

## 12. 常见面试追问

### Q1: 如何处理"边移动边搜索"（实时更新）？

```
方式: 客户端防抖 + 服务端流式传输

1. 客户端每 3-5 秒发送位置更新
2. 防抖: 只有当用户从上次搜索中心移动超过 100m 时才触发搜索
3. Server-sent events (SSE) 或 WebSocket 用于流式传输结果

客户端伪代码:
  let lastSearchCenter = null
  onLocationUpdate(newLocation) {
    if (!lastSearchCenter ||
        distance(lastSearchCenter, newLocation) > 100) {
      lastSearchCenter = newLocation
      fetchNearbyResults(newLocation)
    }
  }

优化: 增量差异
  - 服务端追踪用户上次的结果集
  - 只发送差异（新增/移除的商家）而非完整结果
  - 对于小范围移动显著减少带宽
```

### Q2: 如何实现"驾车距离内的商家"（非直线距离）？

```
问题: Haversine 给出直线距离，而非驾车距离。
       直线 1 km 的商家实际驾车距离可能是 5 km。

分层解决方案:

第 1 层: 用 haversine 快速过滤（宽松半径）
  - 用所需驾车距离的 2 倍作为 haversine 半径搜索
  - 这给出候选项的超集

第 2 层: 驾车距离计算
  - 对每个候选项，调用路由引擎（OSRM, Google Directions）
  - 获取实际驾车距离和预计行程时间
  - 按实际驾车距离/时间过滤

第 3 层: 缓存驾车距离
  - 缓存 (origin_geohash, dest_geohash) -> driving_distance
  - 在 geohash 精度 7 (~153m) 下，缓存复用率很高

  +----------+                +------------+
  | 候选项   | -- haversine   | 路由       |
  | 过滤     |   < 2x 半径    | 引擎       |
  | (快速)   |--------------->| (OSRM)     |
  | 500 商家 |                | 驾车距离   |
  +----------+                +-----+------+
                                    |
                              +-----+------+
                              | 180 商家   |
                              | 10 分钟    |
                              | 驾车范围内 |
                              +------------+
```

### Q3: 如何处理地图上不同的缩放级别？

```
缩放级别直接映射到 geohash 精度:

  缩放 3-5  (大陆)    -> Geohash 精度 1-2 (显示集群)
  缩放 6-8  (国家)    -> Geohash 精度 3   (显示区域)
  缩放 9-11 (城市)    -> Geohash 精度 4   (显示街区)
  缩放 12-14 (区域)   -> Geohash 精度 5-6 (显示单个标记)
  缩放 15+  (街道)    -> Geohash 精度 7+  (显示所有详情)

聚类策略:
  在低缩放级别，将商家聚合为集群:

  缩放 5 (查看加利福尼亚):
  +---------------------------+
  |                           |
  |   [旧金山: 45K]          |
  |                           |
  |        [圣何塞: 28K]     |
  |                           |
  |   [洛杉矶: 72K]         |
  |                           |
  +---------------------------+

  缩放 12 (查看一个街区):
  +---------------------------+
  |  * 披萨店                 |
  |        * 咖啡店           |
  |     * 书店                |
  |  * 健身房                 |
  |            * 银行         |
  +---------------------------+

预计算的集群计数:
  - 对每个精度级别的每个 geohash，存储商家数量
  - "9q" -> 145,000 个商家 (精度 2)
  - "9q8" -> 23,000 个商家 (精度 3)
  - "9q8y" -> 3,200 个商家 (精度 4)
```

### Q4: 如何实现商家推荐？

```html preview title="Q4: 如何实现商家推荐？"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Q4: 如何实现商家推荐？</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Q4: 如何实现商家推荐？</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-6-6-title 12-proximity-service-6-6-desc">
        <title id="12-proximity-service-6-6-title">Q4: 如何实现商家推荐？</title>
        <desc id="12-proximity-service-6-6-desc">Q4: 如何实现商家推荐？：Architecture图，展示 User Profile - Past searches &amp; visits - Ratings given &amp; Categories, Collaborative Filtering 'Users like you also liked...', Content-Based Filtering 'Businesses similar to ones you liked...'</desc>
        <defs>
          <pattern id="12-proximity-service-6-6-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-proximity-service-6-6-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-proximity-service-6-6-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-proximity-service-6-6-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-proximity-service-6-6-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-proximity-service-6-6-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 451,132 V 144 Q 451,152 443,152 H 362 Q 354,152 354,160 V 220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 513,132 V 160 Q 513,168 521,168 H 594 Q 602,168 602,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-6-6-arrow)"/>
        <path class="dd-line-accent" d="M 358,288 V 308 Q 358,316 366,316 H 435 Q 443,316 443,324 V 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-proximity-service-6-6-arrow-accent)"/>
        <path class="dd-line-muted" d="M 606,296 V 324 Q 606,332 598,332 H 525 Q 517,332 517,340 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 480,460 V 480 H 484 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-proximity-service-6-6-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 358,288 V 308 Q 358,316 366,316 H 435 Q 443,316 443,324 V 376"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: User Profile">
          <rect class="dd-mask" x="384" y="48" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="48" width="196" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Profile</text>
          <text class="dd-txt-muted" x="482" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Past searches &amp; visits · -</text>
          <text class="dd-txt-muted" x="482" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ratings given &amp; Categories</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Collaborative Filtering, Content-Based Filtering">
          <rect class="dd-mask" x="252" y="220" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="252" y="220" width="204" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="260" y="226" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="276" y="235" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="354" y="257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collaborative Filtering</text>
          <text class="dd-txt-muted" x="354" y="275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Users like you also liked...&#x27;</text>
          <rect class="dd-mask" x="496" y="212" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="212" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="602" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content-Based Filtering</text>
          <text class="dd-txt-muted" x="602" y="269" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Businesses similar to ones you</text>
          <text class="dd-txt-muted" x="602" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">liked...&#x27;</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Recommendation Mixer">
          <rect class="dd-mask" x="364" y="376" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="376" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="382" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="391" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recommendation Mixer</text>
          <text class="dd-txt-muted" x="480" y="433" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Combine collaborative + content</text>
          <text class="dd-txt-muted" x="480" y="446" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">scores · - Apply location boost (nea…</text>
          <text class="dd-wm-accent" x="588" y="454" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Personalized Ranked Results">
          <rect class="dd-mask" x="364" y="524" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="524" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Personalized Ranked Results</text>
        </g>
        <line class="dd-rule" x1="40" y1="620" x2="920" y2="620" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="648" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="648" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="648" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Q5: 如何处理位置精度问题？

```
  问题: GPS 精度从 3m（开阔天空）到 100m+（城市峡谷）不等

  解决方案:

  1. 按精度余量扩大搜索半径
     effective_radius = user_radius + gps_accuracy
     如果用户想要 1km 且 GPS 精度为 50m:
     用 1050m 半径搜索

  2. 位置平滑（针对移动用户）
     - Kalman 滤波器平滑噪声 GPS 读数
     - 拒绝突然跳跃（> 100 km/h 的移动速度）
     - 使用 Wi-Fi / 基站三角定位作为后备

  3. 吸附到已知位置
     - 如果用户在已知地点（办公室、家），使用该坐标
     - 在很多情况下比原始 GPS 更准确

  4. 客户端精度上报
     - 移动操作系统在每次读数中提供精度估计
     - API 接受可选的 "accuracy" 参数
     - 服务端相应调整搜索策略

     GET /v1/search/nearby?lat=37.7749&lng=-122.4194
         &radius=2000&accuracy=50
```

### Q6: Uber 如何查找附近的司机（移动对象）？

```
  与静态商家的关键区别: 司机持续移动。

  架构:

  1. 司机位置摄入（高写入吞吐量）
     - 100 万活跃司机每 3 秒发送 GPS
     - ~333K 写/秒到位置服务
     - 使用 Kafka 进行摄入缓冲

  2. 内存空间索引（不是数据库）
     - 内存中的 Quadtree 或 geohash（更新代价低）
     - 按城市/区域分区
     - 每个分区服务器处理一个地理区域

  3. 匹配流程:
     乘客请求 -> 查找 geohash 单元 -> 获取单元及邻居中的司机
     -> 按距离过滤 -> 按可用性过滤
     -> 按预计到达时间排名 -> 派单给最佳司机

  4. 关键优化:
     - S2 cell 用于可变大小覆盖（城市中小 cell，郊区大 cell）
     - 每个司机的环形缓冲区（最近 30 秒的位置）
     - 如果司机没有跨越单元边界则跳过索引更新
     - 预测性定位（司机 2 分钟后会在哪里？）

  规模对比:
  +------------------+------------------+------------------+
  |                  | Yelp (静态)      | Uber (移动)      |
  +------------------+------------------+------------------+
  | 对象             | 200M 商家        | 5M 司机          |
  | 更新频率         | 极少             | 每 3 秒          |
  | 索引更新/秒      | ~1/s             | ~500K/s          |
  | 搜索 QPS         | ~30K/s           | ~10K/s           |
  | 索引类型         | Geohash (数据库) | Quadtree (内存)  |
  | 一致性           | 最终一致         | 实时             |
  +------------------+------------------+------------------+
```

---

## 13. 总结 -- 面试关键要点

```
+------------------------------------------------------------------------+
|                     面试速查表                                          |
+------------------------------------------------------------------------+
|                                                                        |
|  1. 算法选择                                                           |
|     - Geohash: 最简单，数据库友好，大多数面试中使用                     |
|     - Quadtree: 自适应密度，适合内存索引                                |
|     - S2: Google 级别规模，可变大小 cell，提及可加分                     |
|     - R-tree: PostGIS 默认，多边形查询                                  |
|                                                                        |
|  2. 核心洞察: 2D 空间查询 -> 1D 范围扫描                                |
|     Geohash 将 (lat, lng) 转换为可排序字符串。                          |
|     同一 geohash 单元中的所有商家共享相同前缀。                          |
|     标准 B-tree 索引高效处理前缀范围扫描。                              |
|                                                                        |
|  3. 架构模式                                                           |
|     - 分离读 (LBS) 和写 (商家服务) 路径                                 |
|     - 地理空间索引放入内存（200M 商家 10 GB）                           |
|     - 最终一致性可接受                                                  |
|     - 通过 Kafka 的事件驱动索引更新                                     |
|                                                                        |
|  4. 边界问题                                                           |
|     务必提及: 搜索中心单元 + 8 个邻居。                                 |
|     务必提及: 用 haversine 后过滤获取精确距离。                          |
|                                                                        |
|  5. 缓存优势                                                           |
|     - 空间局部性: 同区域用户命中相同缓存键                              |
|     - 按 geohash 前缀 + 类别缓存                                       |
|     - Redis GEOSEARCH 结合缓存 + 地理索引                               |
|                                                                        |
|  6. 扩展策略                                                           |
|     - 按 geohash 前缀分片数据库（地理分区）                             |
|     - 将完整地理索引复制到每个 LBS 服务器                               |
|     - 使用 GeoDNS 路由的多区域部署                                      |
|     - 密集与稀疏区域的自适应精度                                        |
|                                                                        |
|  7. 需要记住的数字                                                     |
|     - 200M 商家 * 50 字节 = 10 GB 索引（放入 RAM）                      |
|     - Geohash 精度 6 ~ 1.2 km 单元（适合 ~1 km 半径）                   |
|     - 搜索 9 个 geohash 单元（中心 + 8 个邻居）                         |
|     - 用 haversine 公式后过滤候选项                                     |
|     - 目标: < 200ms p99 延迟                                            |
|                                                                        |
+------------------------------------------------------------------------+
```

---

## 参考资料

- _System Design Interview_ by Alex Xu, 第 13 章: 设计附近搜索服务
- Google S2 Geometry 库: https://s2geometry.io/
- Redis 地理空间命令: https://redis.io/docs/data-types/geospatial/
- Geohash 浏览器: https://geohash.softeng.co/
- Uber H3 六边形层级空间索引: https://h3geo.org/
- PostGIS 文档: https://postgis.net/documentation/
