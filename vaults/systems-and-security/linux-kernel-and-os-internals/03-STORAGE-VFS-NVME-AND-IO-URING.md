# Linux Storage Stack: VFS, Block Multi-Queue, NVMe & `io_uring`

Modern PCIe Gen5 NVMe SSDs execute a `4 KiB` random read in **`7.5 microseconds`** and sustain **3.2+ million IOPS** on a single drive. Yet most backend services struggle to push 120,000 IOPS before pegging every CPU core at `100% sys`.

The bottleneck is no longer flash media—it is **how software crosses the kernel I/O stack**: buffered double-copying in the Page Cache, extra metadata journal flushes in `fsync()`, per-operation system calls in `epoll`, and per-I/O page-pinning locks. Mastering the path from **VFS** down to **NVMe doorbell registers** and **`io_uring` shared ring buffers** unlocks million-IOPS, sub-10-microsecond storage and networking on commodity Linux.

---

## 1. End-to-End Linux Storage Path: Buffered Page Cache vs `O_DIRECT`

Every file read or write begins at the **Virtual File System (VFS)** (`fs/read_write.c`), which resolves file descriptors into `struct file` $\to$ `struct dentry` (via lockless RCU-walk in `dcache`) $\to$ `struct inode`, and then forks into two radically different data paths:

| Dimension | Buffered I/O (Default `open()`) | Direct I/O (`open(..., O_DIRECT)`) |
| :--- | :--- | :--- |
| **Memory Path** | Disk $\xrightarrow{\text{DMA}}$ **Kernel Page Cache (`struct folio`)** $\xrightarrow{\text{CPU memcpy}}$ User Buffer (**Double Copy!**). | Disk $\xrightarrow{\text{PCIe DMA}}$ **User Buffer Directly** (Zero kernel page-cache copy or RAM footprint). |
| **Read Cache & Readahead** | Kernel automatically prefetches sequential extents and caches hot pages in unused host RAM. | Zero kernel caching; application *must* manage its own userspace buffer pool and prefetching. |
| **Alignment Contract** | Arbitrary byte offsets and buffer pointers (`1 byte` writes allowed). | **Strict alignment required**: user memory address, file offset, and transfer length must align to logical block size (`512 B` or `4096 B`; inspect via `statx` `STATX_DIOALIGN`), or syscall fails with `EINVAL`! |
| **Ideal Workload** | CLI tools, build systems, static asset servers, Postgres (traditional shared-buffer + OS cache model). | **RocksDB, MySQL InnoDB, ScyllaDB, Redpanda, ClickHouse**, and high-throughput `io_uring` engines. |

> [!WARNING] Why Double-Buffering Halves Database Cache Hit Rates
> If MySQL InnoDB or RocksDB allocates a `48 GiB` userspace block cache on a `64 GiB` host *without* `O_DIRECT`, every `16 KiB` page read from NVMe lives **twice** in physical RAM: once inside the kernel Page Cache and once inside the database's userspace buffer pool—wasting gigabytes of memory and burning CPU cache bandwidth on `copy_to_user()`.

---

## 2. Legacy Block Queue vs `blk-mq` & PCIe NVMe Doorbells

Prior to Linux 3.13–5.0, the Linux block layer funneled all `struct bio` requests from every CPU core into a **single global request queue** protected by one spinlock (`queue_lock`)—designed for spinning SATA disks with a single mechanical actuator head. Above ~`150,000 IOPS` on a 32-core server, cores spent more CPU cycles spinning on `queue_lock` cache-line bounces than waiting for SSD flash!

### How `blk-mq` & NVMe Eliminate Cross-Core Contention

Modern Linux pairs **Multi-Queue Block Layer (`blk-mq`)** directly with the **NVMe PCIe Queue Pair** specification:

