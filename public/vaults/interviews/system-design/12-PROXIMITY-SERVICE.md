# Design a Proximity Service (Yelp / Nearby Search)

A proximity service powers the "find nearby" feature in applications like Yelp, Google Maps,
Uber, and DoorDash. Given a user's location and a search radius, it returns businesses or
points of interest (POIs) sorted by distance, relevance, or rating.

This guide covers geospatial indexing algorithms in depth, system architecture, caching,
scaling, and common interview follow-ups.

---

## 1. Requirements Clarification

### 1.1 Functional Requirements

| Requirement          | Description                                                |
| -------------------- | ---------------------------------------------------------- |
| **Nearby search**    | Search businesses by location (lat/lng) + radius           |
| **Business details** | View detailed info (name, address, hours, photos, reviews) |
| **Business CRUD**    | Owners can add, update, delete business listings           |
| **Filtering**        | Filter by category (restaurant, gas station, hotel, etc.)  |
| **Sorting**          | Sort by distance, rating, popularity, or relevance         |
| **Autocomplete**     | Suggest businesses as user types (out of scope here)       |

### 1.2 Non-Functional Requirements

| Requirement      | Target                                             |
| ---------------- | -------------------------------------------------- |
| **Latency**      | < 200ms for search (p99)                           |
| **Availability** | 99.99% uptime                                      |
| **Consistency**  | Eventual consistency for business updates is OK    |
| **Scalability**  | Handle billions of queries per day                 |
| **Accuracy**     | Accurate distance calculation within search radius |

### 1.3 Scale Estimation

```
Total businesses:           200,000,000 (200M)
Daily active users (DAU):   500,000,000 (500M)
Searches per user per day:  5
Total search QPS:           500M * 5 / 86,400 ~ 29,000 QPS
Peak QPS (3x average):     ~87,000 QPS

Business data size:
  - Average record size:    ~1 KB (name, lat, lng, category, metadata)
  - Total business data:    200M * 1 KB = 200 GB

Geospatial index size:
  - Per entry (id + geohash): ~50 bytes
  - Total index:             200M * 50 B = 10 GB (fits in memory!)

Read:Write ratio:           ~1000:1 (read-heavy)
Business updates per day:   ~100,000 (new + edits)
```

### 1.4 Key Observations

1. The system is **overwhelmingly read-heavy** -- optimize for search.
2. The geospatial index (~10 GB) **fits in memory** on a single machine.
3. Business data changes infrequently -- strong candidate for caching.
4. Location data has inherent **spatial locality** (users search nearby areas).

---

## 2. API Design

### 2.1 Search Nearby Businesses

```
GET /v1/search/nearby
```

**Query Parameters:**

| Parameter   | Type   | Required | Description                            |
| ----------- | ------ | -------- | -------------------------------------- |
| `lat`       | float  | Yes      | Latitude of the search center          |
| `lng`       | float  | Yes      | Longitude of the search center         |
| `radius`    | int    | No       | Search radius in meters (default 5000) |
| `category`  | string | No       | Business category filter               |
| `sort_by`   | string | No       | distance, rating, popularity           |
| `page`      | int    | No       | Page number (default 1)                |
| `page_size` | int    | No       | Results per page (default 20, max 50)  |

**Response:**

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

### 2.2 Get Business Details

```
GET /v1/businesses/{business_id}
```

**Response:**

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

### 2.3 Business CRUD

```
POST   /v1/businesses              -- Create a new business
PUT    /v1/businesses/{id}         -- Update business info
DELETE /v1/businesses/{id}         -- Delete a business
GET    /v1/businesses/{id}/reviews -- Get reviews for a business
POST   /v1/businesses/{id}/reviews -- Add a review
```

---

## 3. Geospatial Indexing Algorithms (Deep Dive)

The core challenge is: **Given a point (lat, lng) and radius r, find all businesses
within distance r.** A naive approach scanning all 200M businesses is O(n) per query
and far too slow. We need a spatial index.

