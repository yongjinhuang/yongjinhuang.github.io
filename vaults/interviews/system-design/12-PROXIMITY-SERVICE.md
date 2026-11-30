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

```mermaid
flowchart TD
    Clients["Clients (Mobile / Web)"] --> GW["CDN / API Gateway + Auth"]
    GW --> LBS["Location-Based Service (LBS)<br/>(Read-only, high QPS, stateless)"]
    GW --> BizSvc["Business Service<br/>(CRUD operations, low QPS, writes)"]
    LBS --> GeoIdx["Geospatial Index<br/>(Geohash in Redis or in-memory)"]
    LBS --> BizCache["Business Cache<br/>(Redis)"]
    BizSvc --> PrimaryDB["Business Database (Primary)<br/>(MySQL / PostgreSQL)"]
    PrimaryDB --> Replicas["Read Replicas<br/>(for LBS queries)"]
    LBS -.-> Replicas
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

```mermaid
sequenceDiagram
    participant Client
    participant LBS
    participant Geo as "Geo Index"
    participant Cache
    participant DB

    Client->>LBS: GET /search/nearby (lat, lng, radius)
    Note over LBS: 1. Convert radius to geohash precision<br/>2. Compute center geohash + 8 neighbor geohashes
    LBS->>Geo: Query 9 geohash cells
    Geo-->>LBS: Business IDs in cells
    Note over LBS: 3. Post-filter by exact Haversine distance
    LBS->>Cache: Get business details
    alt Cache HIT
        Cache-->>LBS: Return cached business details
    else Cache MISS
        LBS->>DB: Query DB for missing business IDs
        DB-->>LBS: Return business details
        LBS->>Cache: Populate cache
    end
    Note over LBS: 4. Rank results (distance + rating)<br/>5. Paginate and return
    LBS-->>Client: JSON Response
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

```mermaid
sequenceDiagram
    participant Owner
    participant GW as "API Gateway"
    participant BS as "Business Service"
    participant DB as "Database"
    participant Worker as "Async Worker (Kafka)"

    Owner->>GW: POST /businesses {name, lat, lng, ...}
    GW->>BS: Auth + validate
    BS->>BS: Compute geohash from lat/lng
    BS->>DB: INSERT business
    DB-->>BS: Success
    BS->>Worker: Publish event to message queue
    GW-->>Owner: 201 Created
    Worker->>Worker: Update geospatial index & invalidate cache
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

```mermaid
flowchart TD
    Raw["Raw Candidates<br/>(from geo index)"] --> Filter["Distance Filter<br/>(Exact Haversine within radius)"]
    Filter --> Engine["Scoring Engine"]
    Engine --> Dist["Distance Score (35%)<br/>1 / (1 + d/1000)"]
    Engine --> Qual["Quality Score (45%)<br/>Rating, Review count, Photos, Response rate"]
    Engine --> Boost["Business Boost (20%)<br/>Sponsored, Updated, Verified, Category match"]
    Dist & Qual & Boost --> Final["Weighted Final Score"]
    Final --> Sort["Sort &amp; Paginate"]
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

```mermaid
flowchart TD
    Upd["Business Updated"] --> Pub["Publish event to Kafka"]
    Pub --> InvBiz["Invalidate biz:{id} cache key"]
    Pub --> UpdGeo["Update geo index entry<br/>(re-geohash if location changed)"]
    Pub --> InvSearch["Invalidate search:* cache keys<br/>for affected geohash cells"]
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

```mermaid
flowchart TD
    DNS["Global DNS<br/>(GeoDNS routing)"] --> US["US Region (us-east-1)"] & EU["EU Region (eu-west-1)"] & APAC["APAC Region (ap-northeast-1)"]

    subgraph US_Group["US Region (Primary Writes)"]
        US --> LBS_US["LBS Cluster"] --> Redis_US["Redis Cluster"]
        US --> Biz_US["Business Service"] --> MySQL_Pri["MySQL Primary"]
    end
    subgraph EU_Group["EU Region"]
        EU --> LBS_EU["LBS Cluster"] --> Redis_EU["Redis Cluster"]
        LBS_EU --> MySQL_EU["MySQL Read Replicas (EU)"]
    end
    subgraph APAC_Group["APAC Region"]
        APAC --> LBS_AP["LBS Cluster"] --> Redis_AP["Redis Cluster"]
        LBS_AP --> MySQL_AP["MySQL Read Replicas (APAC)"]
    end

    MySQL_Pri -->|"Cross-Region Replication"| MySQL_EU & MySQL_AP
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

```mermaid
flowchart TD
    Prof["User Profile<br/>- Past searches &amp; visits<br/>- Ratings given &amp; Categories"] --> CF["Collaborative Filtering<br/>'Users like you also liked...'"]
    Prof --> CBF["Content-Based Filtering<br/>'Businesses similar to ones you liked...'"]
    CF & CBF --> Mixer["Recommendation Mixer<br/>- Combine collaborative + content scores<br/>- Apply location boost (nearby preferred)<br/>- Apply diversity &amp; freshness boost"]
    Mixer --> Out["Personalized Ranked Results"]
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