1. **Per-CPU Software Staging Queues (`blk_mq_ctx`)**: Core $k$ submits `struct bio` descriptors into its own private per-CPU software queue—**zero cross-core locks**, **zero cache-line bouncing**, and **I/O scheduler plug-merging** (`none` scheduler is usually fastest on local NVMe; `kyber` or `mq-deadline` arbitrates read-vs-write fairness under heavy background compaction).
2. **1:1 Hardware Dispatch Queues (`blk_mq_hw_ctx` $\leftrightarrow$ NVMe SQ/CQ)**: Unlike SATA AHCI (1 queue, depth 32), the NVMe spec supports up to **64,000 Submission/Completion Queue pairs** (`SQ`/`CQ`), each holding up to **64,000 commands**! Linux allocates one dedicated NVMe hardware queue pair per CPU core:
   - Core $k$ writes a 64-byte **NVMe Command** into host RAM `SQ[k]`, then performs a 4-byte MMIO write to the NVMe controller's **PCIe BAR0 Doorbell Register** (`SQyTDBL`).
   - The NVMe ASIC fetches the command over PCIe DMA, reads/writes NAND channels in parallel, DMAs the payload straight into host RAM, posts a 16-byte completion into `CQ[k]`, and fires a **core-pinned MSI-X interrupt** back to Core $k$ (or skips interrupts entirely when polled via **`IORING_SETUP_IOPOLL`**!).

---

## 3. Durability Physics: `fsync` vs `fdatasync`, PLP & Write Amplification

A successful `write(fd, buf, 4096)` return value **does not mean your transaction survived a power cut**—it only means bytes reached volatile RAM (or volatile SSD DRAM cache). True ACID durability (`WAL` commit in Raft, Kafka, Postgres, SQLite) requires understanding three physical layers:

### 1. `fsync()` vs `fdatasync()` (`2x` NVMe Round-Trip Difference!)

- **`fsync(fd)`**: Flushes dirty file data extents **AND** forces a filesystem journal commit (`jbd2` on `ext4` / XFS log) to persist updated `struct inode` metadata (`st_mtime`, `st_ctime`, file size). That requires **at least two serialized storage flushes**!
- **`fdatasync(fd)`**: Flushes dirty file data extents, and **skips the inode metadata journal write** whenever the file's byte size (`i_size`) has not changed!
- **Production WAL Trick**: Databases (`etcd`, Postgres, RocksDB) **pre-allocate** fixed `64 MiB` WAL segment files upfront via `fallocate(fd, 0, 0, 64<<20)` and overwrite pre-allocated blocks sequentially using `fdatasync()` (or `O_DSYNC` / `io_uring` `RWF_DSYNC` with NVMe **Force Unit Access `FUA`**)—cutting WAL commit latency by **35–48%**.

### 2. Consumer SSD Lies vs Enterprise PLP Capacitors

NVMe drives buffer incoming writes in onboard DDR4/LPDDR5 DRAM before programming TLC/QLC NAND blocks:
- **Enterprise Datacenter NVMe (With PLP)**: Arrays of tantalum capacitors on the PCB hold enough charge ($E = \frac{1}{2} C V^2$) on sudden power loss to flush all in-flight controller DRAM buffers to non-volatile NAND, making NVMe cache flushes sub-`15 us` and crash-safe.
- **Consumer / Cheap Cloud SSDs (No PLP)**: Some consumer controllers either take `2–8 ms` per `FLUSH` command (limiting `fsync` rate to `< 300 tx/s`) or blatantly ignore `FLUSH` commands (`hdparm` / `nvme get-feature -f 0x06`), silently corrupting databases on host power loss!

### 3. Flash Translation Layer (FTL) & Write Amplification Factor ($\text{WAF}$)

NAND flash can be read/programmed in `4–16 KiB` pages, **but can only be erased in multi-megabyte Erase Blocks (`4–16 MiB`)**. Overwriting random `4 KiB` B+Tree pages forces FTL garbage collection to read surviving valid pages out of partially stale erase blocks, write them elsewhere, and erase the block:

$$\text{WAF} = \frac{\text{Physical Bytes Written to NAND Flash}}{\text{Logical Bytes Written by Linux Host}}$$

Random `4 KiB` in-place overwrites on an 85%-full SSD yield $\text{WAF} \in [4.0, 12.0]$ (destroying throughput and burning drive DWPD endurance), whereas append-only LSM-Trees (`RocksDB`/`Pebble`) + `fstrim` (`DISCARD`) + Linux **FDP (Flexible Data Placement)** placement hints keep $\text{WAF} \approx 1.05\text{--}1.4$.

---

## 4. Why `epoll` Breaks Down & How `io_uring` Achieves Zero-Syscall I/O