```html preview title="Geohash Bit-Interleaving, 9-Cell Seam Fix & Adaptive Quadtree Explorer"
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
    font-size: 12.5px; line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 7px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 7px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    border-radius: 6px; padding: 4px 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;
  }
  .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  input[type="range"] { width: 92px; accent-color: var(--accent); cursor: pointer; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr));
    gap: 10px; align-items: stretch;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 9px 11px; display: flex; flex-direction: column; gap: 7px;
  }
  .card-hdr { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .chunks { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
  .chunk {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 6px;
    padding: 5px 4px; text-align: center;
  }
  .chunk-ch { font-size: 15px; font-weight: 800; color: var(--accent); }
  .chunk-bits { font-size: 10px; letter-spacing: 0.03em; margin-top: 1px; }
  .b-lng { color: var(--accent); font-weight: 700; }
  .b-lat { color: var(--warn); font-weight: 700; }
  .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .stat {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 6px;
    padding: 6px 8px;
  }
  .stat-lbl { font-size: 10.5px; color: var(--muted); font-weight: 600; }
  .stat-val { font-size: 14px; font-weight: 700; margin-top: 1px; }
  .map-svg { cursor: crosshair; border-radius: 6px; border: 1px solid var(--border); background: var(--panel-alt); touch-action: none; }
  .legend { display: flex; flex-wrap: wrap; gap: 9px; font-size: 10.5px; color: var(--muted); }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 3px; vertical-align: -1px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="grp" role="group" aria-label="Spatial index mode">
      <button type="button" class="btn" data-mode="1cell">1-Cell Only (Seam Miss!)</button>
      <button type="button" class="btn active" data-mode="9cell">9-Cell + Haversine</button>
      <button type="button" class="btn" data-mode="quadtree">Adaptive Quadtree</button>
    </div>
    <div class="grp">
      <button type="button" class="btn" id="btn-seam">Snap to Seam</button>
      <button type="button" class="btn" id="btn-sf">SF Center</button>
      <label class="grp" style="font-size:11.5px;font-weight:600;color:var(--muted);">
        <span>Radius:</span>
        <input type="range" id="s-rad" min="400" max="2000" step="100" value="1100" />
        <span class="mono" id="v-rad" style="color:var(--ink);min-width:46px;">1100m</span>
      </label>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hdr">
        <span>Click / Drag Query Pin on SF Viewport</span>
        <span class="mono" id="coord-lbl">(37.7749, -122.4194)</span>
      </div>
      <svg id="map-svg" class="map-svg" viewBox="0 0 340 218" width="100%" height="auto" role="img" aria-label="Interactive 2D spatial index map showing Geohash cells or Quadtree subdivisions, search radius circle, and candidate filtering"></svg>
      <div class="legend">
        <span><i class="dot" style="background:var(--good)"></i>Returned (&le; R)</span>
        <span><i class="dot" style="background:var(--warn)"></i>Post-filtered (&gt; R)</span>
        <span><i class="dot" style="background:var(--bad)"></i>Missed Across Seam!</span>
      </div>
    </div>

    <div class="card">
      <div class="card-hdr">
        <span>Geohash 30-Bit Interleaving (Prec=6)</span>
        <span class="mono" id="gh-full" style="color:var(--accent);">"9q8yyk"</span>
      </div>
      <div class="chunks" id="gh-chunks"></div>
      <div style="font-size:10.5px;color:var(--muted);">
        Bit color: <span class="b-lng">Even = Longitude</span> | <span class="b-lat">Odd = Latitude</span> &rarr; 5 bits per Base32 char (queried at <span class="mono" id="gh-qprec">5-char</span> grid)
      </div>

      <div class="stats">
        <div class="stat">
          <div class="stat-lbl">Candidates Fetched</div>
          <div class="stat-val mono" id="st-cand">0 / 38 POIs</div>
        </div>
        <div class="stat">
          <div class="stat-lbl">Exact Matches (&le; Radius)</div>
          <div class="stat-val mono" id="st-hit" style="color:var(--good)">0</div>
        </div>
        <div class="stat">
          <div class="stat-lbl">Missed Across Cell Seam</div>
          <div class="stat-val mono" id="st-miss" style="color:var(--good)">0 (Safe)</div>
        </div>
        <div class="stat">
          <div class="stat-lbl">Cells / Leaves Scanned</div>
          <div class="stat-val mono" id="st-cells">9 cells</div>
        </div>
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  var BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  // Viewport around San Francisco: ~10.5 km wide x 8.9 km tall
  var BOUNDS = { minLat: 37.735, maxLat: 37.815, minLng: -122.475, maxLng: -122.365 };
  var W = 340, H = 218;

  // Deterministic clustered SF POIs (dense Downtown/Mission, sparse Sunset/Bay)
  var POIS = [
    [37.7756, -122.4180], [37.7738, -122.4215], [37.7772, -122.4152], [37.7712, -122.4232],
    [37.7795, -122.4125], [37.7815, -122.4090], [37.7845, -122.4065], [37.7868, -122.4040],
    [37.7882, -122.4015], [37.7898, -122.4075], [37.7830, -122.4145], [37.7765, -122.4285],
    [37.7720, -122.4318], [37.7685, -122.4265], [37.7648, -122.4218], [37.7615, -122.4192],
    [37.7585, -122.4185], [37.7555, -122.4210], [37.7660, -122.4120], [37.7705, -122.4075],
    [37.7745, -122.4035], [37.7785, -122.3980], [37.7822, -122.3945], [37.7925, -122.4135],
    [37.7958, -122.4055], [37.7985, -122.4195], [37.8020, -122.4120], [37.8050, -122.4220],
    [37.7695, -122.4460], [37.7760, -122.4520], [37.7835, -122.4590], [37.7510, -122.4490],
    [37.7445, -122.4310], [37.7485, -122.4125], [37.7540, -122.3985], [37.7630, -122.3935],
    [37.7915, -122.4365], [37.7995, -122.4445]
  ].map(function(c, i) { return { id: i, lat: c[0], lng: c[1] }; });

  function encodeGeohashDetailed(lat, lng, precision) {
    var latR = [-90.0, 90.0], lngR = [-180.0, 180.0];
    var isLng = true, bitsVal = 0, count = 0;
    var chars = [], groups = [], curBits = [];

    while (chars.length < precision) {
      if (isLng) {
        var midX = (lngR[0] + lngR[1]) / 2;
        if (lng >= midX) { bitsVal = bitsVal * 2 + 1; curBits.push({ b: 1, t: 'lng' }); lngR[0] = midX; }
        else { bitsVal = bitsVal * 2; curBits.push({ b: 0, t: 'lng' }); lngR[1] = midX; }
      } else {
        var midY = (latR[0] + latR[1]) / 2;
        if (lat >= midY) { bitsVal = bitsVal * 2 + 1; curBits.push({ b: 1, t: 'lat' }); latR[0] = midY; }
        else { bitsVal = bitsVal * 2; curBits.push({ b: 0, t: 'lat' }); latR[1] = midY; }
      }
      isLng = !isLng;
      count++;
      if (count === 5) {
        var ch = BASE32[bitsVal];
        chars.push(ch);
        groups.push({ ch: ch, bits: curBits });
        bitsVal = 0; count = 0; curBits = [];
      }
    }
    return { hash: chars.join(''), groups: groups, box: { minLat: latR[0], maxLat: latR[1], minLng: lngR[0], maxLng: lngR[1] } };
  }

  function decodeBox(gh) {
    var latR = [-90.0, 90.0], lngR = [-180.0, 180.0], isLng = true;
    for (var i = 0; i < gh.length; i++) {
      var v = BASE32.indexOf(gh[i]);
      for (var mask = 16; mask >= 1; mask >>= 1) {
        var bit = (v & mask) !== 0;
        if (isLng) {
          var mx = (lngR[0] + lngR[1]) / 2;
          if (bit) lngR[0] = mx; else lngR[1] = mx;
        } else {
          var my = (latR[0] + latR[1]) / 2;
          if (bit) latR[0] = my; else latR[1] = my;
        }
        isLng = !isLng;
      }
    }
    return { minLat: latR[0], maxLat: latR[1], minLng: lngR[0], maxLng: lngR[1] };
  }

  function haversineMeters(lat1, lng1, lat2, lng2) {
    var R = 6371000;
    var toRad = Math.PI / 180;
    var dLat = (lat2 - lat1) * toRad;
    var dLng = (lng2 - lng1) * toRad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Build Adaptive Quadtree over BOUNDS (capacity = 3 per leaf for clear visual subdivision)
  function buildQuadtree(box, pts, depth) {
    var node = { box: box, pts: pts, children: null };
    if (pts.length > 3 && depth < 4) {
      var mLat = (box.minLat + box.maxLat) / 2;
      var mLng = (box.minLng + box.maxLng) / 2;
      var subBoxes = [
        { minLat: mLat, maxLat: box.maxLat, minLng: box.minLng, maxLng: mLng },
        { minLat: mLat, maxLat: box.maxLat, minLng: mLng, maxLng: box.maxLng },
        { minLat: box.minLat, maxLat: mLat, minLng: box.minLng, maxLng: mLng },
        { minLat: box.minLat, maxLat: mLat, minLng: mLng, maxLng: box.maxLng }
      ];
      node.children = subBoxes.map(function(sb) {
        var subPts = pts.filter(function(p) {
          return p.lat >= sb.minLat && p.lat <= sb.maxLat && p.lng >= sb.minLng && p.lng <= sb.maxLng;
        });
        return buildQuadtree(sb, subPts, depth + 1);
      });
      node.pts = [];
    }
    return node;
  }
  var QTREE = buildQuadtree(BOUNDS, POIS, 0);

  function boxIntersectsCircle(box, cLat, cLng, radM) {
    var clLat = Math.max(box.minLat, Math.min(cLat, box.maxLat));
    var clLng = Math.max(box.minLng, Math.min(cLng, box.maxLng));
    return haversineMeters(cLat, cLng, clLat, clLng) <= radM;
  }

  function collectLeaves(node, out) {
    if (!node.children) { out.push(node); return; }
    node.children.forEach(function(ch) { collectLeaves(ch, out); });
  }
  var ALL_LEAVES = [];
  collectLeaves(QTREE, ALL_LEAVES);

  function projectX(lng) { return ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * W; }
  function projectY(lat) { return ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * H; }
  function unprojectLng(x) { return BOUNDS.minLng + (x / W) * (BOUNDS.maxLng - BOUNDS.minLng); }
  function unprojectLat(y) { return BOUNDS.maxLat - (y / H) * (BOUNDS.maxLat - BOUNDS.minLat); }

  var qLat = 37.7749, qLng = -122.4194;
  var radiusM = 1100;
  var mode = '9cell';

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // Enumerate visible 6-char geohash cells inside BOUNDS (each ~1.2km x 0.6km -> crisp grid)
  var GRID_PREC = 6;
  var sampleCell = decodeBox('9q8yyk');
  var cellH = sampleCell.maxLat - sampleCell.minLat;
  var cellW = sampleCell.maxLng - sampleCell.minLng;
  var VISIBLE_CELLS = {};
  for (var la = BOUNDS.minLat - cellH; la <= BOUNDS.maxLat + cellH; la += cellH * 0.8) {
    for (var ln = BOUNDS.minLng - cellW; ln <= BOUNDS.maxLng + cellW; ln += cellW * 0.8) {
      var gh = encodeGeohashDetailed(la, ln, GRID_PREC).hash;
      if (!VISIBLE_CELLS[gh]) VISIBLE_CELLS[gh] = decodeBox(gh);
    }
  }

  function get9Neighbors(lat, lng) {
    var center = encodeGeohashDetailed(lat, lng, GRID_PREC);
    var b = center.box;
    var dLat = b.maxLat - b.minLat;
    var dLng = b.maxLng - b.minLng;
    var set = {};
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var h = encodeGeohashDetailed(lat + dy * dLat, lng + dx * dLng, GRID_PREC).hash;
        set[h] = true;
      }
    }
    return { center: center.hash, all: set };
  }

  function render() {
    document.getElementById('coord-lbl').textContent = '(' + qLat.toFixed(4) + ', ' + qLng.toFixed(4) + ')';
    document.getElementById('v-rad').textContent = radiusM + 'm';

    var detail = encodeGeohashDetailed(qLat, qLng, 6);
    document.getElementById('gh-full').textContent = '"' + detail.hash + '"';
    document.getElementById('gh-qprec').textContent = GRID_PREC + '-char (~1.2x0.6km)';

    var chunksEl = document.getElementById('gh-chunks');
    chunksEl.innerHTML = '';
    detail.groups.forEach(function(g) {
      var d = document.createElement('div');
      d.className = 'chunk';
      var bitHtml = g.bits.map(function(bit) {
        return '<span class="' + (bit.t === 'lng' ? 'b-lng' : 'b-lat') + '">' + bit.b + '</span>';
      }).join('');
      d.innerHTML = '<div class="chunk-ch mono">' + g.ch + '</div><div class="chunk-bits mono">' + bitHtml + '</div>';
      chunksEl.appendChild(d);
    });

    var svg = document.getElementById('map-svg');
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var candidateSet = {};
    var scannedCount = 0;

    if (mode === '1cell' || mode === '9cell') {
      var nb = get9Neighbors(qLat, qLng);
      var activeCells = mode === '1cell' ? (function(){ var o={}; o[nb.center]=true; return o; })() : nb.all;
      scannedCount = Object.keys(activeCells).length;

      Object.keys(VISIBLE_CELLS).forEach(function(gh) {
        var bx = VISIBLE_CELLS[gh];
        var x = projectX(bx.minLng), y = projectY(bx.maxLat);
        var w = projectX(bx.maxLng) - x, h = projectY(bx.minLat) - y;
        var isScanned = Boolean(activeCells[gh]);
        var isCenter = gh === nb.center;
        svg.appendChild(el('rect', {
          x: x, y: y, width: w, height: h,
          fill: isCenter ? 'var(--accent)' : (isScanned ? 'var(--good)' : 'none'),
          'fill-opacity': isCenter ? '0.16' : (isScanned ? '0.09' : '0'),
          stroke: isScanned ? 'var(--accent)' : 'var(--border)',
          'stroke-width': isScanned ? '1.1' : '0.55',
          opacity: isScanned ? '0.95' : '0.55'
        }));
      });

      POIS.forEach(function(p) {
        var pgh = encodeGeohashDetailed(p.lat, p.lng, GRID_PREC).hash;
        if (activeCells[pgh]) candidateSet[p.id] = true;
      });
      document.getElementById('st-cells').textContent = scannedCount + (scannedCount === 1 ? ' cell' : ' cells');
    } else {
      ALL_LEAVES.forEach(function(leaf) {
        var bx = leaf.box;
        var hits = boxIntersectsCircle(bx, qLat, qLng, radiusM);
        if (hits) {
          scannedCount++;
          leaf.pts.forEach(function(p) { candidateSet[p.id] = true; });
        }
        var x = projectX(bx.minLng), y = projectY(bx.maxLat);
        var w = projectX(bx.maxLng) - x, h = projectY(bx.minLat) - y;
        svg.appendChild(el('rect', {
          x: x, y: y, width: w, height: h,
          fill: hits ? 'var(--accent)' : 'none',
          'fill-opacity': hits ? '0.11' : '0',
          stroke: hits ? 'var(--accent)' : 'var(--border)',
          'stroke-width': hits ? '1.2' : '0.7'
        }));
      });
      document.getElementById('st-cells').textContent = scannedCount + ' / ' + ALL_LEAVES.length + ' leaves';
    }

    // Draw exact Haversine radius ellipse in Mercator-like screen coords
    var qx = projectX(qLng), qy = projectY(qLat);
    var dLatDeg = radiusM / 111320;
    var dLngDeg = radiusM / (111320 * Math.cos((qLat * Math.PI) / 180));
    var rx = Math.abs(projectX(qLng + dLngDeg) - qx);
    var ry = Math.abs(projectY(qLat + dLatDeg) - qy);
    svg.appendChild(el('ellipse', {
      cx: qx, cy: qy, rx: rx, ry: ry,
      fill: 'var(--accent)', 'fill-opacity': '0.07',
      stroke: 'var(--accent)', 'stroke-width': '1.5', 'stroke-dasharray': '4,3'
    }));

    var candTotal = 0, exactHits = 0, missedCount = 0;
    POIS.forEach(function(p) {
      var dist = haversineMeters(qLat, qLng, p.lat, p.lng);
      var inRadius = dist <= radiusM;
      var inCand = Boolean(candidateSet[p.id]);
      if (inCand) candTotal++;

      var fill = 'var(--muted)', rad = 3.1, op = '0.45';
      if (inRadius && inCand) {
        exactHits++; fill = 'var(--good)'; rad = 4.6; op = '1';
      } else if (inRadius && !inCand) {
        missedCount++; fill = 'var(--bad)'; rad = 5.2; op = '1';
      } else if (!inRadius && inCand) {
        fill = 'var(--warn)'; rad = 3.8; op = '0.9';
      }

      svg.appendChild(el('circle', {
        cx: projectX(p.lng), cy: projectY(p.lat), r: rad,
        fill: fill, opacity: op, stroke: 'var(--panel)', 'stroke-width': '1'
      }));
    });

    // Query Pin
    svg.appendChild(el('circle', { cx: qx, cy: qy, r: 5.8, fill: 'var(--ink)', stroke: 'var(--panel)', 'stroke-width': '1.8' }));
    svg.appendChild(el('circle', { cx: qx, cy: qy, r: 2.2, fill: 'var(--panel)' }));

    document.getElementById('st-cand').textContent = candTotal + ' / ' + POIS.length + ' POIs';
    document.getElementById('st-hit').textContent = exactHits.toString();
    var missEl = document.getElementById('st-miss');
    if (missedCount > 0) {
      missEl.textContent = missedCount + ' MISSED!';
      missEl.style.color = 'var(--bad)';
    } else {
      missEl.textContent = '0 (100% recall)';
      missEl.style.color = 'var(--good)';
    }
  }

  // Interactive click & drag on SVG
  var svgElRef = document.getElementById('map-svg');
  var dragging = false;
  function moveFromEvent(e) {
    var rect = svgElRef.getBoundingClientRect();
    var x = ((e.clientX - rect.left) / rect.width) * W;
    var y = ((e.clientY - rect.top) / rect.height) * H;
    x = Math.max(8, Math.min(W - 8, x));
    y = Math.max(8, Math.min(H - 8, y));
    qLng = unprojectLng(x);
    qLat = unprojectLat(y);
    render();
  }
  svgElRef.addEventListener('pointerdown', function(e) {
    dragging = true;
    svgElRef.setPointerCapture(e.pointerId);
    moveFromEvent(e);
  });
  svgElRef.addEventListener('pointermove', function(e) {
    if (dragging) moveFromEvent(e);
  });
  svgElRef.addEventListener('pointerup', function() { dragging = false; });

  document.querySelectorAll('[data-mode]').forEach(function(b) {
    b.addEventListener('click', function() {
      document.querySelectorAll('[data-mode]').forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      mode = b.getAttribute('data-mode');
      render();
    });
  });

  document.getElementById('btn-seam').addEventListener('click', function() {
    // Place query pin right beside the eastern/northern seam of "9q8yyk" and switch to 1-Cell to highlight seam bug
    var b = decodeBox('9q8yyk');
    qLat = b.maxLat - 0.00035;
    qLng = b.maxLng - 0.00045;
    radiusM = 1100;
    document.getElementById('s-rad').value = '1100';
    mode = '1cell';
    document.querySelectorAll('[data-mode]').forEach(function(x) {
      x.classList.toggle('active', x.getAttribute('data-mode') === '1cell');
    });
    render();
  });

  document.getElementById('btn-sf').addEventListener('click', function() {
    qLat = 37.7749;
    qLng = -122.4194;
    render();
  });

  document.getElementById('s-rad').addEventListener('input', function(e) {
    radiusM = parseInt(e.target.value, 10);
    render();
  });

  render();
})();
</script>
</body>
</html>
```

