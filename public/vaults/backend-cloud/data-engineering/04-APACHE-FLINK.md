# Apache Flink

A comprehensive guide to Apache Flink, the distributed stream processing framework for
stateful computations over unbounded and bounded data streams. Covers architecture, time
semantics, watermarks, windows, state management, checkpointing, and exactly-once guarantees.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [DataStream API](#3-datastream-api)
4. [Time Semantics](#4-time-semantics)
5. [Watermarks](#5-watermarks)
6. [Windows](#6-windows)
7. [State Management](#7-state-management)
8. [Checkpointing](#8-checkpointing)
9. [Table API & Flink SQL](#9-table-api--flink-sql)
10. [Flink vs Spark Comparison](#10-flink-vs-spark-comparison)
11. [Common Interview Questions](#11-common-interview-questions)
12. [Quick Reference](#12-quick-reference)

---

## 1. Overview

Apache Flink is a framework for **stateful computations over data streams**. It treats
batch as a special case of streaming (bounded streams), providing a single engine for both.

**Key differentiators:**
- True stream processing (not micro-batch)
- Event-time processing with watermarks
- Exactly-once state consistency via checkpointing
- Millisecond latency
- Scalable to thousands of nodes

**Flink 2.0 (March 2025)**: Disaggregated state management for cloud-native environments.
**Flink 2.2**: ML_PREDICT for LLM inference, VECTOR_SEARCH for real-time similarity.

---

## 2. Architecture

```mermaid
flowchart TD
    subgraph Cluster["FLINK CLUSTER"]
        JM["JOB MANAGER<br/>(Dispatcher, ResourceManager, JobMaster)<br/>- Coordinates execution &amp; schedules tasks<br/>- Manages checkpoints &amp; failure recovery"]
        TM1["TASK MANAGER 1<br/>Task Slots: [S1] [S2]"]
        TM2["TASK MANAGER 2<br/>Task Slots: [S3] [S4]"]
        TM3["TASK MANAGER 3<br/>Task Slots: [S5] [S6]"]
        JM --> TM1 & TM2 & TM3
    end
```

**JobManager**: Central coordinator -- dispatches jobs, manages resources, coordinates checkpoints.
**TaskManagers**: Worker processes with fixed number of **task slots** (unit of parallelism).
**Slots**: Each slot runs one parallel slice of the operator pipeline.

---

## 3. DataStream API

```java
// Java example (Flink 1.19+ / 2.0 unified Source & Sink APIs)
StreamExecutionEnvironment env = StreamExecutionEnvironment.getExecutionEnvironment();

KafkaSource<String> source = KafkaSource.<String>builder()
    .setBootstrapServers("localhost:9092")
    .setTopics("events")
    .setGroupId("flink-event-consumers")
    .setStartingOffsets(OffsetsInitializer.earliest())
    .setValueOnlyDeserializer(new SimpleStringSchema())
    .build();

KafkaSink<String> sink = KafkaSink.<String>builder()
    .setBootstrapServers("localhost:9092")
    .setRecordSerializer(
        KafkaRecordSerializationSchema.builder()
            .setTopic("user-window-counts")
            .setValueSerializationSchema(new SimpleStringSchema())
            .build()
    )
    .build();

DataStream<Event> stream = env
    .fromSource(
        source,
        WatermarkStrategy.<String>forBoundedOutOfOrderness(Duration.ofSeconds(5))
            .withTimestampAssigner((raw, recordTs) -> extractEventTimestamp(raw)),
        "Kafka Events"
    )
    .map(value -> parseEvent(value));

stream
    .keyBy(Event::getUserId)
    .window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))
    .aggregate(new CountAggregator())
    .map(Result::toJson)
    .sinkTo(sink);

env.execute("Event Processing Job");
```

**Source → Transformation → Sink** pipeline:
- **Sources**: `KafkaSource.builder()`, `FileSource`, custom FLIP-27 `Source`
- **Transformations**: map, flatMap, filter, keyBy, window, reduce, aggregate, process
- **Sinks**: `KafkaSink.builder()`, JDBC, `FileSink`, OpenSearch/Elasticsearch, custom FLIP-143 `Sink`

---

## 4. Time Semantics

| Time Type | Definition | Deterministic | Late Data | Use Case |
|-----------|-----------|---------------|-----------|----------|
| **Event Time** | When event occurred (in data) | Yes | Handled via watermarks | Correct results on out-of-order data |
| **Processing Time** | System clock when processed | No | Cannot handle | Lowest latency, simplest |
| **Ingestion Time** | When event enters Flink | Partially | Limited | Middle ground |

### Event Time Is the Default in Modern Flink

> **API Note:** Legacy `env.setStreamTimeCharacteristic(TimeCharacteristic.EventTime)` was deprecated in Flink 1.12 and removed in Flink 2.0. Event time is now active by default whenever you supply a `WatermarkStrategy` to `env.fromSource(source, watermarkStrategy, name)` or `stream.assignTimestampsAndWatermarks(...)`.

```java
WatermarkStrategy<Event> wmStrategy = WatermarkStrategy
    .<Event>forBoundedOutOfOrderness(Duration.ofSeconds(5))
    .withTimestampAssigner((event, ts) -> event.getTimestamp());
```

Event time gives **correct, reproducible results** regardless of processing delays,
reprocessing, or out-of-order arrival. The cost is added coordination via watermarks.

---

## 5. Watermarks

A watermark with timestamp `t` asserts: **all events with timestamps < t have arrived**.

```
Event Stream:    [3] [1] [5] [2] [W:5] [7] [4] [W:7] [8]
                                   ↑                ↑
                              Watermark=5      Watermark=7
                              (events <5        (events <7
                               are complete)     are complete)
```

### BoundedOutOfOrderness

The most common watermark strategy:

```java
WatermarkStrategy
    .<Event>forBoundedOutOfOrderness(Duration.ofSeconds(5))
    .withTimestampAssigner((event, timestamp) -> event.getTimestamp());
```

Events arriving more than 5 seconds after the watermark are considered **late**.

### Handling Late Data

```java
// Side output for late events
OutputTag<Event> lateTag = new OutputTag<Event>("late-events"){};

SingleOutputStreamOperator<Result> result = stream
    .keyBy(Event::getUserId)
    .window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))
    .allowedLateness(Duration.ofMinutes(1)) // Allow 1 min late updates
    .sideOutputLateData(lateTag)            // Route >1 min late events to side output
    .aggregate(new CountAggregator());

DataStream<Event> lateStream = result.getSideOutput(lateTag);
```

```html preview title="Flink Out-of-Order Watermarks & Chandy-Lamport Checkpoint Barrier Alignment Lab"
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
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .row-top {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  }
  .btns { display: flex; flex-wrap: wrap; gap: 5px; }
  button {
    font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
    border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); padding: 4px 9px;
  }
  button:hover { border-color: var(--accent); }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .seg { display: inline-flex; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .seg button { border: 0; border-radius: 0; }
  .seg button.active { background: var(--accent); color: #fff; }
  .sliders {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px 16px;
  }
  .ctrl { display: flex; flex-direction: column; gap: 2px; font-variant-numeric: tabular-nums; }
  .ctrl-lbl { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .ctrl-lbl b { color: var(--ink); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .card-hd { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; }
  .pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
    font-variant-numeric: tabular-nums;
  }
  .pill.ok { background: rgba(5,150,105,0.14); color: var(--good); }
  .pill.warn { background: rgba(217,119,6,0.15); color: var(--warn); }
  .pill.bad { background: rgba(220,38,38,0.16); color: var(--bad); }
  .summary {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    font-variant-numeric: tabular-nums;
  }
  svg text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="row-top">
      <div class="btns">
        <button class="primary" id="bStep">Step +1 Event</button>
        <button id="bAll">Ingest All (10)</button>
        <button id="bReset">Reset (3)</button>
      </div>
      <div class="seg">
        <button id="cAligned" class="active">Aligned Checkpoint</button>
        <button id="cUnaligned">Unaligned Checkpoint</button>
      </div>
    </div>
    <div class="sliders">
      <div class="ctrl">
        <div class="ctrl-lbl"><span>BoundedOutOfOrderness (B)</span><b id="vBound">4s</b></div>
        <input type="range" id="sBound" min="0" max="8" step="1" value="4" />
      </div>
      <div class="ctrl">
        <div class="ctrl-lbl"><span>Window [0, 10s) AllowedLateness (L)</span><b id="vLate">2s</b></div>
        <input type="range" id="sLate" min="0" max="6" step="1" value="2" />
      </div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hd">
        <span>Window [0s, 10s) Watermark &amp; Late Data Routing</span>
        <span class="pill ok" id="winState">WM: 3s | OPEN</span>
      </div>
      <svg id="wmSvg" viewBox="0 0 450 215" width="100%" height="auto" role="img" aria-label="Flink event-time watermark progression and window [0,10s) late event classification"></svg>
    </div>

    <div class="card">
      <div class="card-hd">
        <span>Chandy-Lamport Barrier #42 Alignment</span>
        <span class="pill warn" id="chkState">Stall: 180 ms | Size: 12 MB</span>
      </div>
      <svg id="chkSvg" viewBox="0 0 430 215" width="100%" height="auto" role="img" aria-label="Flink aligned versus unaligned checkpoint barrier behavior across fast and skewed channels"></svg>
    </div>
  </div>

  <div class="summary" id="sumBar"></div>
</div>

<script>
(function() {
  // Out-of-order stream: timestamps in seconds
  var STREAM = [2, 7, 4, 13, 8, 15, 6, 17, 5, 20];
  var count = 10;
  var unaligned = false;

  var sBound = document.getElementById('sBound');
  var sLate = document.getElementById('sLate');

  document.getElementById('bStep').addEventListener('click', function() {
    count = count < STREAM.length ? count + 1 : 1;
    render();
  });
  document.getElementById('bAll').addEventListener('click', function() {
    count = STREAM.length;
    render();
  });
  document.getElementById('bReset').addEventListener('click', function() {
    count = 3;
    render();
  });
  document.getElementById('cAligned').addEventListener('click', function() {
    unaligned = false;
    this.classList.add('active');
    document.getElementById('cUnaligned').classList.remove('active');
    render();
  });
  document.getElementById('cUnaligned').addEventListener('click', function() {
    unaligned = true;
    this.classList.add('active');
    document.getElementById('cAligned').classList.remove('active');
    render();
  });
  sBound.addEventListener('input', render);
  sLate.addEventListener('input', render);

  function yForSec(sec) {
    // 0s -> 186, 22s -> 16
    return Math.round(186 - (sec / 22) * 170);
  }

  function render() {
    var B = parseInt(sBound.value, 10);
    var L = parseInt(sLate.value, 10);
    document.getElementById('vBound').textContent = B + 's';
    document.getElementById('vLate').textContent = L + 's';

    var winEnd = 10;
    var purgeAt = winEnd + L;

    var maxTs = 0;
    var curWm = 0;
    var onTimeWin0 = 0;
    var lateRefireWin0 = 0;
    var sideOutputWin0 = 0;
    var points = [];

    for (var i = 0; i < count; i++) {
      var ts = STREAM[i];
      var wmBefore = curWm;
      var inWin0 = ts < winEnd;
      var cls = 'other'; // window [10,20+)
      if (inWin0) {
        if (wmBefore < winEnd) {
          cls = 'ontime';
          onTimeWin0++;
        } else if (wmBefore < purgeAt) {
          cls = 'allowed_late';
          lateRefireWin0++;
        } else {
          cls = 'side_output';
          sideOutputWin0++;
        }
      }
      if (ts > maxTs) maxTs = ts;
      curWm = Math.max(0, maxTs - B);
      points.push({ idx: i, ts: ts, wmAfter: curWm, cls: cls });
    }

    var winBadge = document.getElementById('winState');
    if (curWm >= purgeAt) {
      winBadge.textContent = 'WM=' + curWm + 's | [0,10s) PURGED';
      winBadge.className = 'pill ' + (sideOutputWin0 > 0 ? 'bad' : 'ok');
    } else if (curWm >= winEnd) {
      winBadge.textContent = 'WM=' + curWm + 's | FIRED (+L open)';
      winBadge.className = 'pill warn';
    } else {
      winBadge.textContent = 'WM=' + curWm + 's | [0,10s) ACCUMULATING';
      winBadge.className = 'pill ok';
    }

    // Draw Watermark SVG
    var out = [];
    var x0 = 36, x1 = 438, w = x1 - x0;
    out.push('<rect x="' + x0 + '" y="14" width="' + w + '" height="172" rx="4" fill="var(--panel-alt)"/>');

    // Window [0, 10s) shaded band
    var y10 = yForSec(winEnd);
    var yPurge = yForSec(purgeAt);
    out.push('<rect x="' + x0 + '" y="' + y10 + '" width="' + w + '" height="' + (186 - y10) + '" fill="rgba(37,99,235,0.09)"/>');
    out.push('<line x1="' + x0 + '" y1="' + y10 + '" x2="' + x1 + '" y2="' + y10 + '" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4,3"/>');
    out.push('<text x="' + (x1 - 4) + '" y="' + (y10 - 3) + '" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="end">Window [0,10s) End = 10s</text>');

    if (L > 0) {
      out.push('<line x1="' + x0 + '" y1="' + yPurge + '" x2="' + x1 + '" y2="' + yPurge + '" stroke="var(--warn)" stroke-width="1.2" stroke-dasharray="2,3"/>');
      out.push('<text x="' + (x0 + 4) + '" y="' + (yPurge - 3) + '" font-size="8.5" font-weight="700" fill="var(--warn)">Purge Horizon (10s + ' + L + 's = ' + purgeAt + 's)</text>');
    }

    [0, 5, 10, 15, 20].forEach(function(s) {
      var sy = yForSec(s);
      out.push('<text x="31" y="' + (sy + 3) + '" font-size="8.8" fill="var(--muted)" text-anchor="end">' + s + 's</text>');
    });

    var stepX = w / 10;
    // Watermark step path
    var wmPath = [];
    for (var j = 0; j < points.length; j++) {
      var px = Math.round(x0 + j * stepX + stepX / 2);
      var wy = yForSec(points[j].wmAfter);
      wmPath.push((j === 0 ? 'M ' : 'L ') + px + ' ' + wy);
    }
    if (wmPath.length > 1) {
      out.push('<path d="' + wmPath.join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2"/>');
    }

    // Event circles
    for (var k = 0; k < STREAM.length; k++) {
      var cx = Math.round(x0 + k * stepX + stepX / 2);
      var cy = yForSec(STREAM[k]);
      out.push('<text x="' + cx + '" y="202" font-size="8.5" fill="var(--muted)" text-anchor="middle">#' + (k + 1) + '</text>');
      if (k >= count) {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="var(--panel)" stroke="var(--border)" stroke-dasharray="2,2"/>');
        out.push('<text x="' + cx + '" y="' + (cy + 3) + '" font-size="8" fill="var(--muted)" text-anchor="middle">' + STREAM[k] + '</text>');
      } else {
        var pt = points[k];
        var fill = 'var(--panel)';
        var stroke = 'var(--muted)';
        var txt = 'var(--ink)';
        if (pt.cls === 'ontime') { fill = 'var(--good)'; stroke = 'var(--good)'; txt = '#fff'; }
        else if (pt.cls === 'allowed_late') { fill = 'var(--warn)'; stroke = 'var(--warn)'; txt = '#fff'; }
        else if (pt.cls === 'side_output') { fill = 'var(--bad)'; stroke = 'var(--bad)'; txt = '#fff'; }
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"/>');
        out.push('<text x="' + cx + '" y="' + (cy + 3) + '" font-size="8.2" font-weight="700" fill="' + txt + '" text-anchor="middle">' + pt.ts + 's</text>');
      }
    }
    document.getElementById('wmSvg').innerHTML = out.join('');

    // Draw Checkpoint Alignment SVG
    var chkBadge = document.getElementById('chkState');
    if (unaligned) {
      chkBadge.textContent = 'Stall: ~4 ms | State: 18 MB (+in-flight)';
      chkBadge.className = 'pill ok';
    } else {
      chkBadge.textContent = 'Alignment Stall: 180 ms | State: 12 MB';
      chkBadge.className = 'pill warn';
    }

    var co = [];
    // Fast channel 0
    co.push('<rect x="10" y="18" width="268" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="18" y="33" font-size="9.5" font-weight="700" fill="var(--ink)">Input Channel 0 (Fast Partition)' + (unaligned ? ' — Flowing!' : ' — BLOCKED!') + '</text>');
    if (!unaligned) {
      co.push('<rect x="18" y="41" width="118" height="28" rx="4" fill="rgba(220,38,38,0.14)" stroke="var(--bad)"/>');
      co.push('<text x="77" y="59" font-size="8.8" font-weight="700" fill="var(--bad)" text-anchor="middle">Buffered: e14, e15</text>');
      co.push('<rect x="144" y="38" width="18" height="34" rx="3" fill="var(--warn)"/>');
      co.push('<text x="153" y="59" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">B</text>');
      co.push('<text x="218" y="58" font-size="8.8" font-weight="700" fill="var(--bad)" text-anchor="middle">PAUSED 180ms</text>');
    } else {
      co.push('<rect x="18" y="41" width="130" height="28" rx="4" fill="rgba(5,150,105,0.14)" stroke="var(--good)"/>');
      co.push('<text x="83" y="59" font-size="8.8" font-weight="700" fill="var(--good)" text-anchor="middle">Streaming: e14, e15</text>');
      co.push('<text x="212" y="58" font-size="8.8" font-weight="700" fill="var(--good)" text-anchor="middle">No Block!</text>');
    }

    // Slow skewed channel 1
    co.push('<rect x="10" y="94" width="268" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="18" y="109" font-size="9.5" font-weight="700" fill="var(--ink)">Input Channel 1 (Skewed Hot Key)</text>');
    if (!unaligned) {
      co.push('<rect x="42" y="114" width="18" height="34" rx="3" fill="var(--warn)"/>');
      co.push('<text x="51" y="135" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">B</text>');
      co.push('<rect x="68" y="117" width="198" height="28" rx="4" fill="var(--panel)" stroke="var(--warn)"/>');
      co.push('<text x="167" y="135" font-size="8.8" fill="var(--ink)" text-anchor="middle">Draining backlog: e9, e10, e11...</text>');
    } else {
      co.push('<rect x="18" y="117" width="196" height="28" rx="4" fill="rgba(37,99,235,0.14)" stroke="var(--accent)"/>');
      co.push('<text x="116" y="135" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="middle">Snapshotted In-Flight (+6 MB)</text>');
      co.push('<rect x="224" y="114" width="44" height="34" rx="4" fill="var(--good)"/>');
      co.push('<text x="246" y="135" font-size="8.3" font-weight="700" fill="#fff" text-anchor="middle">B-&gt;Out</text>');
    }

    // Operator + S3 State Box
    co.push('<rect x="292" y="18" width="128" height="138" rx="6" fill="var(--panel)" stroke="var(--accent)" stroke-width="1.5"/>');
    co.push('<text x="356" y="38" font-size="9.8" font-weight="700" fill="var(--ink)" text-anchor="middle">WindowOperator</text>');
    co.push('<text x="356" y="55" font-size="8.8" fill="var(--muted)" text-anchor="middle">RocksDB State: 12 MB</text>');
    co.push('<rect x="302" y="68" width="108" height="36" rx="4" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="356" y="84" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="middle">' + (unaligned ? 'Chk #42: 18 MB' : 'Chk #42: 12 MB') + '</text>');
    co.push('<text x="356" y="97" font-size="8.2" fill="var(--muted)" text-anchor="middle">' + (unaligned ? '(State + Buffers)' : '(Aligned Exact)') + '</text>');
    co.push('<text x="356" y="128" font-size="8.6" font-weight="700" fill="' + (unaligned ? 'var(--good)' : 'var(--warn)') + '" text-anchor="middle">' + (unaligned ? 'Emits Barrier Immediately' : 'Waits for Both Barriers') + '</text>');
    co.push('<text x="356" y="144" font-size="8.2" fill="var(--muted)" text-anchor="middle">Exactly-Once OK</text>');

    co.push('<text x="215" y="182" font-size="8.8" fill="var(--muted)" text-anchor="middle">' + (unaligned ? 'Unaligned: Barrier overtakes queued backlog & persists channel buffers to S3.' : 'Aligned: Fast channel pauses behind barrier until slow channel drains pre-barrier records.') + '</text>');
    co.push('<text x="215" y="198" font-size="8.8" font-weight="600" fill="var(--ink)" text-anchor="middle">Color Legend (Left): Green = On-Time [0,10s) | Amber = Allowed Late Re-Fire | Red = Side Output</text>');

    document.getElementById('chkSvg').innerHTML = co.join('');

    document.getElementById('sumBar').textContent =
      'Window [0, 10s) Telemetry (Ingested ' + count + '/10): ' +
      onTimeWin0 + ' on-time events, ' +
      lateRefireWin0 + ' allowed-lateness update(s), ' +
      sideOutputWin0 + ' routed to OutputTag("late-events"). Formula: WM = max(event_ts) - ' + B + 's = ' + curWm + 's.';
  }

  render();
})();
</script>
</body>
</html>
```

---

## 6. Windows

### Window Types

```
TUMBLING (fixed, non-overlapping)
|----5min----|----5min----|----5min----|
|  window 1  |  window 2  |  window 3  |

SLIDING (fixed, overlapping)
|--------10min--------|
     |--------10min--------|
          |--------10min--------|
(slide = 5min)

SESSION (dynamic, activity-based)
|--events--|  gap  |--events--|  gap  |--events--|
| session 1|       | session 2|       | session 3|

GLOBAL (all events in one window)
|------------------------all events------------------------|
(requires custom trigger)
```

### Configuration

```java
// Tumbling: 5-minute windows
.window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))

// Sliding: 10-minute windows, sliding every 5 minutes
.window(SlidingEventTimeWindows.of(Duration.ofMinutes(10), Duration.ofMinutes(5)))

// Session: 30-minute inactivity gap
.window(EventTimeSessionWindows.withGap(Duration.ofMinutes(30)))
```

### Triggers & Evictors

**Triggers** control when a window function fires (default: watermark passes window end).
**Evictors** optionally remove elements from the window before/after firing.

---

## 7. State Management

### Keyed State

Partitioned by key -- access restricted to current event's key.

| State Type | Description | Use Case |
|-----------|-------------|----------|
| `ValueState<T>` | Single value | Running count, latest value |
| `ListState<T>` | List of values | Event buffer, history |
| `MapState<K,V>` | Key-value pairs | Lookup tables per key |
| `ReducingState<T>` | Auto-reducing | Running aggregations |
| `AggregatingState<IN,OUT>` | Custom aggregation | Complex aggregations |

```java
public class CountFunction extends KeyedProcessFunction<String, Event, Result> {
    private ValueState<Long> countState;

    @Override
    public void open(Configuration parameters) {
        countState = getRuntimeContext().getState(
            new ValueStateDescriptor<>("count", Long.class));
    }

    @Override
    public void processElement(Event event, Context ctx, Collector<Result> out) throws Exception {
        Long count = countState.value();
        count = (count == null) ? 1L : count + 1;
        countState.update(count);
        out.collect(new Result(event.getKey(), count));
    }
}
```

### State Backends

| Backend | Storage | Size Limit | Performance | Use Case |
|---------|---------|-----------|-------------|----------|
| **HashMapStateBackend** | JVM heap | Limited by RAM | Fastest | Small state |
| **EmbeddedRocksDBStateBackend** | Disk + memory | Terabytes | Slower (serialization) | Large state |

### Disaggregated State (Flink 2.0)

Separates state storage from compute for cloud-native deployments. State stored in
remote object storage, with local caching. Achieves 75-120% throughput of local backends.

---

## 8. Checkpointing

### Chandy-Lamport Algorithm

Flink uses a variant of the Chandy-Lamport algorithm for consistent distributed snapshots.

```mermaid
flowchart LR
    JM["JobManager"] -.->|"1. Injects barriers"| S1["Source 1"] & S2["Source 2"]
    S1 -->|"2. [barrier]"| OpA["Op A<br/>(3. Snapshot state on barrier alignment)"]
    S2 -->|"2. [barrier]"| OpB["Op B<br/>(3. Snapshot state on barrier alignment)"]
    OpA -->|"[barrier]"| Sink1["Sink 1"]
    OpB -->|"[barrier]"| Sink2["Sink 2"]
    Sink1 & Sink2 -.->|"4. Acknowledge checkpoint"| JM
```

### Barrier Alignment

```
Input 1: ──data──|barrier|──data──
Input 2: ──data──data──|barrier|──

Operator waits for barrier from ALL inputs before snapshotting.
Data from input 1 arriving after its barrier is buffered
until input 2's barrier arrives.
```

### Unaligned Checkpoints

Skip barrier alignment -- checkpoint in-flight data along with state. Much faster under
backpressure. Trade-off: larger checkpoint size.

### Configuration

```java
env.enableCheckpointing(60000);  // Every 60 seconds
env.getCheckpointConfig().setCheckpointingMode(CheckpointingMode.EXACTLY_ONCE);
env.getCheckpointConfig().setMinPauseBetweenCheckpoints(30000);
env.getCheckpointConfig().setTolerableCheckpointFailureNumber(3);
```

### Savepoints

Manually-triggered checkpoints for operational tasks:
- Application upgrades
- Flink version upgrades
- A/B testing
- Rescaling parallelism
- Migration between clusters

### Exactly-Once Guarantees

**Internal exactly-once**: Checkpointing ensures state consistency.
**End-to-end exactly-once**: Requires source replay + sink two-phase commit.
Kafka sink supports this via transactional producer coordinated with Flink checkpoints.

---

## 9. Table API & Flink SQL

```sql
-- Flink SQL on streaming data
CREATE TABLE orders (
    order_id BIGINT,
    product STRING,
    amount DECIMAL(10,2),
    order_time TIMESTAMP(3),
    WATERMARK FOR order_time AS order_time - INTERVAL '5' SECOND
) WITH (
    'connector' = 'kafka',
    'topic' = 'orders',
    'format' = 'json'
);

-- Windowing Table-Valued Function (TVF) syntax (Flink 1.19+ / 2.0 standard)
SELECT
    window_start,
    window_end,
    product,
    SUM(amount) AS total_amount,
    COUNT(*) AS order_count
FROM TABLE(
    TUMBLE(TABLE orders, DESCRIPTOR(order_time), INTERVAL '1' HOUR)
)
GROUP BY
    window_start,
    window_end,
    product;
```

**Dynamic Tables**: Tables that change over time. Streams and tables are dual concepts --
a stream can be converted to a table and vice versa.

---

## 10. Flink vs Spark Comparison

| Aspect | Apache Flink | Apache Spark |
|--------|-------------|--------------|
| **Processing Model** | True streaming | Micro-batch (default) |
| **Latency** | Milliseconds | ~100ms (micro-batch) |
| **State Management** | First-class, built-in | Limited (stateful operators) |
| **Exactly-Once** | Native (Chandy-Lamport) | Checkpoint-based |
| **Windowing** | Rich (tumbling, sliding, session, global) | Basic (tumbling, sliding) |
| **Watermarks** | Native, flexible | Supported in Structured Streaming |
| **Batch Processing** | Streaming engine handles batch | Native, optimized |
| **SQL Support** | Flink SQL (dynamic tables) | Spark SQL (mature, extensive) |
| **Ecosystem** | Growing | Massive (MLlib, GraphX, etc.) |
| **Adoption** | Strong in streaming-first orgs | Dominant in batch + ML |
| **Learning Curve** | Steeper | Gentler |
| **Best For** | Real-time streaming, CEP | Batch processing, ML, SQL analytics |

**When to choose Flink**: Millisecond-latency requirements, complex event processing,
large stateful streaming, event-time processing is critical.

**When to choose Spark**: Batch-heavy workloads, ML pipelines, SQL analytics,
larger ecosystem needs, team familiarity.

---

## 11. Common Interview Questions

**Q: How does Flink achieve exactly-once processing?**
Through checkpointing (Chandy-Lamport algorithm). Barriers flow through the stream; operators snapshot state when all barriers arrive. For end-to-end exactly-once, requires replayable sources and transactional sinks (e.g., Kafka two-phase commit).

**Q: What is the difference between event time and processing time?**
Event time is when the event occurred (embedded in data), giving deterministic results. Processing time is the system clock, simpler but non-deterministic. Event time is preferred for correctness.

**Q: How do watermarks work?**
Watermarks assert that all events before timestamp t have arrived. They flow through the stream like special markers. Late events (after watermark) can be handled via allowed lateness or side outputs.

**Q: Compare tumbling, sliding, and session windows.**
Tumbling: fixed-size, non-overlapping. Sliding: fixed-size, overlapping (size + slide). Session: dynamic, based on activity gaps. Global: all events, custom trigger.

**Q: What are state backends and when would you use RocksDB?**
HashMapStateBackend stores state in JVM heap (fast, limited by RAM). EmbeddedRocksDBStateBackend stores on disk (slower but handles terabytes). Use RocksDB when state exceeds available memory.

**Q: What is the difference between aligned and unaligned checkpoints?**
Aligned: operator waits for barriers from all inputs before snapshotting (can add latency under backpressure). Unaligned: checkpoints in-flight data too, faster under backpressure but larger checkpoint size.

**Q: How does Flink differ from Spark Streaming?**
Flink is true streaming (processes events individually). Spark Structured Streaming uses micro-batches (~100ms granularity). Flink has richer windowing, native watermarks, and first-class state management.

**Q: What are savepoints and how do they differ from checkpoints?**
Both are consistent snapshots. Checkpoints are automatic, periodic, used for failure recovery. Savepoints are manual, used for operational tasks (upgrades, rescaling, migration).

---

## 12. Quick Reference

### Key Concepts

| Concept | Description |
|---------|-------------|
| Watermark | Assertion that events before timestamp t have arrived |
| Checkpoint | Automatic distributed snapshot for fault tolerance |
| Savepoint | Manual snapshot for operational tasks |
| Keyed State | State partitioned by key (ValueState, MapState, etc.) |
| Event Time | Time when event occurred (in the data) |
| Barrier | Marker injected into stream for checkpoint coordination |

### Checkpointing Config

```java
env.enableCheckpointing(60000);
env.getCheckpointConfig().setCheckpointingMode(CheckpointingMode.EXACTLY_ONCE);
env.getCheckpointConfig().setCheckpointStorage("s3://bucket/checkpoints");
```