Generations of network servers (`Nginx`, `Netty`, `Tokio`, Go `netpoll`) relied on **readiness-based `epoll`**. Yet `epoll` suffers two fatal architectural limits in 2027:

1. **`epoll` Cannot Do Async Disk File I/O**: Calling `epoll_ctl(epfd, EPOLL_CTL_ADD, disk_fd, ...)` either returns **`EPERM`** immediately on regular files (`ext4`/`XFS`), or—for block devices—reports "always ready," causing worker threads to block synchronously inside `read()` on every NVMe miss! (Legacy POSIX `aio_read` was emulated with user threads; Linux `libaio` worked *only* with `O_DIRECT` and silently turned synchronous on buffered reads, metadata updates, or sockets!)
2. **Syscall Ping-Pong Tax on Network & Storage**: Even when `epoll_wait` batches readiness events, you must still issue **$N$ separate `read()` / `write()` / `sendmsg()` syscalls** across the Ring 3/0 boundary, acquiring/releasing `struct file` atomic refcounts (`fdget`/`fdput`) and copying user buffers on every call.

### Inside `io_uring` (Linux 5.1–6.x Completion-Based Shared Rings)

Created by Jens Axboe, **`io_uring`** unifies async storage (`NVMe`, buffered *and* `O_DIRECT` VFS!) and async networking (`accept`, `recv`, `send_zc`) around **two lock-free ring buffers `mmap()`-shared between Ring 3 userspace and Ring 0 kernel**:

1. **Submission Queue (`SQ`)**: Userspace writes 64-byte **`struct io_uring_sqe`** entries (`opcode`, `fd`, `addr`, `len`, `off`, `user_data`) directly in Ring 3 RAM, then publishes the new tail index via an acquire/release memory barrier (`io_uring_smp_store_release(&sq->tail, next_tail)`).
2. **Completion Queue (`CQ`)**: As NVMe DMA or NIC tasks finish, the kernel writes 16-byte **`struct io_uring_cqe`** entries (`user_data`, `res` byte count/errno, `flags`) into shared RAM and advances `cq->tail`. Userspace harvests completions entirely in Ring 3 (`io_uring_smp_load_acquire(&cq->tail)`)—**zero `epoll_wait` syscalls needed to read completions!**
3. **Three Zero-Overhead Accelerators**:
   - **`IORING_REGISTER_FILES`**: Pre-registers an array of open FDs once so hot-path I/Os pass `IOSQE_FIXED_FILE`, eliminating atomic `fget`/`fput` reference-count cache-line contention.
   - **`IORING_REGISTER_BUFFERS`**: Pre-pins physical pages (`pin_user_pages`) and IOMMU DMA mappings once at startup, eliminating per-I/O `get_user_pages` page-table locks.
   - **`IORING_SETUP_SQPOLL` + `IORING_OP_SEND_ZC`**: A dedicated kernel thread polls `sq->tail` continuously in Ring 0 while `SEND_ZC` DMAs payload directly from registered user RAM onto NIC scatter-gather rings—achieving **true 0-syscall, 0-copy I/O**!

---

## 5. Interactive `epoll` Ping-Pong vs `io_uring` Ring-Buffer Simulator

Step through individual ring phases or vary the I/O batch size $N$ below to compare how `epoll` traps repeatedly into Ring 0 while `io_uring` streams `SQE` and `CQE` descriptors across shared `mmap` memory.