### 3.1 Geohash

#### How Geohash Works

Geohash encodes a 2D coordinate (latitude, longitude) into a 1D string by recursively
bisecting the coordinate space and interleaving the bits.

**Step-by-step encoding of (37.7749, -122.4194):**

```
Longitude range: [-180.0, 180.0]   (even bit index: 0, 2, 4, ...)
Latitude range:  [ -90.0,  90.0]   (odd  bit index: 1, 3, 5, ...)
Rule at each step: if coord >= midpoint -> bit 1 (keep upper half), else bit 0 (keep lower half).

Step  1 (lng): -122.4194 >=    0.0000?  No  -> 0   lng in [-180.0000,    0.0000]
Step  2 (lat):   37.7749 >=    0.0000?  Yes -> 1   lat in [   0.0000,   90.0000]
Step  3 (lng): -122.4194 >=  -90.0000?  No  -> 0   lng in [-180.0000,  -90.0000]
Step  4 (lat):   37.7749 >=   45.0000?  No  -> 0   lat in [   0.0000,   45.0000]
Step  5 (lng): -122.4194 >= -135.0000?  Yes -> 1   lng in [-135.0000,  -90.0000]  => 01001 =  9 -> '9'

Step  6 (lat):   37.7749 >=   22.5000?  Yes -> 1   lat in [  22.5000,   45.0000]
Step  7 (lng): -122.4194 >= -112.5000?  No  -> 0   lng in [-135.0000, -112.5000]
Step  8 (lat):   37.7749 >=   33.7500?  Yes -> 1   lat in [  33.7500,   45.0000]
Step  9 (lng): -122.4194 >= -123.7500?  Yes -> 1   lng in [-123.7500, -112.5000]
Step 10 (lat):   37.7749 >=   39.3750?  No  -> 0   lat in [  33.7500,   39.3750]  => 10110 = 22 -> 'q'

Step 11 (lng): -122.4194 >= -118.1250?  No  -> 0   lng in [-123.7500, -118.1250]
Step 12 (lat):   37.7749 >=   36.5625?  Yes -> 1   lat in [  36.5625,   39.3750]
Step 13 (lng): -122.4194 >= -120.9375?  No  -> 0   lng in [-123.7500, -120.9375]
Step 14 (lat):   37.7749 >=   37.9688?  No  -> 0   lat in [  36.5625,   37.9688]
Step 15 (lng): -122.4194 >= -122.3438?  No  -> 0   lng in [-123.7500, -122.3438]  => 01000 =  8 -> '8'

Steps 16-20 (lat/lng/lat/lng/lat):      1 1 1 1 0                                 => 11110 = 30 -> 'y'
Steps 21-25 (lng/lat/lng/lat/lng):      1 1 1 1 0                                 => 11110 = 30 -> 'y'
Steps 26-30 (lat/lng/lat/lng/lat):      1 0 0 1 0                                 => 10010 = 18 -> 'k'

Geohash Base32 alphabet (0-9, b-z excluding a, i, l, o):
  01001 (9) -> '9' | 10110 (22) -> 'q' | 01000 (8) -> '8' | 11110 (30) -> 'y' | 11110 (30) -> 'y'

Result: "9q8yy" (precision 5) / "9q8yyk" (precision 6, San Francisco)
```

#### Geohash Grid Hierarchy

Each additional character narrows the grid cell:

```
Precision 1: "9"
+-----------------------------------------------+
|                                               |
|                                               |
|          Covers ~5,000 km x 5,000 km          |
|                                               |
|                                               |
+-----------------------------------------------+

Precision 2: "9q"
+-------------------+
|                   |
|  ~1,250 x 625 km |
|                   |
+-------------------+

Precision 4: "9q8y"              Precision 6: "9q8yyk"
+--------+                       +--+
| ~40 km |                       |1 | ~1.2 km x 0.6 km
| x 20km |                       +--+
+--------+

Precision 8: "9q8yykbv"
+--+
|  | ~38 m x 19 m
+--+
```

#### Precision Levels Table

| Precision | Cell Width | Cell Height | Use Case                    |
| --------- | ---------- | ----------- | --------------------------- |
| 1         | ~5,000 km  | ~5,000 km   | Continent-level             |
| 2         | ~1,250 km  | ~625 km     | Large country region        |
| 3         | ~156 km    | ~156 km     | State/Province              |
| 4         | ~39 km     | ~19.5 km    | City-level                  |
| 5         | ~4.9 km    | ~4.9 km     | District/neighborhood       |
| 6         | ~1.2 km    | ~0.6 km     | Street-level (~1 km radius) |
| 7         | ~153 m     | ~153 m      | Building block              |
| 8         | ~38 m      | ~19 m       | Individual building         |

#### Mapping Radius to Geohash Precision

```
Search radius    -> Geohash precision
  500 m          -> 6 (cell ~1.2 km)
  1 km           -> 5 (cell ~4.9 km)
  5 km           -> 5 (cell ~4.9 km)
  20 km          -> 4 (cell ~39 km)
```

#### The Boundary Problem

A critical issue: two points close together can have completely different geohashes
if they straddle a cell boundary.

```
    Geohash "9q8y"        Geohash "9q8z"
  +-----------------++-----------------+
  |                 ||                 |
  |            A *  || * B             |
  |                 ||                 |
  +-----------------++-----------------+

  Points A and B are 50 meters apart, but in different geohash cells.
  Searching only "9q8y" would miss B!
```

**Solution: Search the center cell AND all 8 neighboring cells.**

```
  +--------+--------+--------+
  | NW     | N      | NE     |
  | 9q8x   | 9q8z   | 9q90   |
  +--------+--------+--------+
  | W      | CENTER | E      |
  | 9q8v   | 9q8y   | 9q91   |
  +--------+--------+--------+
  | SW     | S      | SE     |
  | 9q8t   | 9q8w   | 9q92   |
  +--------+--------+--------+

  Query: SELECT * FROM businesses
         WHERE geohash IN ('9q8y', '9q8z', '9q8x', '9q90',
                           '9q8v', '9q91', '9q8t', '9q8w', '9q92')
         -- then post-filter by exact distance
```

#### Geohash Prefix Matching for Range Queries

All geohashes starting with the same prefix are in the same region. This property
enables efficient range queries using B-tree indexes:

```sql
-- All businesses in cells starting with "9q8y"
SELECT * FROM businesses
WHERE geohash LIKE '9q8y%'

-- Equivalent range scan (more efficient):
SELECT * FROM businesses
WHERE geohash >= '9q8y' AND geohash < '9q8z'
```

This is why geohash works brilliantly with standard databases -- it converts a 2D
spatial query into a 1D range scan on a B-tree index.

#### Geohash Implementation (Pseudocode)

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

# Example:
# encode_geohash(37.7749, -122.4194, 6) -> "9q8yyk"
```

---

### 3.2 Quadtree

#### How Quadtree Works

A quadtree recursively divides a 2D space into four quadrants. Each node either:

- Contains points (leaf node), or
- Has exactly four children (internal node)

We split a node when it exceeds a capacity threshold (e.g., 100 businesses).

```
  World (root)
  +-------------------------------------------+
  |                     |                      |
  |        NW           |         NE           |
  |    (sparse, leaf)   |   (dense, split)     |
  |                     |   +--------+------+  |
  |                     |   | NW(10) |NE(8) |  |
  |                     |   +--------+------+  |
  |                     |   | SW(95) |SE(12)|  |
  |---------------------+---+--------+------+  |
  |                     |                      |
  |        SW           |         SE           |
  |    (sparse, leaf)   |    (sparse, leaf)    |
  |                     |                      |
  +-------------------------------------------+

  Dense urban areas -> deeper tree (more splits)
  Sparse rural areas -> shallow tree (fewer splits)
```

#### Quadtree Node Structure

```
                      [Root: World]
                     /    |    |    \
                   /      |    |      \
                 /        |    |        \
    [NW: leaf]  [NE: internal]  [SW: leaf]  [SE: leaf]
     15 biz      split further    3 biz      22 biz
                /    |    |    \
              NW    NE   SW    SE
             10biz 8biz 95biz 12biz
                         |
                      (split if >100)
```

#### Building a Quadtree (Pseudocode)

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
        # Check if bounding box intersects with search circle
        closest_lat = clamp(center_lat, self.min_lat, self.max_lat)
        closest_lng = clamp(center_lng, self.min_lng, self.max_lng)
        return haversine(center_lat, center_lng, closest_lat, closest_lng) <= radius

class QuadTreeNode:
    MAX_CAPACITY = 100

    def __init__(self, boundary):
        self.boundary = boundary
        self.points = []        # business locations
        self.children = None    # [NW, NE, SW, SE] or None
        self.is_leaf = True

    def insert(self, point):
        if not self.boundary.contains(point):
            return False

        if self.is_leaf:
            self.points.append(point)
            if len(self.points) > self.MAX_CAPACITY:
                self._subdivide()
            return True

        # Internal node: delegate to children
        for child in self.children:
            if child.insert(point):
                return True
        return False

    def _subdivide(self):
        mid_lat = (self.boundary.min_lat + self.boundary.max_lat) / 2
        mid_lng = (self.boundary.min_lng + self.boundary.max_lng) / 2
        b = self.boundary

        self.children = [
            QuadTreeNode(BoundingBox(mid_lat, b.max_lat, b.min_lng, mid_lng)),  # NW
            QuadTreeNode(BoundingBox(mid_lat, b.max_lat, mid_lng, b.max_lng)),  # NE
            QuadTreeNode(BoundingBox(b.min_lat, mid_lat, b.min_lng, mid_lng)),  # SW
            QuadTreeNode(BoundingBox(b.min_lat, mid_lat, mid_lng, b.max_lng)),  # SE
        ]
        self.is_leaf = False

        # Redistribute points to children
        for point in self.points:
            for child in self.children:
                if child.insert(point):
                    break
        self.points = []

    def query_range(self, center_lat, center_lng, radius):
        """Find all points within radius of center."""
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

#### Memory Estimation for Quadtree

```
200M businesses, max 100 per leaf node:

Leaf nodes:  ~200M / 100 = 2M leaf nodes
Internal nodes: ~2M / 3 = ~670K  (each internal has 4 children)
Total nodes: ~2.67M

Per leaf node:
  - Boundary: 4 floats * 8 bytes = 32 bytes
  - Points array: 100 * (8+8+8) bytes = 2,400 bytes (lat, lng, id)
  - Overhead: ~50 bytes
  Total: ~2,500 bytes

Per internal node:
  - Boundary: 32 bytes
  - 4 child pointers: 32 bytes
  - Overhead: ~50 bytes
  Total: ~114 bytes

Total memory:
  Leaf:     2M * 2,500 B = 5.0 GB
  Internal: 670K * 114 B = 76.4 MB
  Total:    ~5.1 GB

This fits comfortably in a single server's RAM (64-128 GB typical).
```

#### Dynamic vs Static Quadtree

| Aspect     | Static Quadtree          | Dynamic Quadtree          |
| ---------- | ------------------------ | ------------------------- |
| Build time | Batch (offline)          | Incremental (online)      |
| Updates    | Requires full rebuild    | Insert/delete in O(log n) |
| Balance    | Optimal at build time    | May become unbalanced     |
| Use case   | Rarely changing data     | Frequently changing data  |
| Our choice | **Preferred** (200M biz, | Use for moving objects    |
|            | infrequent updates)      | like Uber drivers         |

---

### 3.3 S2 Geometry (Google's Approach)

#### Hilbert Curve Mapping

S2 Geometry, developed by Google, projects Earth's surface onto a cube and then uses
a **Hilbert space-filling curve** to map 2D regions to 1D intervals.

```
  Hilbert Curve (Level 3):

  +--+  +--+  +--+--+
  |  |  |  |  |     |
  +  +--+  +  +  +--+
  |        |  |  |
  +--+  +--+  +--+  +
     |  |        |  |
  +--+  +--+--+--+  +
  |                  |
  +--+--+--+--+--+--+

  Key insight: Points close on the curve are close in 2D space.
  (Unlike Z-order / Morton code which has discontinuities)