```html preview title="epoll Syscall Ping-Pong vs io_uring Shared Ring-Buffer Step-Through Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>epoll vs io_uring Shared Ring Simulator</title>
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #2563eb;
    --accent-soft: rgba(37, 99, 235, 0.12);
    --sq: #7c3aed;
    --cq: #059669;
    --warn: #d97706;
    --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --panel: #161b22;
      --panel-alt: #1f2733;
      --ink: #e6edf3;
      --muted: #8b949e;
      --border: #30363d;
      --accent: #58a6ff;
      --accent-soft: rgba(88, 166, 255, 0.15);
      --sq: #bc8cff;
      --cq: #3fb950;
      --warn: #e3b341;
      --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117;
    --panel: #161b22;
    --panel-alt: #1f2733;
    --ink: #e6edf3;
    --muted: #8b949e;
    --border: #30363d;
    --accent: #58a6ff;
    --accent-soft: rgba(88, 166, 255, 0.15);
    --sq: #bc8cff;
    --cq: #3fb950;
    --warn: #e3b341;
    --bad: #f85149;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    overflow-x: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .modes { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .mbtn, .act-btn {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .mbtn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .act-btn.primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }
  .top-bar {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
    font-variant-numeric: tabular-nums;
  }
  .lbl {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    margin-bottom: 6px;
  }
  input[type="range"] { width: 100%; accent-color: var(--accent); }
  .rings-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .slots {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 4px;
    margin-top: 8px;
  }
  .slot {
    border: 1.5px solid var(--border);
    background: var(--panel-alt);
    border-radius: 6px;
    padding: 6px 2px;
    text-align: center;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 700;
  }
  .stats4 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
    gap: 10px;
    font-variant-numeric: tabular-nums;
  }
  .val { font-size: 18px; font-weight: 800; margin-top: 2px; }
  .sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .step-banner {
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 8px;
    border-left: 3px solid var(--accent);
    background: var(--accent-soft);
    font-size: 12.5px;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="modes" id="modeBar">
    <button type="button" class="mbtn" data-mode="epoll">1. epoll + pread/send Loop</button>
    <button type="button" class="mbtn active" data-mode="uring_batch">2. io_uring Batched Enter</button>
    <button type="button" class="mbtn" data-mode="uring_sqpoll">3. io_uring SQPOLL + FixedBuf/Files</button>
  </div>

  <div class="top-bar">
    <div class="card">
      <div class="lbl"><span>Batch Size (N Concurrent I/Os)</span><span id="batchTxt">32 ops</span></div>
      <input type="range" id="batchSlider" min="1" max="64" step="1" value="32" />
    </div>
    <div class="card">
      <div class="lbl"><span>Interactive Ring State Machine</span><span id="phaseBadge">Phase 1 / 4</span></div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="act-btn primary" id="btnStep">Step Next Phase &rarr;</button>
        <button type="button" class="act-btn" id="btnReset">Reset Rings</button>
      </div>
    </div>
  </div>

  <div class="rings-grid">
    <div class="card">
      <div class="lbl">
        <span style="color:var(--sq)">Submission Queue (mmap SQ Ring [0..7])</span>
        <span id="sqPtrTxt">head=0, tail=0</span>
      </div>
      <div class="slots" id="sqSlots"></div>
      <div class="sub" style="margin-top:6px;" id="sqDesc">Userspace writes 64B io_uring_sqe &amp; updates tail (store_release).</div>
    </div>
    <div class="card">
      <div class="lbl">
        <span style="color:var(--cq)">Completion Queue (mmap CQ Ring [0..7])</span>
        <span id="cqPtrTxt">head=0, tail=0</span>
      </div>
      <div class="slots" id="cqSlots"></div>
      <div class="sub" style="margin-top:6px;" id="cqDesc">Kernel/NVMe DMA posts 16B io_uring_cqe; user reads tail (load_acquire).</div>
    </div>
  </div>

  <div class="stats4">
    <div class="card">
      <div class="lbl"><span>Syscalls for N Ops</span></div>
      <div class="val" id="stSyscalls">1</div>
      <div class="sub" id="stSysSub">Amortized io_uring_enter</div>
    </div>
    <div class="card">
      <div class="lbl"><span>fget/fput + Page Pins</span></div>
      <div class="val" id="stLocks">64</div>
      <div class="sub" id="stLockSub">Enable Fixed Files/Bufs to zero</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Software CPU Cost / Batch</span></div>
      <div class="val" id="stBatchNs">2.8 us</div>
      <div class="sub" id="stPerOpNs">88 ns / I/O op</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Single-Core IOPS Ceiling</span></div>
      <div class="val" id="stIops">1.42M IOPS</div>
      <div class="sub">4KiB NVMe / Socket ops</div>
    </div>
  </div>

  <div class="step-banner" id="phaseExplain"></div>
</div>

<script>
(function() {
  var state = { mode: 'uring_batch', batch: 32, phase: 0, sqHead: 0, sqTail: 4, cqHead: 0, cqTail: 0 };

  var phases = {
    epoll: [
      { sqH: 0, sqT: 0, cqH: 0, cqT: 0, text: 'Phase 1 (epoll_wait Trap): Application enters Ring 0 via epoll_wait() to harvest readiness notifications (NOTE: fails with EPERM on regular disk files!).' },
      { sqH: 0, sqT: 0, cqH: 0, cqT: 0, text: 'Phase 2 (N Syscall Loop Begins): Userspace loops i=0..N-1 issuing individual read()/send() SYSCALL instructions—crossing Ring 3->0->3 N separate times!' },
      { sqH: 0, sqT: 0, cqH: 0, cqT: 0, text: 'Phase 3 (Kernel Lock & Copy Tax): Every single syscall executes atomic fdget()/fdput() on files_struct and copies kernel folio/sk_buff bytes to user RAM.' },
      { sqH: 0, sqT: 0, cqH: 0, cqT: 0, text: 'Phase 4 (Cache Thrash Complete): Batch of N ops required N+1 syscalls (2N+2 privilege transitions), saturating CPU cores well below PCIe Gen5 hardware limits.' }
    ],
    uring_batch: [
      { sqH: 0, sqT: 5, cqH: 0, cqT: 0, text: 'Phase 1 (Ring 3 SQE Enqueue — 0 Syscalls!): Userspace fills SQE slots directly in shared mmap memory and publishes sq->tail=5 with smp_store_release.' },
      { sqH: 5, sqT: 5, cqH: 0, cqT: 0, text: 'Phase 2 (Single Batched io_uring_enter): 1 syscall submits ALL N operations at once! Kernel consumes sq->head..5 and rings NVMe BAR0 hardware doorbells.' },
      { sqH: 5, sqT: 5, cqH: 0, cqT: 5, text: 'Phase 3 (Async NVMe DMA -> CQE Post): NVMe DMAs 4KiB blocks straight to RAM and IRQ/poller advances cq->tail=5 in shared memory.' },
      { sqH: 5, sqT: 5, cqH: 5, cqT: 5, text: 'Phase 4 (Ring 3 CQE Reap — 0 Syscalls!): Userspace reads cq->tail via smp_load_acquire, processes all completions in Ring 3, and advances cq->head=5!' }
    ],
    uring_sqpoll: [
      { sqH: 0, sqT: 6, cqH: 0, cqT: 0, text: 'Phase 1 (Ring 3 SQE Enqueue — 0 Syscalls!): Userspace writes SQEs referencing IOSQE_FIXED_FILE + pre-pinned IORING_REGISTER_BUFFERS indices, setting sq->tail=6.' },
      { sqH: 6, sqT: 6, cqH: 0, cqT: 0, text: 'Phase 2 (SQPOLL Kernel Thread Wake — 0 Syscalls!): Dedicated Ring 0 io_sq_thread spots sq->tail != sq->head in shared RAM and dispatches NVMe/NIC DMA with zero fdget or page-pin locks!' },
      { sqH: 6, sqT: 6, cqH: 0, cqT: 6, text: 'Phase 3 (Zero-Copy DMA Completion): Hardware DMAs directly from/to pre-registered physical pages and writes CQE slots up to cq->tail=6.' },
      { sqH: 6, sqT: 6, cqH: 6, cqT: 6, text: 'Phase 4 (Pure Shared-Memory Harvest — 0 Syscalls Total!): Entire N-operation batch submitted, DMA-transferred, and reaped with ZERO Ring 3->0 system call traps!' }
    ]
  };

  function el(id) { return document.getElementById(id); }

  function render() {
    var N = state.batch;
    var pList = phases[state.mode];
    var ph = pList[state.phase];

    el('batchTxt').textContent = N + (N === 1 ? ' op' : ' ops');
    el('phaseBadge').textContent = 'Phase ' + (state.phase + 1) + ' / 4';
    el('phaseExplain').textContent = ph.text;

    var sqHtml = '', cqHtml = '';
    for (var i = 0; i < 8; i++) {
      if (state.mode === 'epoll') {
        sqHtml += '<div class="slot" style="opacity:0.4">N/A</div>';
        cqHtml += '<div class="slot" style="opacity:0.4">N/A</div>';
      } else {
        var inSq = i >= ph.sqH && i < ph.sqT;
        var doneSq = i < ph.sqH;
        var sqBorder = inSq ? 'var(--sq)' : 'var(--border)';
        var sqTxt = inSq ? 'SQE#' + i : (doneSq ? 'sent' : 'free');
        sqHtml += '<div class="slot" style="border-color:' + sqBorder + ';color:' + (inSq ? 'var(--sq)' : 'var(--muted)') + '">' + sqTxt + '</div>';

        var inCq = i >= ph.cqH && i < ph.cqT;
        var doneCq = i < ph.cqH;
        var cqBorder = inCq ? 'var(--cq)' : 'var(--border)';
        var cqTxt = inCq ? 'CQE#' + i : (doneCq ? 'reap' : 'empty');
        cqHtml += '<div class="slot" style="border-color:' + cqBorder + ';color:' + (inCq ? 'var(--cq)' : 'var(--muted)') + '">' + cqTxt + '</div>';
      }
    }
    el('sqSlots').innerHTML = sqHtml;
    el('cqSlots').innerHTML = cqHtml;
    el('sqPtrTxt').textContent = state.mode === 'epoll' ? 'No shared ring' : ('head=' + ph.sqH + ', tail=' + ph.sqT);
    el('cqPtrTxt').textContent = state.mode === 'epoll' ? 'No shared ring' : ('head=' + ph.cqH + ', tail=' + ph.cqT);

    var syscalls, locks, batchNs, sysSub, lockSub;
    if (state.mode === 'epoll') {
      syscalls = N + 1;
      locks = N * 2;
      batchNs = 240 + N * 440;
      sysSub = '1 epoll_wait + ' + N + ' read/send';
      lockSub = N + ' fdget + ' + N + ' buffer copies';
    } else if (state.mode === 'uring_batch') {
      syscalls = 1;
      locks = N * 2;
      batchNs = 220 + N * 115;
      sysSub = '1 io_uring_enter submits all ' + N;
      lockSub = 'Per-SQE fd + page pin';
    } else {
      syscalls = 0;
      locks = 0;
      batchNs = 40 + N * 48;
      sysSub = 'Zero syscalls (SQPOLL kthread)';
      lockSub = 'Pre-registered Fixed FDs & Bufs';
    }

    var perOpNs = batchNs / N;
    var iopsM = (1e9 / Math.max(310, perOpNs + 270)) / 1e6;

    el('stSyscalls').textContent = syscalls;
    el('stSyscalls').style.color = syscalls === 0 ? 'var(--cq)' : (syscalls > 4 ? 'var(--bad)' : 'var(--accent)');
    el('stSysSub').textContent = sysSub;
    el('stLocks').textContent = locks;
    el('stLockSub').textContent = lockSub;
    el('stBatchNs').textContent = batchNs >= 1000 ? (batchNs / 1000).toFixed(2) + ' us' : Math.round(batchNs) + ' ns';
    el('stPerOpNs').textContent = Math.round(perOpNs) + ' ns / I/O op';
    el('stIops').textContent = iopsM.toFixed(2) + 'M IOPS';
  }

  var mbtns = el('modeBar').querySelectorAll('.mbtn');
  for (var i = 0; i < mbtns.length; i++) {
    mbtns[i].addEventListener('click', function() {
      for (var k = 0; k < mbtns.length; k++) mbtns[k].classList.remove('active');
      this.classList.add('active');
      state.mode = this.getAttribute('data-mode');
      state.phase = 0;
      render();
    });
  }
  el('batchSlider').addEventListener('input', function() { state.batch = parseInt(this.value, 10); render(); });
  el('btnStep').addEventListener('click', function() { state.phase = (state.phase + 1) % 4; render(); });
  el('btnReset').addEventListener('click', function() { state.phase = 0; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## 6. Production C (`liburing`) Code: Batched Direct NVMe Reads With Fixed Buffers

Writing raw `mmap` ring-barrier assembly directly against `<linux/io_uring.h>` is error-prone; in C/C++ and Rust (`io-uring` / `tokio-uring` / `monoio`), always program against Jens Axboe's **`liburing`**, pre-registering both 4KiB-aligned `O_DIRECT` buffers and file descriptors:

```c
// Compile: cc -O3 -Wall nvme_uring_fixed.c -luring -o nvme_uring_fixed
#define _GNU_SOURCE
#include <fcntl.h>
#include <liburing.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/uio.h>
#include <unistd.h>