```

#### S2 Cells and Levels

S2 divides the Earth into a hierarchy of cells:

```
Level 0:  6 face cells (cube projection)
Level 1:  24 cells
Level 2:  96 cells
...
Level 12: ~1.3 km^2 per cell (good for city-level search)
Level 14: ~80,000 m^2 per cell
Level 16: ~5,000 m^2 per cell
...
Level 30: ~1 cm^2 per cell (maximum resolution)

Cell ID is a 64-bit integer -> efficient storage and comparison
```

#### Why S2 is Powerful

1. **Variable-size covering**: S2 can cover any arbitrary shape with a set of cells
   at different levels, minimizing over-fetch.

```
  Search radius: circle around user

  Geohash approach:          S2 approach:
  (fixed-size grid)          (variable-size cells)

  +---+---+---+              +---+---+
  |   | X |   |              | L | L |
  +---+---+---+              +---+---+---+
  | X |*U*| X |              | L |*S*|*S*| S |
  +---+---+---+              +---+*S*|*S*|---+
  |   | X |   |              | L | L |
  +---+---+---+              +---+---+

  Geohash: 9 fixed cells     S2: Mixed sizes, tighter fit
  More over-fetch             Less over-fetch
```

2. **No boundary discontinuities** at poles or the antimeridian.
3. **Containment and intersection** are O(1) operations on cell IDs.
4. **Used by Google Maps**, Google S2 library is open source.

---

### 3.4 R-tree

#### Bounding Rectangle Approach

R-tree organizes spatial data using **minimum bounding rectangles (MBRs)**.
Internal nodes store MBRs that bound their children. Leaf nodes contain actual
data entries.

```
  R-tree structure:

                     [Root MBR]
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

#### When to Use R-tree

| Scenario                            | Best Index          |
| ----------------------------------- | ------------------- |
| Rectangular region queries          | **R-tree**          |
| Point-in-polygon queries            | R-tree or S2        |
| Radius search (our use case)        | Geohash or S2       |
| Spatial joins (overlapping regions) | **R-tree**          |
| Database with PostGIS               | R-tree (GiST)       |
| In-memory distributed system        | Geohash or Quadtree |

R-trees excel in PostGIS (PostgreSQL + GIS extension) and are the default spatial
index in most relational databases. For custom in-memory systems, geohash or
quadtree is simpler to implement and shard.

---

### 3.5 Comparison Table

| Feature            | Geohash          | Quadtree         | S2 Geometry         | R-tree             |
| ------------------ | ---------------- | ---------------- | ------------------- | ------------------ |
| **Type**           | Space-filling    | Tree (in-memory) | Space-filling       | Balanced tree      |
|                    | curve + hash     |                  | curve (Hilbert)     |                    |
| **Dimension**      | 2D -> 1D string  | 2D subdivision   | Sphere -> 1D int    | nD bounding rects  |
| **Storage**        | String column    | In-memory tree   | 64-bit integer      | Disk-based tree    |
| **DB friendly**    | Very (B-tree)    | No (custom)      | Yes (integer range) | Yes (GiST/R\*)     |
| **Precision**      | Fixed per level  | Adaptive         | Adaptive            | Adaptive           |
| **Boundary issue** | Yes (need 8      | No (tree handles | No (Hilbert curve   | No (MBR overlap)   |
|                    | neighbors)       | naturally)       | continuity)         |                    |
| **Update cost**    | O(1) re-hash     | O(log n) or      | O(1) re-compute     | O(log n) rebalance |
|                    |                  | full rebuild     |                     |                    |
| **Sharding**       | Easy (prefix)    | Hard             | Easy (cell range)   | Hard               |
| **Complexity**     | Simple           | Medium           | Complex             | Medium             |
| **Used by**        | Redis, Elastic   | Custom (Uber)    | Google Maps         | PostGIS, MongoDB   |
| **Best for**       | Simple proximity | Dense/sparse     | Global-scale        | Polygon/region     |
|                    | search           | adaptive needs   | variable coverage   | queries            |

**Recommendation for this system: Geohash** -- simplest, works with standard databases,
easy to shard, and sufficient for radius-based search. Use S2 for Google-scale global
coverage needs.

---

## 4. High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 816" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-0-0-title 12-proximity-service-0-0-desc">
        <title id="12-proximity-service-0-0-title">High-Level Architecture</title>
        <desc id="12-proximity-service-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Clients (Mobile / Web), CDN / API Gateway + Auth, Location-Based Service (LBS) (Read-only, high QPS, stateless), Business Service (CRU</desc>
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

### Architecture Principles

```
+----------------------------------------------------------------------+
|                         KEY DESIGN DECISIONS                         |
+----------------------------------------------------------------------+
|                                                                      |
|  1. SEPARATE READ AND WRITE PATHS                                    |
|     - LBS handles searches (high QPS, read-only)                     |
|     - Business Service handles CRUD (low QPS, writes)                |
|     - Scale independently                                            |
|                                                                      |
|  2. LBS IS STATELESS                                                 |
|     - Easy to horizontally scale                                     |
|     - Load balancer distributes evenly                               |
|     - Geospatial index loaded into each LBS server's memory          |
|       OR shared via Redis cluster                                    |
|                                                                      |
|  3. GEOSPATIAL INDEX IN MEMORY                                       |
|     - 10 GB index fits in RAM                                        |
|     - Sub-millisecond lookup                                         |
|     - Replicated across LBS nodes                                    |
|                                                                      |
|  4. EVENTUAL CONSISTENCY FOR BUSINESS DATA                           |
|     - New business takes minutes to appear in search                 |
|     - Acceptable for this use case                                   |
|                                                                      |
+----------------------------------------------------------------------+
```

---

## 5. Data Model

### 5.1 Business Table (Primary Database)

```sql
CREATE TABLE businesses (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    lat             DECIMAL(10, 7) NOT NULL,
    lng             DECIMAL(10, 7) NOT NULL,
    geohash         VARCHAR(12) NOT NULL,        -- precomputed geohash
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

### 5.2 Geospatial Index Structure

**Option A: Geohash in MySQL/PostgreSQL (Simple)**

The `geohash` column with a B-tree index supports prefix range scans:

```sql
-- Find businesses in geohash cell and neighbors
SELECT id, name, lat, lng, rating
FROM businesses
WHERE geohash LIKE '9q8yy%'
   OR geohash LIKE '9q8yz%'
   OR geohash LIKE '9q8yx%'
   -- ... (8 neighbors)
AND is_active = TRUE
AND category_id = 42;
```

**Option B: Redis Geospatial Index (High Performance)**

```
GEOADD businesses:restaurant -122.4194 37.7749 "biz_abc123"
GEOADD businesses:restaurant -122.4089 37.7837 "biz_def456"

GEORADIUS businesses:restaurant -122.4194 37.7749 5 km
  COUNT 20 ASC
```

**Option C: In-Memory Geohash HashMap (Custom)**

```
HashMap<String, List<BusinessId>>:
  "9q8yyk" -> [biz_001, biz_002, biz_045, ...]
  "9q8yym" -> [biz_003, biz_017, ...]
  "9q8yys" -> [biz_008, biz_023, biz_099, ...]
```

### 5.3 Supporting Tables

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

### 5.4 Why Both SQL and Geospatial Index?

```
+-------------------------------------------+-------------------------------------------+
|        SQL Database (MySQL/Postgres)      |      Geospatial Index (Redis/Memory)      |
+-------------------------------------------+-------------------------------------------+
| Source of truth for business data         | Optimized for spatial queries              |
| Complex queries (joins, aggregations)     | Sub-millisecond proximity lookup           |
| ACID transactions for writes             | Eventually consistent copy                 |
| Rich business details                    | Minimal data (id, lat, lng, geohash)       |
| Reviews, photos, hours                   | Fits entirely in memory                    |
| Low QPS (writes)                         | High QPS (reads)                           |
+-------------------------------------------+-------------------------------------------+

Flow: SQL DB --(async sync)--> Geospatial Index
      (write path)              (read path)
```

---

## 6. Detailed Design

### 6.1 Read Path (Search Flow)

```html preview title="1 Read Path (Search Flow)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Read Path (Search Flow)</title>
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
    <h1>1 Read Path (Search Flow)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 688" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-1-1-title 12-proximity-service-1-1-desc">
        <title id="12-proximity-service-1-1-title">1 Read Path (Search Flow)</title>
        <desc id="12-proximity-service-1-1-desc">Sequence diagram for 6.1 Read Path (Search Flow) illustrating relationships across Client, LBS, Geo Index, Cache and 1 related components.</desc>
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

#### Step-by-Step Breakdown

**Step 1: Convert Radius to Geohash Precision**

```python
def radius_to_precision(radius_meters):
    """Map search radius to optimal geohash precision."""
    if radius_meters <= 50:
        return 8    # ~38m cells
    elif radius_meters <= 400:
        return 7    # ~153m cells
    elif radius_meters <= 2000:
        return 6    # ~1.2km cells
    elif radius_meters <= 10000:
        return 5    # ~4.9km cells
    elif radius_meters <= 50000:
        return 4    # ~39km cells
    else:
        return 3    # ~156km cells
```

**Step 2: Compute Center + Neighbor Geohashes**

```python
def get_search_geohashes(lat, lng, radius_meters):
    precision = radius_to_precision(radius_meters)
    center_hash = encode_geohash(lat, lng, precision)
    neighbors = get_8_neighbors(center_hash)  # library function
    return [center_hash] + neighbors  # 9 geohash cells total
```

**Step 3: Query and Post-Filter**

```python
def search_nearby(lat, lng, radius_meters, category=None):
    geohashes = get_search_geohashes(lat, lng, radius_meters)

    # Fetch candidate businesses from geospatial index
    candidates = []
    for gh in geohashes:
        business_ids = geo_index.get_businesses_by_geohash(gh)
        candidates.extend(business_ids)

    # Post-filter by exact distance (haversine formula)
    results = []
    for biz_id in candidates:
        biz = cache.get(biz_id) or db.get(biz_id)
        distance = haversine(lat, lng, biz.lat, biz.lng)
        if distance <= radius_meters:
            if category is None or biz.category == category:
                results.append((biz, distance))

    return results
```

**Step 4: Haversine Distance Formula**

```python
import math

def haversine(lat1, lng1, lat2, lng2):
    """Calculate distance between two points on Earth in meters."""
    R = 6_371_000  # Earth radius in meters

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (math.sin(delta_phi / 2) ** 2 +
         math.cos(phi1) * math.cos(phi2) *
         math.sin(delta_lambda / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c  # distance in meters
```

**Step 5: Rank Results**

```python
def rank_results(results, sort_by='relevance'):
    if sort_by == 'distance':
        return sorted(results, key=lambda x: x[1])  # (biz, distance)

    if sort_by == 'rating':
        return sorted(results, key=lambda x: -x[0].rating)

    # Default: relevance score (weighted combination)
    def relevance_score(biz, distance):
        distance_score = 1.0 / (1.0 + distance / 1000)   # decay with distance
        rating_score = biz.rating / 5.0                    # normalized 0-1
        popularity_score = min(biz.review_count / 1000, 1) # cap at 1000 reviews
        recency_score = recency_factor(biz.updated_at)     # freshness

        return (0.35 * distance_score +
                0.30 * rating_score +
                0.20 * popularity_score +
                0.15 * recency_score)

    return sorted(results, key=lambda x: -relevance_score(x[0], x[1]))
```

### 6.2 Write Path (Business CRUD)