#define QD 64
#define BLK_SZ 4096

int run_fixed_nvme_batch(const char *dev_path) {
    struct io_uring ring;
    // COOP_TASKRUN + SINGLE_ISSUER (Linux 6.0+) cuts IPI interrupt overhead by ~25%
    struct io_uring_params params = {
        .flags = IORING_SETUP_SINGLE_ISSUER | IORING_SETUP_COOP_TASKRUN,
    };
    if (io_uring_queue_init_params(QD, &ring, &params) < 0) return -1;

    int fd = open(dev_path, O_RDONLY | O_DIRECT);
    if (fd < 0) return -1;
    if (io_uring_register_files(&ring, &fd, 1) < 0) return -1;

    struct iovec iovs[QD];
    for (int i = 0; i < QD; i++) {
        if (posix_memalign(&iovs[i].iov_base, BLK_SZ, BLK_SZ) != 0) return -1;
        iovs[i].iov_len = BLK_SZ;
    }
    if (io_uring_register_buffers(&ring, iovs, QD) < 0) return -1;

    // Enqueue 64 random/striped 4KiB O_DIRECT NVMe reads in Ring 3 (0 syscalls here!)
    for (int i = 0; i < QD; i++) {
        struct io_uring_sqe *sqe = io_uring_get_sqe(&ring);
        io_uring_prep_read_fixed(sqe, /*fixed_fd_idx=*/0, iovs[i].iov_base,
                                 BLK_SZ, (off_t)i * BLK_SZ, /*buf_index=*/i);
        sqe->flags |= IOSQE_FIXED_FILE;
        sqe->user_data = (uint64_t)i;
    }

    // 1 single syscall submits all 64 SQEs AND waits until at least 64 CQEs complete!
    int ret = io_uring_submit_and_wait(&ring, QD);
    if (ret < 0) return ret;

    struct io_uring_cqe *cqe;
    unsigned head, completed = 0;
    io_uring_for_each_cqe(&ring, head, cqe) {
        if (cqe->res < 0) fprintf(stderr, "I/O slot %llu err: %d\n", cqe->user_data, cqe->res);
        completed++;
    }
    io_uring_cq_advance(&ring, completed); // Single release-store advances CQ head

    io_uring_unregister_buffers(&ring);
    io_uring_unregister_files(&ring);
    close(fd);
    io_uring_queue_exit(&ring);
    return 0;
}
```

---

## 7. Security & Production Postmortem: `io_uring` in Multi-Tenant Containers

> [!CAUTION] Why `io_uring_setup` Fails With `EPERM` Inside Default Docker/Kubernetes Pods
> Between 2021 and 2024, over 60% of high-severity Linux kernel privilege-escalation vulnerabilities (`CVE-2023-2598` physical page-table read/write via registered fixed buffers, `CVE-2022-29582` timer race) exploited complex async reference-counting paths inside `io_uring`—prompting Google to set **`sysctl kernel.io_uring_disabled = 2`** on GKE/COS/Android and Docker/`containerd` to block `io_uring_setup`, `io_uring_enter`, and `io_uring_register` in their default `RuntimeDefault` seccomp profile!

### Production Governance Pattern in 2027

- **Untrusted Multi-Tenant Pods / AI Code Sandboxes**: Keep `kernel.io_uring_disabled = 2` (or `1` allowing only a dedicated `io_uring_group` GID) and block `io_uring_*` in `seccomp-bpf`—an untrusted container can exploit a single `io_uring` kernel bug even when `seccomp` blocks every other syscall, because `SQE` opcodes bypass `entry_SYSCALL_64` `seccomp_data` inspection!
- **Trusted Tier-0 Storage & Proxy Nodes (`ScyllaDB`, `Redpanda`, `RocksDB`, `Envoy`/`Monoio`)**: Run on dedicated Linux 6.6 LTS / 6.12 LTS node pools with `kernel.io_uring_disabled = 1`, grant the storage engine's supplementary `gid` matching `kernel.io_uring_group`, and attach an explicit Kubernetes `securityContext.seccompProfile` whitelisting `io_uring_setup`, `io_uring_enter`, and `io_uring_register` alongside **`IORING_REGISTER_RESTRICTIONS`** (which locks down allowed SQE opcodes inside the ring itself!).