```html preview title="2 Write Path (Business CRUD)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Write Path (Business CRUD)</title>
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
    <h1>2 Write Path (Business CRUD)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1076 628" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-2-2-title 12-proximity-service-2-2-desc">
        <title id="12-proximity-service-2-2-title">2 Write Path (Business CRUD)</title>
        <desc id="12-proximity-service-2-2-desc">Sequence diagram for 6.2 Write Path (Business CRUD) illustrating relationships across Owner, API Gateway, Business Service, Database and 1 related components.</desc>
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

#### Index Rebuild Strategy

```
+------------------------------------------------------------------+
|                  INDEX UPDATE STRATEGIES                          |
+------------------------------------------------------------------+
|                                                                  |
|  Option 1: Real-Time (Event-Driven)                              |
|  - Business write -> Kafka event -> Index updater                |
|  - Latency: seconds                                              |
|  - Complexity: medium                                            |
|  - Use when: near real-time freshness is needed                  |
|                                                                  |
|  Option 2: Periodic Batch Rebuild                                |
|  - Cron job rebuilds index from DB every N minutes               |
|  - Latency: minutes                                              |
|  - Complexity: low                                               |
|  - Use when: data changes infrequently (our case!)               |
|                                                                  |
|  Option 3: Hybrid                                                |
|  - Periodic full rebuild + real-time delta updates               |
|  - Best of both worlds                                           |
|  - Complexity: high                                              |
|  - Use when: large scale with mixed update patterns              |
|                                                                  |
|  RECOMMENDATION: Option 1 (real-time events via Kafka)           |
|  - Simple consumer updates geohash index                         |
|  - Propagation delay < 5 seconds                                 |
|  - Full rebuild as fallback (daily)                              |
|                                                                  |
+------------------------------------------------------------------+
```

### 6.3 Ranking

#### Multi-Factor Ranking System

```html preview title="Multi-Factor Ranking System"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Multi-Factor Ranking System</title>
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
    <h1>Multi-Factor Ranking System</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 928" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-3-3-title 12-proximity-service-3-3-desc">
        <title id="12-proximity-service-3-3-title">Multi-Factor Ranking System</title>
        <desc id="12-proximity-service-3-3-desc">Architecture diagram for Multi-Factor Ranking System illustrating relationships across Raw Candidates (from geo index), Distance Filter (Exact Haversine within radius), Scoring Engine, Distance Score (35%) 1 / (1 + d/100</desc>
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

## 7. Caching Strategy

### 7.1 Cache Architecture

```
                  +-------------------------------------------+
                  |              CACHING LAYERS                |
                  +-------------------------------------------+
                  |                                           |
                  |  Layer 1: CDN / Edge Cache                |
                  |  - Static assets (photos, icons)          |
                  |  - Popular search results (by region)     |
                  |  - TTL: 5 minutes                         |
                  |                                           |
                  |  Layer 2: Application Cache (Redis)       |
                  |  - Business details by ID                 |
                  |  - Search results by geohash+category     |
                  |  - TTL: 15-60 minutes                     |
                  |                                           |
                  |  Layer 3: Geospatial Index (In-Memory)    |
                  |  - Geohash -> business ID mapping         |
                  |  - Updated via event stream               |
                  |  - Always in memory (not really "cache")  |
                  |                                           |
                  +-------------------------------------------+
```

### 7.2 Cache Key Design

```
Business detail cache:
  Key:   "biz:{business_id}"
  Value: JSON blob of business details
  TTL:   60 minutes
  Example: "biz:abc123" -> {"name": "Joe's Pizza", ...}

Search result cache:
  Key:   "search:{geohash}:{category}:{sort}"
  Value: List of business IDs (pre-sorted)
  TTL:   15 minutes
  Example: "search:9q8yyk:restaurant:distance" -> [id1, id2, id3, ...]

Geohash cell cache:
  Key:   "geo:{geohash_prefix}"
  Value: Set of business IDs in this cell
  TTL:   None (event-driven invalidation)
  Example: "geo:9q8yyk" -> {id1, id2, id3, ...}
```

### 7.3 Cache Invalidation

```html preview title="3 Cache Invalidation"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 Cache Invalidation</title>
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
    <h1>3 Cache Invalidation</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-4-4-title 12-proximity-service-4-4-desc">
        <title id="12-proximity-service-4-4-title">3 Cache Invalidation</title>
        <desc id="12-proximity-service-4-4-desc">Architecture diagram for 7.3 Cache Invalidation illustrating relationships across Business Updated, Publish event to Kafka, Invalidate biz:{id} cache key, Update geo index entry (re-geohash if location changed) and 1 rel</desc>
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

### 7.4 Redis Geospatial Commands

Redis natively supports geospatial indexing, which can serve as both the
geo index and cache:

```redis
-- Add businesses with coordinates
GEOADD businesses -122.4194 37.7749 "biz_001"
GEOADD businesses -122.4089 37.7837 "biz_002"
GEOADD businesses -122.3940 37.7895 "biz_003"

-- Find businesses within 5 km of a point
GEOSEARCH businesses FROMLONLAT -122.4194 37.7749 BYRADIUS 5 km
  ASC COUNT 20
-- Returns: ["biz_001", "biz_002", "biz_003"]

-- Get distance between two businesses
GEODIST businesses "biz_001" "biz_002" km
-- Returns: "1.2345"

-- Get geohash of a business
GEOHASH businesses "biz_001"
-- Returns: ["9q8yyk0000"]

-- Category-specific indexes
GEOADD biz:restaurant -122.4194 37.7749 "biz_001"
GEOADD biz:hotel      -122.4089 37.7837 "biz_002"

-- Search by category
GEOSEARCH biz:restaurant FROMLONLAT -122.4194 37.7749 BYRADIUS 2 km ASC
```

---

## 8. Scaling

### 8.1 Database Sharding

```
Strategy: Shard by geohash prefix (first 2-3 characters)

  Shard 1: geohash 00-3f  (North America West)
  Shard 2: geohash 40-7f  (North America East + South America)
  Shard 3: geohash 80-bf  (Europe + Africa)
  Shard 4: geohash c0-ff  (Asia + Oceania)

  +----------+    +----------+    +----------+    +----------+
  | Shard 1  |    | Shard 2  |    | Shard 3  |    | Shard 4  |
  | NA West  |    | NA East  |    | EU + AF  |    | Asia     |
  | 50M biz  |    | 30M biz  |    | 60M biz  |    | 60M biz  |
  +----------+    +----------+    +----------+    +----------+

  Problem: Uneven distribution (Manhattan vs Sahara Desert)
  Solution: Virtual shards + consistent hashing on geohash prefix
```

### 8.2 Handling Dense vs Sparse Areas

```
  Manhattan (dense):                Rural Montana (sparse):

  Geohash "dr5ru" has 50,000       Geohash "c80" has 5
  businesses in one cell            businesses in entire region

  Solution:                         Solution:
  - Use higher precision (7-8)      - Use lower precision (3-4)
  - More index entries              - Fewer index entries
  - Might need sub-sharding         - Single query covers area

  Adaptive precision algorithm:

  def get_adaptive_precision(lat, lng, base_precision):
      count = estimate_density(lat, lng, base_precision)
      if count > 10000:
          return base_precision + 1  # more precise for dense areas
      elif count < 10:
          return base_precision - 1  # less precise for sparse areas
      return base_precision
```

### 8.3 Read Replica Architecture

```
                     +------------------+
                     |   Primary DB     |
                     |   (Writes only)  |
                     +--------+---------+
                              |
                   Replication|Stream
                              |
            +-----------------+-----------------+
            |                 |                 |
            v                 v                 v
   +--------+------+  +------+--------+  +-----+---------+
   | Read Replica 1|  | Read Replica 2|  | Read Replica 3|
   | (LBS queries) |  | (LBS queries) |  | (Analytics)   |
   +---------------+  +---------------+  +---------------+

   - LBS reads from replicas (no impact on write performance)
   - Replication lag < 1 second (acceptable for our consistency model)
   - Analytics replica for reporting (isolated from production reads)
```

### 8.4 Geospatial Index Scaling

```
  Option A: Replicated (our choice for 200M businesses)

  +----------+    +----------+    +----------+
  | LBS-1    |    | LBS-2    |    | LBS-3    |
  | +------+ |    | +------+ |    | +------+ |
  | |Index | |    | |Index | |    | |Index | |
  | |Copy 1| |    | |Copy 2| |    | |Copy 3| |
  | +------+ |    | +------+ |    | +------+ |
  +----------+    +----------+    +----------+

  Each LBS has full copy of index (~5-10 GB)
  Updated independently via Kafka consumer


  Option B: Sharded Redis Cluster (for larger scale)

  +--------------------+
  | Redis Cluster      |
  | +------+ +------+  |
  | |Shard1| |Shard2|  |
  | |geo:0*| |geo:4*|  |
  | +------+ +------+  |
  | +------+ +------+  |
  | |Shard3| |Shard4|  |
  | |geo:8*| |geo:c*|  |
  | +------+ +------+  |
  +--------------------+

  Sharded by geohash prefix
  Each shard handles a geographic region
```

### 8.5 Load Balancing Considerations

```
  Approach 1: Round Robin (simple, ignores locality)

  Approach 2: Geo-Aware Routing (optimal)

  User in NYC -----> LBS instance in us-east-1
  User in Tokyo ---> LBS instance in ap-northeast-1
  User in London --> LBS instance in eu-west-1

  Benefits:
  - Lower latency (closer servers)
  - Cache locality (same region users share cache)
  - Reduced cross-region data transfer
```

---

## 9. Real-time Location Updates

### 9.1 Static vs Moving Businesses

```
  Static businesses (99%):        Moving businesses (1%):
  - Restaurants                   - Food trucks
  - Hotels                        - Pop-up shops
  - Gas stations                  - Delivery vehicles (Uber, DoorDash)
  - Hospitals                     - Mobile vendors

  Static: update geohash on rare location edits
  Moving: continuous location stream at high frequency
```

### 9.2 Real-Time Location Pipeline (Moving Objects)

```
  Food Truck           Location Service          Stream            Index
  GPS Device           (WebSocket)              Processor          Updater
      |                     |                      |                  |
      | lat/lng every 5s    |                      |                  |
      |-------------------->|                      |                  |
      |                     | Publish to Kafka     |                  |
      |                     |--------------------->|                  |
      |                     |                      |                  |
      |                     |                 [Compute new geohash]   |
      |                     |                 [Compare with old]      |
      |                     |                      |                  |
      |                     |                 [If geohash changed:]   |
      |                     |                      |  Update index    |
      |                     |                      |----------------->|
      |                     |                      |                  |
      |                     |                 [If geohash same:]      |
      |                     |                      |  No-op (skip)    |
      |                     |                      |                  |

  Optimization: Only update index when geohash cell changes.
  A truck moving within the same geohash cell needs no index update.

  Example: At precision 6, a cell is ~1.2 km wide.
  A food truck moving slowly may stay in the same cell for 10+ minutes.
```

### 9.3 Geofencing

```
  Define a geographic boundary and trigger events when
  objects enter or leave.

  +-------------------------------------------+
  |                                           |
  |     Delivery Zone (Polygon)               |
  |                                           |
  |        +----+                             |
  |        |    |  <-- Restaurant             |
  |        +----+                             |
  |                    * <-- Driver enters     |
  |                         TRIGGER: "Driver   |
  |                         near restaurant"   |
  |                                           |
  +-------------------------------------------+

  Implementation with geohash:
  1. Pre-compute geohashes that overlap with the geofence polygon
  2. When an object's geohash matches any of those cells, do fine-grained
     point-in-polygon check
  3. If inside polygon, trigger the geofence event

  Use case: Send push notification when user is near a business
```

---

## 10. Deployment Architecture

### 10.1 Multi-Region Deployment

```html preview title="1 Multi-Region Deployment"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Multi-Region Deployment</title>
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
    <h1>1 Multi-Region Deployment</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 976 1112" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-5-5-title 12-proximity-service-5-5-desc">
        <title id="12-proximity-service-5-5-title">1 Multi-Region Deployment</title>
        <desc id="12-proximity-service-5-5-desc">Architecture diagram for 10.1 Multi-Region Deployment illustrating relationships across Global DNS (GeoDNS routing), US Region (us-east-1), EU Region (eu-west-1), APAC Region (ap-northeast-1) and 10 related components.</desc>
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

### 10.2 Edge Caching for Popular Locations

```
  Popular location detection:

  1. Track search query frequency by geohash cell
  2. Identify "hot" cells (Times Square, Shibuya, etc.)
  3. Pre-warm edge caches for hot cells

  Cache warming pipeline:

  Analytics      Hot Cell         CDN Edge
  System         Detector         Nodes
     |               |               |
     | Query logs    |               |
     |-------------->|               |
     |               |               |
     |          [Identify top 1%     |
     |           geohash cells by    |
     |           query volume]       |
     |               |               |
     |               | Push results  |
     |               | to edge cache |
     |               |-------------->|
     |               |               |
     |               |          [Cache search
     |               |           results for
     |               |           hot cells at
     |               |           edge PoPs]
     |               |               |

  Result: Searches in Times Square served from edge (< 50ms)
  instead of hitting LBS backend (< 200ms)
```

---

## 11. Putting It All Together -- End-to-End Example

### User searches "pizza near me" in San Francisco

```
Step 1: Client sends request
  GET /v1/search/nearby?lat=37.7749&lng=-122.4194&radius=2000&category=restaurant

Step 2: API Gateway authenticates, rate-limits, routes to LBS

Step 3: LBS computes geohashes
  Center: encode(37.7749, -122.4194, precision=6) -> "9q8yyk"
  Neighbors: ["9q8yym", "9q8yyh", "9q8yys", "9q8yye",
              "9q8yy7", "9q8yyt", "9q8yyj", "9q8yyn"]

Step 4: Query geospatial index
  For each of 9 geohashes, get business IDs:
  "9q8yyk" -> [biz_001, biz_045, biz_089, ...]
  "9q8yym" -> [biz_003, biz_067, ...]
  ... total candidates: 340 businesses

Step 5: Post-filter by exact distance
  For each candidate, compute haversine distance.
  Keep only those within 2000m.
  Result: 187 businesses within radius.

Step 6: Apply category filter
  Filter to restaurants only.
  Result: 89 restaurants.

Step 7: Fetch business details from cache/DB
  Batch fetch: MGET biz:biz_001 biz:biz_045 ...
  Cache hits: 72 / 89 (81% hit rate)
  Remaining 17: query read replica, then populate cache.

Step 8: Rank results
  Sort by relevance score = 0.35*distance + 0.30*rating + 0.20*popularity + 0.15*recency
  Top result: "Joe's Pizza" (distance=234m, rating=4.5, 1203 reviews)

Step 9: Paginate and return
  Return top 20 results (page 1 of 5).
  Total latency: ~80ms (well under 200ms SLA).
```

---

## 12. Common Interview Follow-ups

### Q1: How to handle "search as I move" (real-time updates)?

```
Approach: Client-side debouncing + server streaming

1. Client sends location updates every 3-5 seconds
2. Debounce: Only trigger search if user moved > 100m from last search center
3. Server-sent events (SSE) or WebSocket for streaming results

Client-side pseudocode:
  let lastSearchCenter = null

  onLocationUpdate(newLocation) {
    if (!lastSearchCenter ||
        distance(lastSearchCenter, newLocation) > 100) {
      lastSearchCenter = newLocation
      fetchNearbyResults(newLocation)
    }
  }

Optimization: Incremental diff
  - Server tracks user's last result set
  - Only send delta (added/removed businesses) instead of full results
  - Reduces bandwidth significantly for small movements
```

### Q2: How to implement "businesses within driving distance" (not straight line)?

```
Problem: Haversine gives straight-line distance, not driving distance.
         A business 1 km away by air might be 5 km by road.

Solution layers:

Layer 1: Quick filter with haversine (generous radius)
  - Search with 2x the desired driving distance as haversine radius
  - This gives a superset of candidates

Layer 2: Driving distance calculation
  - For each candidate, call a routing engine (OSRM, Google Directions)
  - Get actual driving distance and estimated travel time
  - Filter by actual driving distance/time

Layer 3: Caching driving distances
  - Cache (origin_geohash, dest_geohash) -> driving_distance
  - At geohash precision 7 (~153m), cache is very reusable

  +----------+                +------------+
  | Candidate| -- haversine   | Routing    |
  | Filter   |   < 2x radius  | Engine     |
  | (fast)   |--------------->| (OSRM)     |
  | 500 biz  |                | Drive dist |
  +----------+                +-----+------+
                                    |
                              +-----+------+
                              | 180 biz    |
                              | within 10  |
                              | min drive  |
                              +------------+
```

### Q3: How to handle different zoom levels on a map?

```
Zoom level directly maps to geohash precision:

  Zoom 3-5  (continent)  -> Geohash precision 1-2 (show clusters)
  Zoom 6-8  (country)    -> Geohash precision 3   (show regions)
  Zoom 9-11 (city)       -> Geohash precision 4   (show neighborhoods)
  Zoom 12-14 (district)  -> Geohash precision 5-6 (show individual pins)
  Zoom 15+  (street)     -> Geohash precision 7+  (show all details)

Clustering strategy:
  At low zoom levels, aggregate businesses into clusters:

  Zoom 5 (viewing California):
  +---------------------------+
  |                           |
  |   [San Francisco: 45K]   |
  |                           |
  |        [San Jose: 28K]   |
  |                           |
  |   [Los Angeles: 72K]     |
  |                           |
  +---------------------------+

  Zoom 12 (viewing a neighborhood):
  +---------------------------+
  |  * Pizza Place            |
  |        * Coffee Shop      |
  |     * Bookstore           |
  |  * Gym                    |
  |            * Bank         |
  +---------------------------+

Pre-computed cluster counts:
  - For each geohash at each precision level, store business count
  - "9q" -> 145,000 businesses (precision 2)
  - "9q8" -> 23,000 businesses (precision 3)
  - "9q8y" -> 3,200 businesses (precision 4)
```

### Q4: How to implement business recommendations?

```html preview title="Q4: How to implement business recommendations?"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Q4: How to implement business recommendations?</title>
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
    <h1>Q4: How to implement business recommendations?</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-proximity-service-6-6-title 12-proximity-service-6-6-desc">
        <title id="12-proximity-service-6-6-title">Q4: How to implement business recommendations?</title>
        <desc id="12-proximity-service-6-6-desc">Architecture diagram for Q4: How to implement business recommendations? illustrating relationships across User Profile - Past searches &amp; visits - Ratings given &amp; Categories, Collaborative Filtering 'Users like you also l</desc>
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

### Q5: How to handle location accuracy issues?

```
  Problem: GPS accuracy varies from 3m (open sky) to 100m+ (urban canyon)

  Solutions:

  1. Expand search radius by accuracy margin
     effective_radius = user_radius + gps_accuracy
     If user wants 1km and GPS accuracy is 50m:
     Search with 1050m radius

  2. Location smoothing (for moving users)
     - Kalman filter to smooth noisy GPS readings
     - Reject sudden jumps (> 100 km/h movement speed)
     - Use Wi-Fi / cell tower triangulation as fallback

  3. Snap to known location
     - If user is at a known place (office, home), use that coordinate
     - More accurate than raw GPS in many cases

  4. Client-side accuracy reporting
     - Mobile OS provides accuracy estimate with each reading
     - API accepts optional "accuracy" parameter
     - Server adjusts search strategy accordingly

     GET /v1/search/nearby?lat=37.7749&lng=-122.4194
         &radius=2000&accuracy=50
```

### Q6: How does Uber find nearby drivers (moving objects)?

```
  Key difference from static businesses: drivers move constantly.

  Architecture:

  1. Driver location ingestion (high write throughput)
     - 1M active drivers sending GPS every 3 seconds
     - ~333K writes/second to location service
     - Use Kafka for ingestion buffering

  2. In-memory spatial index (NOT database)
     - Quadtree or geohash in-memory (updates are cheap)
     - Partition by city/region
     - Each partition server handles one geographic area

  3. Matching flow:
     Rider request -> Find geohash cell -> Get drivers in cell + neighbors
     -> Filter by distance -> Filter by availability
     -> Rank by ETA -> Dispatch to best driver

  4. Key optimizations:
     - S2 cells for variable-size covering (small cells in city, large in suburbs)
     - Ring buffer per driver (last 30 seconds of locations)
     - Skip index update if driver hasn't crossed cell boundary
     - Predictive positioning (where will driver be in 2 min?)

  Scale comparison:
  +------------------+------------------+------------------+
  |                  | Yelp (static)    | Uber (moving)    |
  +------------------+------------------+------------------+
  | Objects          | 200M businesses  | 5M drivers       |
  | Update frequency | Rarely           | Every 3 seconds  |
  | Index updates/s  | ~1/s             | ~500K/s          |
  | Search QPS       | ~30K/s           | ~10K/s           |
  | Index type       | Geohash (DB)     | Quadtree (RAM)   |
  | Consistency      | Eventually       | Real-time        |
  +------------------+------------------+------------------+
```

---

## 13. Summary -- Key Takeaways for Interviews

```
+------------------------------------------------------------------------+
|                     INTERVIEW CHEAT SHEET                               |
+------------------------------------------------------------------------+
|                                                                        |
|  1. ALGORITHM CHOICE                                                   |
|     - Geohash: simplest, DB-friendly, use for most interviews          |
|     - Quadtree: adaptive density, good for in-memory index             |
|     - S2: Google-scale, variable-size cells, mention for bonus points  |
|     - R-tree: PostGIS default, polygon queries                         |
|                                                                        |
|  2. CORE INSIGHT: 2D spatial query -> 1D range scan                    |
|     Geohash converts (lat, lng) to a sortable string.                  |
|     All businesses in a geohash cell share a common prefix.            |
|     Standard B-tree index handles prefix range scans efficiently.      |
|                                                                        |
|  3. ARCHITECTURE PATTERN                                               |
|     - Separate read (LBS) and write (Business Service) paths           |
|     - Geospatial index fits in memory (10 GB for 200M businesses)      |
|     - Eventual consistency is acceptable                               |
|     - Event-driven index updates via Kafka                             |
|                                                                        |
|  4. THE BOUNDARY PROBLEM                                               |
|     Always mention: search center cell + 8 neighbors.                  |
|     Always mention: post-filter with haversine for exact distance.     |
|                                                                        |
|  5. CACHING WINS                                                       |
|     - Spatial locality: users in same area hit same cache keys         |
|     - Cache by geohash prefix + category                               |
|     - Redis GEOSEARCH for combined cache + geo-index                   |
|                                                                        |
|  6. SCALING STRATEGY                                                   |
|     - Shard database by geohash prefix (geographic partitioning)       |
|     - Replicate full geo index to each LBS server                      |
|     - Multi-region deployment with GeoDNS routing                      |
|     - Adaptive precision for dense vs sparse areas                     |
|                                                                        |
|  7. NUMBERS TO REMEMBER                                                |
|     - 200M businesses * 50 bytes = 10 GB index (fits in RAM)           |
|     - Geohash precision 6 ~ 1.2 km cell (good for ~1 km radius)       |
|     - 9 geohash cells to search (center + 8 neighbors)                |
|     - Post-filter candidates with haversine formula                    |
|     - Target: < 200ms p99 latency                                     |
|                                                                        |
+------------------------------------------------------------------------+
```

---

## References

- _System Design Interview_ by Alex Xu, Chapter 13: Design a Proximity Service
- Google S2 Geometry Library: https://s2geometry.io/
- Redis Geospatial Commands: https://redis.io/docs/data-types/geospatial/
- Geohash Explorer: https://geohash.softeng.co/
- Uber H3 Hexagonal Hierarchical Spatial Index: https://h3geo.org/
- PostGIS Documentation: https://postgis.net/documentation/
