# Home Lab Hardware, ZFS Internals & Verified 3-2-1-1-0 Backups

> **Scope & Architectural Thesis**: Protecting irreplaceable life archives—multi-terabyte RAW photography catalogs, 4K family video masters, tax and property deeds, private Git repositories, and encrypted password vaults—is a **data durability engineering problem**, not a consumer gadget purchase. Replacement cost for a lost decade of family photos is effectively $\infty$. Resilient personal storage separates **local availability** (surviving disk failures without downtime via OpenZFS on Enterprise CMR hardware) from **cryptographic durability** (surviving ransomware, accidental `rm -rf`, electrical surges, and house fires via an immutable, air-gapped **3-2-1-1-0** architecture verified by automated quarterly bare-metal restore drills).

<doc-cards>
<doc-card icon="shield" title="Availability ≠ Backup">

RAID mirrors and parity arrays only guard against localized hardware death. Synchronous write propagation faithfully replicates `rm -rf`, filesystem corruption, and ransomware encryption across every drive in milliseconds.

</doc-card>
<doc-card icon="layers" title="End-to-End Merkle Integrity">

OpenZFS stores 256-bit checksums in **parent** block pointers (`blkptr_t`) rather than adjacent to data sectors—defeating silent bit rot, phantom writes, and misdirected controller I/O with automatic self-healing reads.

</doc-card>
<doc-card icon="lock" title="Immutable 3-2-1-1-0 Topology">

Combining pull-based ZFS replication (`syncoid`), client-side AES-256 deduplicated backups (`restic`), S3 **Object Lock Compliance Mode**, and offline cold disks ensures even a root-compromised NAS cannot destroy history.

</doc-card>
<doc-card icon="check" title="Zero-Assumption Restore Drills">

An untested backup is Schrödinger's data. Quarterly automated sandboxes decrypt, restore, checksum (`sha256sum`), and probe (`pg_restore`, `ffprobe`) real canary archives while a printed Break-Glass Binder eliminates Bus Factor = 1.

</doc-card>
</doc-cards>

---

## 1. Why RAID Is Availability, Not Backup

The single most destructive misconception in self-hosting is equating a multi-bay RAID NAS with a backup strategy. RAID (**Redundant Array of Independent Disks**) optimizes for **MTBF (Mean Time Between Failures)** and **uptime continuity (可用性)** when a physical drive fails. Backups optimize for **RPO (Recovery Point Objective)** and **point-in-time recoverability (数据持久性与可回溯性)** across logical, adversarial, electrical, and geographic failure domains.

When a storage array receives a `write(2)` or `unlink(2)` syscall, its contract is to commit that mutation atomically to every redundant member. That exact fidelity makes RAID completely blind to five catastrophic failure classes:

1. **Logical Human Error & Automation Bugs**: Running `rm -rf /mnt/tank/photos/*` in the wrong terminal pane, misplacing a trailing slash in `rsync -a --delete /empty/ /mnt/tank/archive/`, or corrupting an Immich/Lightroom SQLite catalog propagates across every mirror and parity stripe in $< 5\text{ ms}$. Hardware RAID executes your mistake with 99.999% reliability.
2. **Ransomware & Lateral Credential Compromise**: Modern ransomware targeting SMB/NFS shares or exploiting an exposed Docker socket/SSH key encrypts user files in place and drops a ransom note. A RAID controller sees valid authenticated block writes and dutifully computes fresh Reed-Solomon parity over the attacker's ciphertext. Even worse, if the attacker gains `root` on the NAS, local ZFS snapshots can be wiped with a single `zfs destroy -r tank@%` unless protected by **offsite pull replication** or **WORM Object Lock**.
3. **Correlated Electrical & Controller Catastrophes**: All disks in a NAS share a single **Power Supply Unit (PSU)**, a single **SATA/SAS backplane**, and a single **Host Bus Adapter (HBA)**. A failing PSU outputting $16\text{ V}$ on the $12\text{ V}$ rail blows the Transient Voltage Suppression (TVS) diodes across all eight drives simultaneously. Similarly, buggy HBA firmware or a bad PCIe riser can scribble zeroed sectors across every attached LUN at once.
4. **Physical Catastrophe & Theft**: Residential fire, burst overhead plumbing, seismic events, or a burglar unplugging the NAS chassis destroys every drive in the rack simultaneously. Critically, an external USB hard drive sitting permanently plugged into the back of the NAS shares **100% of the electrical, ransomware, and theft blast radius**.
5. **Silent Data Corruption (Bit Rot) & The RAID Write Hole**: Legacy hardware RAID-5/6 combined with non-checksumming filesystems (`ext4`, `XFS`, `NTFS`) cannot detect silent magnetic decay, cosmic-ray flips, or unlogged controller cache drops. Worse, during an unclean power loss mid-stripe update, data blocks may land on disk while parity blocks do not (**RAID-5/6 Write Hole**), silently corrupting unrelated data during a subsequent drive rebuild.

### Failure-Mode Blast-Radius Matrix

| Failure Scenario | Single Disk (`ext4`/`APFS`) | Hardware RAID 5/6 (`mdadm`/`PERC`) | ZFS RAIDZ2 + Local Snapshots | Cloud Sync (`rclone sync` / iCloud) | Immutable 3-2-1-1-0 (`ZFS` + `restic` + Object Lock + Cold Disk) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Single Drive Mechanical Failure** | Total Loss | Survives (Degraded) | Survives (Self-Healing) | Survives | Survives (Zero Downtime) |
| **Dual Drive Failure During Rebuild** | Total Loss | Total Loss (RAID5) / Survives (RAID6) | Survives (RAIDZ2) | Survives | Survives (Local + Offsite Restore) |
| **Silent Bit Rot / Phantom Write** | Silent Corruption | Silent Corruption (Write Hole) | **Auto-Detected & Repaired** | Propagates Corrupt Copy | **Auto-Detected & Repaired** |
| **Accidental `rm -rf` / Bad `rsync`** | Total Loss | Total Loss | **Instant Rollback** (`zfs rollback`) | Deletion Syncs to Cloud | **Instant Rollback + Offsite Recovery** |
| **Client SMB Ransomware (Non-Root)** | Encrypted | Encrypted | **Protected** (Read-Only Snapshots) | Ciphertext Syncs Over Originals | **Protected** (Snapshots + Immutable Versions) |
| **Root Compromise on Primary NAS** | Destroyed | Destroyed | Destroyed (`zfs destroy`) | Destroyed (API Token on Host) | **Survives** (S3 Compliance Lock + Air-Gap) |
| **PSU Surge / Backplane Short** | Destroyed | Destroyed | Destroyed | Survives | **Survives** (Offsite Peer + Cloud + Cold Disk) |
| **House Fire / Flood / Burglary** | Destroyed | Destroyed | Destroyed | Survives (If Account Intact) | **Survives** (Offsite + Safety Deposit Box) |

> [!WARNING]
> **Cloud Synchronization Is Not Backup**: Services like iCloud Drive, Google Drive, Dropbox, OneDrive, and cron-driven `rclone sync` are **bidirectional state synchronizers**. If a corrupted Lightroom catalog, truncated file, or ransomware-encrypted directory lands locally, the sync daemon faithfully overwrites the cloud copy within seconds. Unless the remote target enforces **versioned, append-only immutability** beyond the local machine's delete privileges, it fails the backup contract.

---

## 2. Storage Hardware Physics: Build the Foundation Right

Storage software cannot rescue defective storage physics. Four hardware decisions determine whether a home lab NAS runs reliably for a decade or suffers a catastrophic collapse during its first drive rebuild.

### 2.1 Why SMR Drives Destroy ZFS Resilvers (SMR vs. CMR/PMR)

Hard disk drives record magnetic bits in concentric circular tracks using one of two mutually exclusive geometries:

- **CMR / PMR (Conventional / Perpendicular Magnetic Recording)**: Every track sits separated by a guard band wide enough that the write head overwrites any single track independently without disturbing adjacent tracks. Random writes execute directly at platter speed ($\approx 150\text{–}260\text{ MB/s}$ sequential, $\approx 80\text{–}150\text{ IOPS}$ random).
- **SMR (Shingled Magnetic Recording 叠瓦式磁记录)**: Because magnetic write heads are physically wider than read heads, SMR overlaps adjacent tracks like roof shingles to squeeze 15–25% more areal density onto the same platter. Reading a track is fast, **but modifying a single 4 KiB sector inside a shingled band destroys the overlapping tracks beneath it**.

On **Drive-Managed SMR (DM-SMR)** consumer drives, the drive's internal firmware hides this geometry behind an on-platter **CMR Media Cache** (typically 20–40 GB) plus an internal Indirection Table (similar to an SSD FTL). While light desktop bursts hit the CMR cache at 180 MB/s, sustained random or high-queue-depth writes—precisely what occurs during a **ZFS resilver** or heavy metadata flush—exhaust the CMR cache. The drive must then perform an internal **Read-Modify-Write (RMW) of entire 256 MB shingled zones**:

1. Sustained write throughput collapses from **180 MB/s to 2–15 MB/s**.
2. Internal firmware garbage collection stalls active SATA/NCQ commands for **8–30+ seconds**.
3. The Linux kernel's SCSI/libata error handler (`eh_timeout`, default 30 s) or ZFS's `zio_deadman` detects unresponsive I/O, resets the SATA link, logs `WRITE FPDMA QUEUED` timeouts, and kicks the drive out of the vdev as `FAULTED`—even though the drive is mechanically "healthy."
4. In a degraded RAIDZ1 pool, an SMR replacement drive stalling for 5–7 days multiplies the probability of a second drive failing before the resilver finishes.

> [!IMPORTANT]
> **Mandatory Drive Procurement Rule**: Exclusively buy **CMR (Conventional Magnetic Recording)** enterprise or NAS-class helium drives with **TLER / ERC (Time-Limited Error Recovery / Error Recovery Control)** enabled—such as **Seagate Exos X18/X20/X24**, **WD Ultrastar DC HC550/HC570**, **WD Red Plus/Pro** (avoiding early 2–6 TB `WDx0EFAX` SMR models), or **Toshiba MG09/MG10**. TLER caps a drive's internal bad-sector retry loop at **7 seconds** instead of 120+ seconds so ZFS receives the read error promptly, reconstructs the block from parity, and rewrites the sector without kicking the disk offline. Always cross-check exact model numbers against manufacturer datasheets and verify `trim` / `ZBC` support isn't masquerading as DM-SMR.

### 2.2 HBA in IT Mode vs. Hardware RAID Controllers

ZFS integrates the volume manager, RAID layer, and filesystem into a single unified architecture. Placing a **Hardware RAID controller** (Dell PERC H730, HPE Smart Array, LSI MegaRAID in IR/RAID mode) underneath ZFS—even configured as individual single-disk `RAID0` virtual disks—creates four fatal hazards:

- **Blocked Direct Disk Visibility**: ZFS cannot inspect raw SMART attributes (`smartctl`) reliably without vendor-specific pass-through hacks (`-d megaraid,N`), and disk serial numbers are masked behind controller virtual GUIDs.
- **Lied-About Write Barriers**: Hardware RAID cards with onboard DRAM caches frequently acknowledge `SYNCHRONIZE CACHE (10)` / `FUA` commands before data reaches platters, violating ZFS's CoW atomic commit ordering.
- **Proprietary Metadata Lock-In**: If the RAID controller dies five years later, you must source an identical controller generation with compatible firmware to read its on-disk DDF metadata before ZFS can even see its vdev labels.
- **Double-Caching Overhead**: Controller firmware consumes latency scheduling I/O against its own heuristics, fighting ZFS's elevator and I/O scheduler (`zio_io_queue`).

**The Gold Standard**: Install a dedicated **LSI / Broadcom SAS Host Bus Adapter flashed to IT Mode (Initiator Target)**—e.g., **LSI 9300-8i** (`SAS3008`, PCIe 3.0 x8, 12 Gbps SAS/6 Gbps SATA), **9400-8i** (`SAS3408`), or **9500-8i** (`SAS3808`, PCIe 4.0 x8, lower power draw & ASPM friendly)—running the mainline Linux `mpt3sas` driver. Ensure active airflow across the HBA heatsink; server SAS chips were designed for high-static-pressure 2U chassis and will thermally throttle or drop drives past $85\,^\circ\text{C}$ in quiet tower cases.

### 2.3 ECC Memory: Separating Fact from Folklore

Online forums frequently claim "ZFS without ECC RAM causes a *scrub of death* that wipes your entire pool." OpenZFS co-founder **Matthew Ahrens** explicitly debunked that myth: ZFS does not rely on ECC any more than `ext4` or `XFS`, and a single corrupted RAM bit during a scrub cannot overwrite healthy disk blocks because ZFS verifies checksums against the *stored* parent pointer before healing.

**However, ECC (Error-Correcting Code) RAM still earns its cost on an archival NAS for a concrete systems reason**: ZFS caches dirty data in RAM for up to 5 seconds (`zfs_txg_timeout`) *before* computing the block's Fletcher4/SHA-256 checksum and flushing the TXG to disk. If a cosmic ray or degrading DRAM cell flips a bit in host memory **prior to checksum computation**, ZFS computes a cryptographically valid checksum over the already-corrupted payload and permanently seals that corruption into your Merkle tree—and replicates it to every backup!

| Platform Tier | Recommended ECC Hardware Path | Idle Wall Power | Notes |
| :--- | :--- | :---: | :--- |
| **Compact Prosumer ECC** | AMD Ryzen PRO / Ryzen 5000–7000 + ASRock Rack / ASUS Pro WS board + **DDR4/DDR5 Unbuffered ECC (UDIMM)** | 25–45 W | Verify motherboard QVL enables real SEC-DED ECC reporting (`edac-util -v`), not silent fallback. |
| **Workstation / Entry Server** | Intel Xeon E-2300 / E-2400 (W680 chipset) or Core i3-12100/13100 on W680 + **ECC UDIMM** | 20–40 W | Retains Intel Quick Sync iGPU for Immich/Jellyfin hardware transcoding *plus* genuine ECC! |
| **Enterprise Used Rack** | Supermicro X11/X12 + Xeon Scalable / EPYC + **Registered ECC (RDIMM)** + IPMI BMC | 65–130 W | Cheap 128–256 GiB RDIMM kits; out-of-band KVM via IPMI; higher idle electricity cost. |

### 2.4 Power Conditioning (UPS + `nut`) & Drive Thermal Envelope

Unclean power loss cannot corrupt a CoW ZFS pool structure (thanks to atomic Uberblock commits), *but* it causes data loss of uncommitted async TXGs (up to 5 seconds of writes), aborts active SQLite/PostgreSQL transactions if `fsync()` was disabled, and subjects spinning platters to violent emergency head retracts.

- **Pure Sine Wave UPS**: Use an APC Smart-UPS or CyberPower PFC Sinewave unit sized to hold the NAS + switch + router at 20–40% load for 15+ minutes. Active-PFC server PSUs can drop out instantly on cheap simulated/stepped-sinewave UPS units during line-to-battery switchover.
- **Automated Graceful Shutdown via `nut` (Network UPS Tools)**: Connect the UPS via USB HID (`usbhid-ups`) to the NAS and configure `upsmon` to trigger `systemctl poweroff` as soon as battery charge hits **35%** or runtime drops below **300 seconds**, leaving ample headroom to flush dirty TXGs cleanly and handle a second outage before the battery recharges.
- **Thermal Discipline**: Backblaze's fleet failure datasets and Google's disk reliability study confirm that sustained drive temperatures between **$28\,^\circ\text{C}$ and $42\,^\circ\text{C}$** minimize wear. Avoid aggressive spindown/spinup cycles (`hdparm -B 127`) on 24/7 enterprise helium drives; thermal expansion cycling stresses spindle bearings far more than continuous steady-state rotation.

---

## 3. ZFS Copy-on-Write Internals & Pool Design

OpenZFS merges traditional block-layer RAID (`mdadm`), volume management (`LVM`), and the POSIX filesystem (`ext4`) into one vertically integrated storage engine. Because the allocator understands filesystem metadata and live block liveness, ZFS achieves guarantees impossible in layered stacks.

### 3.1 Copy-on-Write (CoW), TXGs & Atomic Uberblock Commits

Traditional filesystems overwrite modified blocks in place. If power fails halfway through updating an inode, journal, or RAID-5 parity stripe, on-disk structures fall out of sync.

ZFS **never overwrites live data in place**. Every write follows a strict four-stage **Transaction Group (TXG)** pipeline:

1. **Open / Quiescing Phase (RAM)**: Incoming writes buffer in host memory inside the open TXG (flushed every `zfs_txg_timeout = 5` seconds or when dirty bytes exceed `zfs_dirty_data_sync_percent`, default 20% of `zfs_dirty_data_max`). ZFS coalesces random writes into large contiguous sequential I/Os.
2. **Data & Indirect Block Allocation**: The Space Map Allocator picks unused free slabs on disk and writes the new data blocks (plus parity strips for RAIDZ). None of the existing live blocks are touched.
3. **Bottom-Up Merkle Tree Update**: Because the leaf data blocks moved to new physical DVAs (Data Virtual Addresses), their parent indirect blocks must be rewritten to new free locations with updated pointers and freshly computed 256-bit checksums. This cascade propagates upward to the root **Meta Object Set (MOS)**.
4. **Atomic Uberblock Commit**: Once all new blocks and indirects are flushed (`SYNCHRONIZE CACHE`), ZFS writes a single sector-aligned **Uberblock** (`txg = N + 1`) into the next slot of the circular Uberblock ring inside all **four 256 KiB Vdev Labels** (`L0`, `L1` at the start of every disk; `L2`, `L3` at the end of every disk).

If power is yanked at millisecond 4,999 before the Uberblock lands, the pool mounts cleanly on `txg = N`—the previous consistent state—with **zero `fsck` required** and **zero RAID-5/6 write hole**, because partial stripes in unreferenced free space simply cease to exist.

### 3.2 End-to-End Merkle-Tree Checksums (Defeating Silent Bit Rot)

Why doesn't ZFS store a block's checksum right next to the block on disk (as hardware T10-DIF or naïve block filesystems do)? Because co-located checksums fail against **phantom writes** (the drive silently dropped the write, leaving old data *and* its matching old checksum intact) and **misdirected writes** (the HBA wrote block $A$ onto block $B$'s LBA, leaving valid data + valid checksum at the wrong address).

ZFS solves all three corruption classes simultaneously by storing each child block's checksum inside its **parent's 128-byte Block Pointer (`blkptr_t`)**, forming a self-verifying **Merkle Tree** rooted at the Uberblock:

```text
                      +-----------------------------------------------+
                      |  Uberblock (txg = 481920, ring slot 17/32)    |
                      |  Root blkptr_t -> DVA(vdev0:0x1A40)           |
                      |  Checksum: SHA-256 / Fletcher4 of MOS Root    |
                      +-----------------------+-----------------------+
                                              | verifies on read
                                              v
                      +-----------------------------------------------+
                      |  Meta Object Set (MOS) & Dataset Objset       |
                      |  Contains blkptr_t[] to all dnodes (inodes)   |
                      +-----------------------+-----------------------+
                                              | verifies on read
                                              v
                      +-----------------------------------------------+
                      |  Indirect Block (L1) for /tank/photos/RAW.dng |
                      |  blkptr_t[0]: DVA(stripe 0), CKSUM=0x9f3a...  |
                      |  blkptr_t[1]: DVA(stripe 1), CKSUM=0x4c1b...  |
                      +-----------+-----------------------+-----------+
                                  |                       |
                                  v                       v
                  +--------------------------+  +--------------------------+
                  |  Data Block 0 (1 MiB)    |  |  Data Block 1 (1 MiB)    |
                  |  Read from Disk -> OK    |  |  BIT ROT DETECTED!       |
                  |  hash(data) == 0x9f3a... |  |  hash(data) != 0x4c1b... |
                  +--------------------------+  +------------+-------------+
                                                             |
                                                             v (Self-Healing Read)
                                                +--------------------------+
                                                | 1. Reconstruct via RAIDZ |
                                                |    parity or Mirror copy |
                                                | 2. Verify == 0x4c1b...   |
                                                | 3. Overwrite bad sector  |
                                                | 4. Increment CKSUM count |
                                                +--------------------------+
```

Every single read verifies the block against its parent's checksum before returning bytes to userspace. Because cold archival photos might sit unread for years, a scheduled **monthly `zpool scrub`** sequentially reads *every* live block across the entire pool, triggering the exact same self-healing pipeline before a second silent corruption can degrade parity.

### 3.3 RAIDZ1 / RAIDZ2 vs. Striped Mirrors: Resilvering Physics & URE Math

Choosing a vdev topology is a quantitative trade-off between **storage efficiency**, **random IOPS**, **resilver duration**, and **Uncorrectable Read Error (URE) survival probability**.

Enterprise SATA/SAS CMR drives specify a non-recoverable **Bit Error Rate ($\text{BER}$)** of $10^{-15}$ (1 uncorrectable bit error per $10^{15}\text{ bits} \approx 125\text{ TB}$ read), whereas consumer desktop SATA drives specify $\text{BER} = 10^{-14}$ ($\approx 12.5\text{ TB}$ read). When a disk fails in a RAIDZ1 vdev containing $N$ drives of capacity $C$, rebuilding the replacement drive requires reading all surviving $N - 1$ drives (at pool utilization $u \in (0, 1]$):

$$
N_{\text{bits}} = 8 \times 10^{12} \cdot u \cdot (N - 1) \cdot C_{\text{TB}}
$$

The probability of encountering **at least one URE** during a degraded resilver is governed by the binomial survival complement:

$$
P(\text{URE} \ge 1) = 1 - (1 - \text{BER})^{N_{\text{bits}}} \approx 1 - e^{-\text{BER} \cdot N_{\text{bits}}}
$$

Consider a realistic $6 \times 16\text{ TB}$ **RAIDZ1** pool at $u = 80\%$ utilization ($64\text{ TB}$ of allocated raw data across 5 surviving drives, so $N_{\text{bits}} = 5.12 \times 10^{14}\text{ bits}$):

- On **Consumer SATA ($\text{BER} = 10^{-14}$)**: $P(\text{URE} \ge 1) \approx 1 - e^{-5.12} \approx \mathbf{99.4\%}$.
- On **Enterprise CMR ($\text{BER} = 10^{-15}$)**: $P(\text{URE} \ge 1) \approx 1 - e^{-0.512} \approx \mathbf{40.1\%}$.

*(Nuance: Unlike legacy hardware RAID-5 where a single URE often aborts the entire array rebuild, ZFS isolates the damage to the single affected file block and finishes resilvering the rest of the pool. Even so, losing **any** irreplaceable file or suffering a second mechanical drive death during a 36-hour RAIDZ1 resilver is unacceptable for archival pools above 4 TB per disk.)*

#### Topology Performance & Capacity Equations

Let a pool contain $V$ identical vdevs, each built from $N$ disks of raw capacity $C$, random IOPS $I_{\text{disk}}$, and sequential throughput $B_{\text{disk}}$:

| Vdev Topology | Fault Tolerance (per vdev) | Usable Capacity (Before Slop/Padding) | Random Read IOPS | Random Write IOPS | Resilver Behavior & Expansion Economics |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Striped 2-Way Mirrors** ($V$ pairs, $2V$ disks) | 1 disk per pair (up to $V$ total if in distinct pairs) | $V \cdot C$ (50% efficiency) | $\approx 2V \cdot I_{\text{disk}}$ | $\approx V \cdot I_{\text{disk}}$ | **Fastest resilver** (pure 1:1 sequential read from mirror partner, zero parity math). Expand cheaply 2 disks at a time. **Best for VMs, Docker, PostgreSQL.** |
| **RAIDZ1** (Single vdev of $N$ disks) | 1 disk | $(N - 1) \cdot C$ | $\approx 1 \cdot I_{\text{disk}}$ | $\approx 1 \cdot I_{\text{disk}}$ | **Avoid for disks $\ge 8\text{ TB}$** on archival data; zero redundancy margin during multi-day resilvers. Acceptable only for scratch/NVMe pools. |
| **RAIDZ2** (Single vdev of $N$ disks; sweet spot $N = 6\text{–}10$) | **2 disks** | $(N - 2) \cdot C$ (67–80% efficiency) | $\approx 1 \cdot I_{\text{disk}}$ | $\approx 1 \cdot I_{\text{disk}}$ | High sequential throughput ($(N-2) \cdot B_{\text{disk}}$); survives 1 drive failure + URE or 2 simultaneous drive deaths. **Gold standard for life archives & media.** |
| **RAIDZ3** (Wide vdev of $N = 11\text{–}12+$ disks) | **3 disks** | $(N - 3) \cdot C$ | $\approx 1 \cdot I_{\text{disk}}$ | $\approx 1 \cdot I_{\text{disk}}$ | Worthwhile only for ultra-wide 12+ bay cold archive chassis where drive replacement lead times exceed weeks. |

> [!TIP]
> **OpenZFS 2.3+ RAIDZ Expansion Caveat**: OpenZFS 2.3 finally introduced online **RAIDZ Expansion** (`zpool attach tank raidz2-0 /dev/disk/by-id/...`), letting you widen a 6-wide RAIDZ2 to 7-wide one disk at a time. Know the physics caveat: **existing pre-expansion stripes retain their old data-to-parity ratio** (e.g., 4:2 instead of 5:2) until the data is rewritten (`zfs send | zfs recv` or in-place rebalance script), and `zpool list` space accounting reflects the blended ratio.

### 3.4 `ashift`, `recordsize` & Dataset Property Tuning

Two properties govern 90% of ZFS storage efficiency and write amplification:

1. **`ashift` (Sector Size Exponent, $2^{\text{ashift}}$ bytes — IMMUTABLE per vdev)**:
   - Modern HDDs use **4096-byte physical sectors** (4Kn or 512e pretending to be 512 B for legacy BIOSes). Always explicitly pass **`-o ashift=12`** ($2^{12} = 4096\text{ B}$) at `zpool create` time; never trust drive firmware autodetection, because many 512e drives lie and report 512-byte sectors, tricking ZFS into `ashift=9` and inflicting severe Read-Modify-Write penalties forever.
   - For enterprise NVMe/SSD pools with 8 KiB internal flash pages (e.g., older Samsung PM/Intel DC series), `-o ashift=13` ($8192\text{ B}$) reduces SSD write amplification at a modest small-file space cost.
2. **`recordsize` (Maximum Logical Block Size — Mutable per Dataset)**:
   - `recordsize` is an **upper bound**, not a fixed allocation size—a 4 KiB file still occupies only 4 KiB on disk. However, once a file grows past `recordsize`, ZFS splits it into `recordsize`-sized blocks.
   - If a database performs an 8 KiB random update inside a 128 KiB ZFS record, ZFS must **read 128 KiB, decompress it, modify 8 KiB, recompress 128 KiB, recompute parity, and write a brand-new 128 KiB CoW block**—a **16x write amplification** disaster!

| Workload / Dataset | `recordsize` / `volblocksize` | `compression` | `atime` | `logbias` | Rationale |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **RAW Photos, 4K Video, ISOs, Restic Blobs** (`tank/media`, `tank/photos`) | **`1M`** | `zstd-3` (or `lz4` for already-compressed MP4/HEVC) | `off` | `throughput` | Slashes indirect block metadata by 8x vs `128K`, maximizes sequential throughput, and improves RAIDZ stripe alignment efficiency. |
| **Documents, Git Repos, Codebases** (`tank/documents`, `tank/repos`) | **`128K`** (default) | **`zstd-3`** | `off` | `latency` | High compressibility (2.5–4x ratio on text/JSON/PDFs) with crisp random access for Git packfiles. |
| **PostgreSQL Data (`PGDATA`)** (`tank/db/pgdata`) | **`8K`** (matches `BLCKSZ=8192`) | **`lz4`** | `off` | `latency` (with PLP SLOG) / `throughput` (no SLOG) | Eliminates 16x partial-record RMW amplification. Set `full_page_writes = off` *only* if `recordsize=8K` strictly matches `BLCKSZ` so CoW guarantees tear-free atomic 8 KiB pages. |
| **PostgreSQL WAL (`pg_wal`)** (`tank/db/pgwal`) | **`128K`** | `lz4` | `off` | `latency` | Sequential append-only write stream; separating `pg_wal` lets you exclude WAL from snapshots or isolate sync latency. |
| **MySQL / InnoDB** (`tank/db/mysql`) | **`16K`** (matches InnoDB page) | `lz4` | `off` | `latency` | Aligns 1:1 with InnoDB's 16 KiB pages; disable `innodb_doublewrite` only after validating atomic 16 KiB CoW alignment. |
| **KVM / Proxmox VM Disks (`zvol`)** | `volblocksize=16K` or `64K` | `lz4` | N/A | `latency` | `volblocksize` is set at `zvol` creation; pair with **Striped Mirrors**, never RAIDZ, to avoid parity padding bloat on 4K–16K VM I/O. |

### 3.5 ARC RAM Behavior & Debunking L2ARC / SLOG Myths

ZFS achieves extraordinary read speeds through the **ARC (Adaptive Replacement Cache)** residing in host DRAM. Unlike a naive Linux page cache LRU (where a single sequential scan—such as Plex indexing or `rsync`—flushes hot filesystem metadata out of RAM), ARC maintains **four dynamically balanced lists**:

- **MRU (Most Recently Used)** & **MFU (Most Frequently Used)** in live RAM, plus
- **MRU Ghost** & **MFU Ghost** (tracking metadata hashes of recently evicted blocks).

When a hit occurs in a ghost list, ARC dynamically shifts the target split $p$ between MRU and MFU, giving scan-resistant caching automatically. On Linux, OpenZFS defaults `zfs_arc_max` to 50% of host RAM (which can be tuned via `/etc/modprobe.d/zfs.conf` on dedicated NAS appliances up to 70–80%, or capped lower on hypervisors running Proxmox VMs).

Two persistent home lab myths waste hundreds of dollars on NVMe drives and actively **degrade** storage performance or durability:

> [!WARNING]
> **Myth #1: "Slap a 1 TB NVMe L2ARC into my 16 GiB RAM NAS to speed up ZFS."**
> **Reality**: L2ARC (Level-2 ARC) is **not free**. Every block cached on the L2ARC SSD requires an index header (`l2arc_buf_hdr_t`, roughly **70–100 bytes**) resident in **primary RAM ARC**. Indexing a 1 TB L2ARC filled with 8 KiB–16 KiB blocks consumes **6–12 GiB of precious host RAM**, starving the nanosecond-speed primary ARC to feed a microsecond-speed SSD! **Rule**: Never add an L2ARC until you have maxed out motherboard RAM ($\ge 64\text{–}128\text{ GiB}$) *and* `arc_summary` proves a sustained ARC hit ratio $< 85\%$ with high MFU eviction. Even then, set `secondarycache=metadata` and `l2arc_mfuonly=1`.

> [!WARNING]
> **Myth #2: "An NVMe SLOG acts as a write cache that accelerates my 10 GbE SMB file uploads."**
> **Reality**: **False.** The **ZIL (ZFS Intent Log)** and its dedicated hardware device **SLOG (Separate Intent Log)** are **only** touched by **synchronous writes** (`O_SYNC`, `O_DSYNC`, `fsync()`, NFS sync exports, PostgreSQL WAL commits, ESXi/Proxmox VM disk flushes). Standard asynchronous writes (SMB/CIFS file drops from macOS/Windows, Plex/Immich bulk media imports) **completely bypass the SLOG** and coalesce directly in RAM TXGs!
>
> Worse, the SLOG is **write-only during normal operation** (it is only read on boot after an unclean crash to replay un-flushed TXGs) and must hold at most ~10 seconds of line-rate writes (e.g., $10\text{ Gbps} \times 10\text{ s} \approx 12.5\text{ GB}$). Installing a consumer QLC/TLC NVMe **without hardware PLP (Power-Loss Protection tantalum capacitors)** as a SLOG causes two disasters: (1) consumer drives lie about flush commands or stall catastrophically on synchronous 4K `fsync()` QD1 latency, making sync writes *slower* than spinning rust; (2) continuous sync-write amplification destroys consumer flash endurance (TBW) in months. Only **enterprise PLP NVMe or Intel Optane** (`P1600X`, `P4801X`, `Micron 7450 PRO`) belongs in a SLOG.

**What *Actually* Accelerates Home Lab Photo & Repo Libraries? — A Mirrored `special` Allocation Vdev**:
If your pool hosts 5 million small files (RAW photo sidecars, Immich thumbnails, Git objects), adding a **mirrored enterprise SSD `special` vdev** (`zpool add tank special mirror /dev/disk/by-id/nvme-A /dev/disk/by-id/nvme-B`) stores all ZFS metadata (dnodes, indirects, directory entries) and optionally small file blocks (`zfs set special_small_blocks=32K tank/photos`) directly on low-latency NVMe. Directory traversals (`find`, `rsync`, `restic` scans) jump from 15 minutes to 10 seconds. **Critical constraint**: Losing the `special` vdev destroys the entire pool, so its redundancy must match or exceed your main vdev (2-way mirror for RAIDZ1/mirrors; **3-way mirror** for RAIDZ2 pools).

### 3.6 Production ZFS Pool Creation, Scrubbing & `sanoid`/`syncoid` Replication

Never create a ZFS pool using volatile kernel device letters (`/dev/sda`, `/dev/sdb`), which permute across reboots or HBA firmware updates. Always reference persistent WWN or `/dev/disk/by-id/` paths:

```bash
# 1. Create a 6-wide RAIDZ2 archival pool using immutable /dev/disk/by-id paths
sudo zpool create -f \
  -o ashift=12 \
  -o autotrim=off \
  -O acltype=posixacl \
  -O xattr=sa \
  -O dnodesize=auto \
  -O normalization=formD \
  -O compression=zstd-3 \
  -O atime=off \
  -O mountpoint=none \
  tank raidz2 \
    /dev/disk/by-id/wwn-0x5000c500d1a00001 \
    /dev/disk/by-id/wwn-0x5000c500d1a00002 \
    /dev/disk/by-id/wwn-0x5000c500d1a00003 \
    /dev/disk/by-id/wwn-0x5000c500d1a00004 \
    /dev/disk/by-id/wwn-0x5000c500d1a00005 \
    /dev/disk/by-id/wwn-0x5000c500d1a00006

# 2. Create workload-tuned datasets (with ZFS native AES-256-GCM encryption on sensitive vaults)
sudo zfs create -o mountpoint=/srv/tank/photos -o recordsize=1M -o compression=lz4 tank/photos
sudo zfs create -o mountpoint=/srv/tank/media  -o recordsize=1M -o compression=lz4 tank/media

sudo zfs create \
  -o mountpoint=/srv/tank/vault \
  -o recordsize=128K \
  -o compression=zstd-3 \
  -o encryption=aes-256-gcm \
  -o keyformat=passphrase \
  -o keylocation=prompt \
  tank/vault

sudo zfs create -o mountpoint=/srv/tank/pgdata -o recordsize=8K -o compression=lz4 tank/pgdata

# 3. Verify pool geometry, ashift, and ARC limits
zpool status -P tank
zdb -C tank | grep ashift
arc_summary -s arc

# 4. Cap ARC cleanly on a 64 GiB multi-purpose Linux host (40 GiB max)
echo "options zfs zfs_arc_max=42949672960" | sudo tee /etc/modprobe.d/zfs.conf
sudo update-initramfs -u
```

#### Automated Snapshots (`sanoid`) & Zero-Destroy Pull Replication (`syncoid`)

Snapshots in ZFS are **zero-copy, instant, read-only point-in-time references** to a historical Uberblock tree; they consume disk space only as live blocks diverge from the snapshot. Pairing **`sanoid`** (policy-driven snapshot lifecycle manager) with **`syncoid`** (block-level incremental `zfs send -I | zfs receive` over SSH/WireGuard) replicates gigabytes of delta changes in seconds without ever walking a single file directory tree!

**Critical Security Pattern — Pull-Based Replication with Least-Privilege `zfs allow`**:
Never push backups from Primary NAS (`root@nas-primary`) to Offsite Peer NAS (`root@nas-offsite`) using an SSH key stored on the primary NAS; if ransomware compromises `nas-primary`, the attacker logs into `nas-offsite` and wipes every replica. Instead, **invert the trust boundary**:

1. `nas-offsite` initiates an inbound WireGuard + SSH connection *to* `nas-primary` as an unprivileged user (`zfs-repl`).
2. On `nas-primary`, delegate **read-only send** rights (`zfs allow -u zfs-repl hold,send,snapshot tank`).
3. On `nas-offsite`, delegate **append-only receive** rights (no `destroy` permission!), letting local `sanoid` on `nas-offsite` independently prune expired snapshots.

```ini
# /etc/sanoid/sanoid.conf on nas-primary
[tank/photos]
    use_template = archive
    recursive = yes

[tank/vault]
    use_template = critical
    recursive = yes

[template_archive]
    frequently = 0
    hourly = 24
    daily = 30
    monthly = 12
    yearly = 3
    autosnap = yes
    autoprune = yes

[template_critical]
    frequently = 4        # Every 15 minutes
    hourly = 48
    daily = 60
    monthly = 12
    yearly = 5
    autosnap = yes
    autoprune = yes
```

```bash
# On nas-primary: grant read-only send delegation (cannot modify or destroy live data)
sudo zfs allow -u zfs-repl hold,send tank/photos tank/vault

# On nas-offsite (executed via systemd timer every hour over WireGuard):
# Pulls incremental raw encrypted ZFS streams (-w / --sendoptions="w") so nas-offsite
# stores ciphertext without ever possessing the tank/vault decryption key!
syncoid \
  --no-privilege-elevation \
  --no-sync-snap \
  --sendoptions="w" \
  --recvoptions="u" \
  --sshkey=/etc/syncoid/id_ed25519 \
  --bwlimit=10M \
  zfs-repl@100.64.0.10:tank/vault \
  backup-pool/replicas/nas-primary/vault
```

Notice `--sendoptions="w"` (**Raw Send**): ZFS replicates the encrypted `tank/vault` blocks, IVs, and MACs byte-for-byte directly from disk **without decrypting them on the wire or on the remote host**. Even if your relative's offsite peer NAS is physically stolen, the thief gets authenticated AES-256-GCM ciphertext and zero plaintext.

---

## 4. Storage Platform Trade-offs: TrueNAS SCALE vs. Unraid vs. Synology DSM

Not every home lab has the same hardware budget, power envelope, or operational tolerance. Evaluating storage platforms along architectural primitives avoids dogmatic choices.

| Engineering Dimension | TrueNAS SCALE (OpenZFS / Debian) | Unraid (Parity Array + Optional ZFS) | Synology DSM (SHR / `mdadm` + Btrfs) |
| :--- | :--- | :--- | :--- |
| **Underlying Storage Engine** | Pure OpenZFS (CoW, RAIDZ1/2/3, Striped Mirrors) | Independent XFS/Btrfs/ZFS data disks + 1–2 dedicated parity disks via `shfs` FUSE overlay (+ native ZFS pools in Unraid 7+) | Linux `mdadm` RAID slices + LVM + patched Btrfs (SHR / SHR-2) |
| **Mixed Drive Capacity Flexibility** | Low (vdev limited by smallest disk until all members replaced; OpenZFS 2.3 adds single-disk width expansion) | **Highest** (freely mix 4 TB + 8 TB + 18 TB; parity drive simply must be $\ge$ largest data drive) | **High** (SHR automatically slices heterogeneous drives into stacked RAID1/5/6 segments) |
| **End-to-End Bit-Rot Self-Healing** | **Native, Per-Block Merkle Tree** (auto-heals on read & scrub) | **No** on classic parity array (Dynamix plugin detects hashes only; no auto-repair). **Yes** if using Unraid ZFS pool. | **Yes** (Synology patched Btrfs to query `mdadm` parity strips on checksum mismatch—unique vs stock Linux) |
| **Aggregate Throughput & IOPS** | **High** (striped across vdevs; saturates 10–40 GbE easily via ARC + parallel spindles) | **Single-Disk Speed** on array reads/writes (mitigated via NVMe Cache Pools + Mover cron) | Medium-High (limited by appliance PCIe/NIC slots; 10 GbE add-in card required) |
| **Idle Power & Acoustics** | Higher (all disks in a RAIDZ vdev spin up together on access) | **Best** (only the single disk holding the accessed file spins up; idle drives sleep) | Excellent (compact 15–45 W appliance footprint, low-noise fan curves) |
| **Catastrophic >2 Disk Failure Survival** | Total vdev loss (must restore from backup) | **Graceful Partial Survival** (surviving disks remain standard readable XFS mounts; only failed disks' files are lost) | Total volume loss (must restore from backup) |
| **Hardware Lock-In & ECC Support** | Zero lock-in; runs on any x86_64 ECC server | Zero lock-in; USB-booted licensing ($49–$249) | High vendor lock-in (increasingly strict Synology-branded drive HCL policies; ECC limited to higher models) |
| **Ideal Workload Fit** | **Irreplaceable life archives**, VM/DB storage, high-throughput editing, Staff-grade ZFS replication | Plex/Jellyfin media libraries with heterogeneous spare drives, low-power apartment setups | Low-maintenance turnkey family NAS, non-technical offsite peer node at parents' house |

<doc-tabs>
<doc-tab title="When TrueNAS SCALE (OpenZFS) Wins">

Choose **TrueNAS SCALE** (or bare Debian/Proxmox + OpenZFS) whenever **cryptographic data integrity, instant CoW snapshots, and high-throughput replication** are non-negotiable. For irreplaceable photo/document archives and active self-hosted databases (Immich PostgreSQL, Paperless-ngx, Git servers), ZFS's end-to-end Merkle tree, native AES-256-GCM raw replication (`syncoid -w`), and elimination of the RAID write hole remain unmatched. Budget up front for matched CMR drives (e.g., 6 × 16 TB RAIDZ2 or 4 × 16 TB Striped Mirrors) and $\ge 32\text{–}64\text{ GiB}$ ECC RAM.

</doc-tab>
<doc-tab title="When Unraid Wins">

Choose **Unraid** when your workload is predominantly **large, immutable media files (movies, TV, anime)** accumulated incrementally over years on mismatched drive sizes in a noise- and power-constrained apartment. Unraid's killer feature is operational grace: idle disks spin down (saving 40–60 W continuous power), expanding capacity means dropping in one larger drive, and even a triple-drive failure leaves the remaining disks completely mountable on any Linux laptop. In Unraid 7+, the optimal hybrid layout puts **active apps, Immich DB, and critical family archives on a mirrored NVMe/CMR ZFS pool** while keeping bulk media on the spin-down parity array.

</doc-tab>
<doc-tab title="When Synology SHR/Btrfs Wins">

Choose **Synology DSM** as an **offsite peer backup target** (e.g., a compact 4-bay DS423+/DS923+ sitting quietly in a relative's living room running Tailscale + Hyper Backup / Borg / Restic SFTP) or when your household values appliance ergonomics over hardware tinkering. Synology's SHR-1/SHR-2 solves heterogeneous capacity allocation cleanly, and unlike stock Linux `Btrfs-on-mdadm`, Synology's kernel patch wires Btrfs data checksum mismatches directly into `mdadm` parity reconstruction—delivering legitimate bit-rot self-healing provided you enable **"Enable data checksum for advanced data integrity"** at Shared Folder creation time (disabled by default on older DSM versions!).

</doc-tab>
</doc-tabs>

---

## 5. Immutable 3-2-1-1-0 Backup Architecture

The classical 3-2-1 rule (3 copies, 2 media types, 1 offsite) was invented before credential-stealing ransomware routinely traversed SSH keys and deleted cloud buckets via stolen API tokens. Modern archival engineering enforces **3-2-1-1-0**:

- **3 Copies** of every irreplaceable byte (1 live primary + 2 independent backup copies).
- **2 Distinct Storage Media / Failure Domains** (e.g., local OpenZFS CMR array + Cloud S3 Object Storage / offline cold HDD).
- **1 Geographically Offsite Copy** located outside the local disaster radius (fire, flood, regional power/weather event, burglary).
- **1 Immutable or Air-Gapped Copy** that **cannot be modified or deleted even by `root` on the primary NAS**—enforced either cryptographically/administratively via **S3 Object Lock (Compliance Mode)** or physically via an **unplugged encrypted cold disk** stored offsite.
- **0 Unverified Errors**—every backup repository is continuously integrity-checked and proved restorable through automated quarterly restore drills.

### End-to-End 3-2-1-1-0 Replication & Immutability Topology

```html preview title="End-to-End 3-2-1-1-0 Replication & Immutability Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End 3-2-1-1-0 Replication &amp; Immutability Topology</title>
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
    svg { display: block; width: 100%; min-width: 980px; }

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
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>End-to-End 3-2-1-1-0 Replication &amp; Immutability Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 980 1392" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-hardware-zfs-storage-and-3-2-1-ba-0-title 01-hardware-zfs-storage-and-3-2-1-ba-0-desc">
        <title id="01-hardware-zfs-storage-and-3-2-1-ba-0-title">End-to-End 3-2-1-1-0 Replication &amp; Immutability Topology</title>
        <desc id="01-hardware-zfs-storage-and-3-2-1-ba-0-desc">Architecture diagram for End-to-End 3-2-1-1-0 Replication &amp; Immutability Topology illustrating relationships across Primary NAS (TrueNAS / OpenZFS) 6x16TB CMR RAIDZ2 · ECC RAM · UPS, ZFS CoW Read-Only Snapshots sanoid (1</desc>
        <defs>
          <pattern id="01-hardware-zfs-storage-and-3-2-1-ba-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="208" y="536" width="256" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="220" y="540" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="284" y="549" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 4: PHYSICAL AIR…</text>
        <path class="dd-line-accent" d="M 480,168 V 204 Q 480,212 472,212 H 303 Q 295,212 295,220 V 336" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 373,420 V 456 Q 373,464 381,464 H 604 Q 612,464 612,472 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 783,168 V 220 Q 783,228 775,228 H 624 Q 616,228 616,236 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 202,176 V 236 Q 202,244 210,244 H 289 a 6,6 0 0,1 12,0 H 610 a 6,6 0 0,1 12,0 H 868 Q 876,244 876,252 V 692 Q 876,700 868,700 H 517 Q 509,700 509,708 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1088 V 1116 Q 472,1124 464,1124 H 453 Q 445,1124 445,1132 V 1208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 717,168 V 252 Q 717,260 709,260 H 622 a 6,6 0 0,0 -12,0 H 377 Q 369,260 369,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,664 V 708 Q 608,716 600,716 H 515 a 6,6 0 0,0 -12,0 H 443 Q 435,716 435,724 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-muted" d="M 299,420 V 472 Q 299,480 307,480 H 328 Q 336,480 336,488 V 564" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path class="dd-line-link" d="M 476,884 V 916 Q 476,920 472,920 H 472 Q 468,920 468,924 V 988" fill="none" stroke="#2e5aa8" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 620,428 V 488 Q 620,496 628,496 H 884 Q 892,496 892,504 V 1132 Q 892,1140 884,1140 H 523 Q 515,1140 515,1148 V 1208" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,168 V 204 Q 480,212 472,212 H 303 Q 295,212 295,220 V 336"/>
        <rect class="dd-mask" x="340" y="193" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="388" y="202" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATOMIC COPY-ON…</text>
        <rect class="dd-mask" x="442" y="445" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="454" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CRASH-CONSISTEN…</text>
        <rect class="dd-mask" x="650" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="700" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ZFS RECV -U (CI…</text>
        <rect class="dd-mask" x="453" y="1160" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="503" y="1169" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS / FAIL TEL…</text>
        <rect class="dd-mask" x="493" y="241" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="250" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PULLS READ-ONLY…</text>
        <rect class="dd-mask" x="472" y="697" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="522" y="706" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TLS 1.3 PUSH (D…</text>
        <rect class="dd-mask" x="344" y="516" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="394" y="525" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUARTERLY MANUA…</text>
        <rect class="dd-mask" x="476" y="948" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="526" y="957" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUARTERLY DECRY…</text>
        <rect class="dd-mask" x="784" y="812" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="834" y="821" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONTHLY ZPOOL S…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Primary NAS (TrueNAS / OpenZFS), Pull-Only Syncoid Daemon, Write/List-O">
          <rect class="dd-mask" x="368" y="84" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="84" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary NAS (TrueNAS /</text>
          <text class="dd-txt-ink" x="480" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OpenZFS)</text>
          <text class="dd-txt-muted" x="480" y="155" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">6x16TB CMR RAIDZ2 · ECC RAM · UPS</text>
          <rect class="dd-mask" x="644" y="84" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="84" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="666" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="750" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pull-Only Syncoid Daemon</text>
          <text class="dd-txt-muted" x="750" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Initiates Inbound SSH over</text>
          <text class="dd-txt-muted" x="750" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tailscale/WG</text>
          <rect class="dd-mask" x="88" y="76" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="112" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="202" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Write/List-Only App Key on</text>
          <text class="dd-txt-ink" x="202" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NAS</text>
          <text class="dd-txt-muted" x="202" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DeleteObject / BypassGovernance -&gt;</text>
          <text class="dd-txt-muted" x="202" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HTTP 403</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ZFS CoW Read-Only Snapshots, Peer ZFS Pool (Append-Only Delegation)">
          <rect class="dd-mask" x="216" y="336" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="216" y="336" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="224" y="342" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="240" y="351" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="332" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZFS CoW Read-Only Snapshots</text>
          <text class="dd-txt-muted" x="332" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sanoid (15m / Hourly / Daily /</text>
          <text class="dd-txt-muted" x="332" y="406" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Monthly)</text>
          <text class="dd-wm-accent" x="440" y="414" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="500" y="328" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="328" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="612" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Peer ZFS Pool (Append-Only</text>
          <text class="dd-txt-ink" x="612" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delegation)</text>
          <text class="dd-txt-muted" x="612" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Raw Encrypted Stream (-w) · No</text>
          <text class="dd-txt-muted" x="612" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Remote Destroy</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Restic Backup Service (systemd), Offline 2x Cold CMR HDDs (LUKS2 + ZFS ">
          <rect class="dd-mask" x="500" y="564" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="500" y="564" width="224" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="508" y="570" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="524" y="579" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="612" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restic Backup Service</text>
          <text class="dd-txt-ink" x="612" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(systemd)</text>
          <text class="dd-txt-muted" x="612" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reads .zfs/snapshot · Client-Side</text>
          <text class="dd-txt-muted" x="612" y="649" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AES-256-CTR + Poly1305</text>
          <rect class="dd-mask" x="224" y="564" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="224" y="564" width="224" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="232" y="570" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="250" y="579" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="336" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offline 2x Cold CMR HDDs</text>
          <text class="dd-txt-ink" x="336" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(LUKS2 + ZFS copies=2)</text>
          <text class="dd-txt-muted" x="336" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Unplugged · Stored in Bank Safe /</text>
          <text class="dd-txt-muted" x="336" y="649" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Relative&#x27;s Home</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Encrypted Restic Repository (Repo v2 · zstd)">
          <rect class="dd-mask" x="356" y="784" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="784" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="790" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="382" y="799" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="472" y="823" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Encrypted Restic Repository</text>
          <text class="dd-txt-ink" x="472" y="838" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Repo v2 · zstd)</text>
          <text class="dd-txt-muted" x="472" y="856" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3 Object Lock: Compliance Mode</text>
          <text class="dd-txt-muted" x="472" y="869" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(30-90d Retention)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Quarterly Automated Restore Sandbox">
          <rect class="dd-mask" x="356" y="988" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="988" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="1003" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="472" y="1027" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quarterly Automated Restore</text>
          <text class="dd-txt-ink" x="472" y="1042" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sandbox</text>
          <text class="dd-txt-muted" x="472" y="1060" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">restic check --read-data-subset=10% +</text>
          <text class="dd-txt-muted" x="472" y="1073" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sha256sum Canary</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Healthchecks.io Dead-Man&#x27;s Switch">
          <rect class="dd-mask" x="360" y="1208" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="1208" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="1214" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="1223" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Healthchecks.io Dead-Man&#x27;s</text>
          <text class="dd-txt-ink" x="472" y="1262" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Switch</text>
          <text class="dd-txt-muted" x="472" y="1280" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pages on Failure OR Missing</text>
          <text class="dd-txt-muted" x="472" y="1293" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Heartbeat</text>
        </g>
        <line class="dd-rule" x1="40" y1="1340" x2="940" y2="1340" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1356" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1368" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1376" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1368" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1376" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="1368" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1376" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="385" y="1368" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1376" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 5.1 Deduplicated Client-Side Encrypted Backup Engines: Restic vs. Borg vs. Kopia

Before any byte leaves your home network for a third-party cloud provider, it must undergo **Content-Defined Chunking (CDC)** deduplication, compression, and **zero-knowledge client-side authenticated encryption**. The cloud provider must see only opaque, uniformly random encrypted pack files.

| Dimension | **Restic** (v0.16–0.18+) | **BorgBackup** (v1.4 / v2.0-beta) | **Kopia** (v0.17+) |
| :--- | :--- | :--- | :--- |
| **Chunking Algorithm** | Rabin Fingerprint CDC (512 KiB–8 MiB chunks) | Buzhash CDC (configurable chunker params) | Buzhash / FastCDC (configurable) |
| **Compression** | `zstd` (default in Repo v2 since v0.14) | `lz4`, `zstd`, `zlib`, `lzma` (per-level) | `zstd`, `pgzip`, `s2`, `deflate` |
| **Cryptographic Suite** | **AES-256-CTR + Poly1305-AES** (scrypt KDF) | **AES-256-CTR + HMAC-SHA256** (or BLAKE2b; Argon2 in v2) | **ChaCha20-Poly1305** or **AES-256-GCM** (scrypt KDF) |
| **Native S3 / B2 / R2 Support** | **Native First-Class** (direct S3 API, zero middleware) | **No** (requires SSH + `borg` binary on remote server, e.g., BorgBase/Hetzner Storage Box) | **Native First-Class** (S3, B2, GCS, Azure, WebDAV, SFTP) |
| **S3 Object Lock Immutability** | **Yes** (works seamlessly with B2/S3 Compliance Lock + retention policy) | Via SSH `borg serve --append-only` on remote server | **Yes** (native Object Lock retention extension support) |
| **Multi-Host Concurrency** | Safe concurrent backups to shared repo | Exclusive repo lock (1 client at a time) | Lock-free concurrent multi-client architecture |
| **GUI / Ecosystem Maturity** | CLI-first (`autorestic`, `resticprofile`, Backrest UI); rock-solid single Go binary | CLI-first (`borgmatic`); battle-tested in Linux ecosystems | Built-in Web UI & Desktop GUI + CLI; rapidly maturing |
| **Staff Verdict** | **Best default for Cloud S3/B2/R2 Object Lock**—single static binary, audited format, zero external dependencies during bare-metal recovery. | **Best for SSH Storage Boxes** (Hetzner/BorgBase/friend's Linux server) where remote `borg serve --append-only` runs natively. | Strong contender when multi-machine desktop backups + native GUI + S3 Object Lock are desired simultaneously. |

### 5.2 Cloud Object Storage Economics & S3 Object Lock Mechanics

For a typical 4 TB irreplaceable life archive (excluding easily re-downloadable movies/ISOs—**never pay cloud egress or storage rates to back up Linux ISOs or Blu-ray rips!**):

| Provider / Tier | Storage Price (per TB/mo) | 4 TB Monthly Cost | Egress Cost (Full 4 TB Disaster Restore) | S3 Object Lock (WORM Compliance) | Architectural Role |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Backblaze B2** | **$6.00** | **$24.00** | **$0** (free up to $3\times$ avg monthly stored data) | **Native S3 Object Lock** (Governance & Compliance) | **Primary Immutable Cloud Tier** (best blend of Object Lock, predictable cost, and free disaster egress). |
| **Cloudflare R2** | $15.00 | $60.00 | **$0** (unlimited free egress) | Bucket Lock rules (verify Compliance WORM parity vs S3 Object Lock API before relying for ransomware lock) | Great for high-egress public assets or secondary mirror; 2.5x costlier than B2 for static archives. |
| **AWS S3 Glacier Deep Archive** | **~$0.99** | **~$3.96** | **~$360+** ($0.09/GB internet egress + retrieval fees; 12–48 hr restore delay) | **Native S3 Object Lock** (Compliance Mode) | Ultra-cheap **last-resort catastrophe vault** for immutable 10+ TB RAW photo archives (incompatible with `restic prune`, ideal for frozen tar/par2/restic cold snapshots). |
| **Hetzner Storage Box (BX21)** | ~€11.90 (5 TB flat) | **~€11.90** | **€0** (unlimited traffic) | SSH `borg serve --append-only` / ZFS read-only snapshots | Exceptional price-per-TB for **BorgBackup** or secondary SFTP target in Europe. |

#### How S3 Object Lock (Compliance Mode) Defeats Root Ransomware

When you enable **Object Lock in Compliance Mode** on a Backblaze B2 or AWS S3 bucket with a default retention window of e.g. **45 days**:

1. Every object version uploaded by `restic` (`data/*`, `snapshots/*`, `index/*`) receives an immutable `RetainUntilDate = now() + 45d` metadata lock stamped server-side by the storage provider.
2. **Nobody—not the NAS application key, not your account's root IAM administrator, and not even Backblaze/AWS support—can overwrite or permanently delete that object version before day 45.**
3. Even if an attacker obtains `root` on your NAS, steals your B2 key, and executes `restic forget --prune` or `aws s3 rm --recursive`, the provider can at most insert a soft **Delete Marker**—every underlying encrypted data pack and snapshot file remains intact and recoverable via S3 version rollback!
4. To reconcile `restic forget --prune` with Object Lock without getting blocked by locked packs, configure B2/S3 Object Lock retention (e.g., 30 days) shorter than your prune horizon, or use `restic prune --max-unused 5%` with `restic`'s repack lifecycle so only pack files older than the lock expiration are physically deleted (or run `restic prune` from a separate privileged admin workstation rather than the NAS!).

### 5.3 Production `restic` Crash-Consistent Backup & Hardened Systemd Pipeline

Never point `restic backup` at a live mutable directory while Immich, PostgreSQL, or Syncthing is writing files—you risk capturing torn database pages or mismatched sidecar files. Instead, snapshot ZFS first (or point `restic` at the newest read-only `sanoid` snapshot inside `.zfs/snapshot/`), and dump databases logically via `pg_dump` beforehand.

```bash
# /etc/restic/b2.env (chmod 0600, owned by root:root)
export RESTIC_REPOSITORY="s3:https://s3.us-west-004.backblazeb2.com/my-life-archive-immutable"
export AWS_ACCESS_KEY_ID="004xxxxxxxxxxxxxxxxxxxxxx"
export AWS_SECRET_ACCESS_KEY="K004xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export RESTIC_PASSWORD_FILE="/etc/restic/repo.pass"
export RESTIC_COMPRESSION="auto"
```

```bash
# 1. One-time repository initialization (Repo v2 with zstd compression)
source /etc/restic/b2.env
restic init --repository-version 2

# 2. Daily crash-consistent backup script (/usr/local/sbin/restic-archive-backup.sh)
#!/usr/bin/env bash
set -euo pipefail

source /etc/restic/b2.env
HC_URL="https://hc-ping.com/00000000-1111-2222-3333-444444444444"
SNAP_NAME="restic-daily-$(date -u +%Y%m%dT%H%M%SZ)"
BIND_ROOT="/run/restic-snap"

cleanup() {
  # Unmount stable bind mounts and destroy ephemeral ZFS snapshots even on abort
  umount "${BIND_ROOT}/photos" 2>/dev/null || true
  umount "${BIND_ROOT}/vault"  2>/dev/null || true
  zfs destroy "tank/photos@${SNAP_NAME}" 2>/dev/null || true
  zfs destroy "tank/vault@${SNAP_NAME}" 2>/dev/null || true
}
trap cleanup EXIT

# Signal job start to dead-man's switch
curl -fsS -m 10 --retry 3 "${HC_URL}/start" >/dev/null

# Logical PostgreSQL dump before snapshotting (guaranteed transactional consistency)
sudo -u postgres pg_dumpall --clean --if-exists | zstd -T0 -3 > /srv/tank/vault/db-dumps/postgres-latest.sql.zst

# Create atomic, read-only ZFS snapshots and bind-mount to STABLE paths so restic's
# parent-snapshot mtime/inode cache matches across runs (avoids re-reading TBs of unchanged RAW files)
zfs snapshot "tank/photos@${SNAP_NAME}"
zfs snapshot "tank/vault@${SNAP_NAME}"
mkdir -p "${BIND_ROOT}/photos" "${BIND_ROOT}/vault"
mount --bind -o ro "/srv/tank/photos/.zfs/snapshot/${SNAP_NAME}" "${BIND_ROOT}/photos"
mount --bind -o ro "/srv/tank/vault/.zfs/snapshot/${SNAP_NAME}"  "${BIND_ROOT}/vault"

restic backup \
  --host "nas-primary" \
  --tag "automated-daily" \
  --one-file-system \
  --exclude-caches \
  --exclude="*.tmp" \
  --exclude="@eaDir" \
  --exclude=".DS_Store" \
  --limit-upload 8000 \
  "${BIND_ROOT}/photos" \
  "${BIND_ROOT}/vault"

# Enforce GFS retention policy (omit --prune on NAS if using append-only B2 keys;
# run prune separately after Object Lock window expires)
restic forget \
  --host "nas-primary" \
  --keep-daily 14 \
  --keep-weekly 8 \
  --keep-monthly 12 \
  --keep-yearly 5

# Lightweight metadata check on every run (deep data verification runs quarterly/weekly)
restic check

# Signal success to dead-man's switch
curl -fsS -m 10 --retry 3 "${HC_URL}" >/dev/null
```

> [!TIP]
> **Dead-Man's Switch Monitoring (Inverted Alerting)**: Never rely on "email me when cron fails." If your NAS loses power, its SMTP relay credential expires, or `crond` hangs, **no failure email is ever sent**, and you discover six months later—after a disaster—that backups silently stopped. Always use a **dead-man's switch** (Healthchecks.io, Uptime Kuma push monitor, or Cronitor): the script must ping a URL on *success*, and the external monitor pages you immediately whenever a scheduled heartbeat fails to arrive on time.

---

## 6. Automated Quarterly Restore Drills & Bare-Metal Recovery Runbook

The final digit of **3-2-1-1-0**—**zero restore errors**—is where 95% of self-hosters fail. Backup logs that say `snapshot 94a8f1c saved` prove only that ciphertext was uploaded; they do **not** prove that:
- Your recorded decryption passphrase actually unlocks the repository.
- Your cloud pack files have not suffered index corruption or bit flips.
- Your PostgreSQL dump actually restores cleanly without missing extensions or encoding errors.
- You still remember the exact recovery sequence under stress at 2:00 AM.

### Automated Quarterly Restore Verification Pipeline

```html preview title="Automated Quarterly Restore Verification Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Automated Quarterly Restore Verification Pipeline</title>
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
      max-width: 2116px;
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
    svg { display: block; width: 100%; min-width: 2116px; }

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
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>Automated Quarterly Restore Verification Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2116 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-hardware-zfs-storage-and-3-2-1-ba-1-title 01-hardware-zfs-storage-and-3-2-1-ba-1-desc">
        <title id="01-hardware-zfs-storage-and-3-2-1-ba-1-title">Automated Quarterly Restore Verification Pipeline</title>
        <desc id="01-hardware-zfs-storage-and-3-2-1-ba-1-desc">Architecture diagram for Automated Quarterly Restore Verification Pipeline illustrating relationships across Quarterly systemd Timer (Jan / Apr / Jul / Oct 1st), Provision Ephemeral Sandbox (tmpfs / Isolated ZFS Dataset)</desc>
        <defs>
          <pattern id="01-hardware-zfs-storage-and-3-2-1-ba-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-hardware-zfs-storage-and-3-2-1-ba-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 252,174 H 272 V 178 H 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 576,170 H 590 Q 596,170 596,176 V 176 Q 596,182 602,182 H 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 828,166 H 840 Q 848,166 848,174 V 178 Q 848,186 856,186 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1152,155 H 1164 Q 1172,155 1172,147 V 86 Q 1172,78 1180,78 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1152,176 H 1181 Q 1188,176 1188,169 V 169 Q 1188,162 1195,162 H 1268" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1152,197 H 1196 Q 1204,197 1204,205 V 262 Q 1204,270 1212,270 H 1252" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-accent" d="M 1464,82 H 1496 Q 1504,82 1504,90 V 147 Q 1504,155 1512,155 H 1584" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1468,174 H 1520 V 176 H 1584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1484,274 H 1528 Q 1536,274 1536,266 V 205 Q 1536,197 1544,197 H 1584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1736,162 H 1748 Q 1756,162 1756,154 V 126 Q 1756,118 1764,118 H 1828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path class="dd-line-muted" d="M 1736,190 H 1764 Q 1772,190 1772,198 V 220 Q 1772,228 1780,228 H 1836" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-hardware-zfs-storage-and-3-2-1-ba-1-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 1464,82 H 1496 Q 1504,82 1504,90 V 147 Q 1504,155 1512,155 H 1584"/>
        <rect class="dd-mask" x="1776" y="99" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1792" y="108" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1792" y="209" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1804" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Quarterly systemd Timer">
          <rect class="dd-mask" x="48" y="144" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="144" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="150" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quarterly systemd Timer</text>
          <text class="dd-txt-muted" x="150" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Jan / Apr / Jul / Oct 1st)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Provision Ephemeral Sandbox">
          <rect class="dd-mask" x="344" y="144" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="144" width="232" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Provision Ephemeral Sandbox</text>
          <text class="dd-txt-muted" x="460" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(tmpfs / Isolated ZFS Dataset)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: restic check">
          <rect class="dd-mask" x="668" y="144" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="668" y="144" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="748" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">restic check</text>
          <text class="dd-txt-muted" x="748" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">--read-data-subset=10%</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: restic restore latest">
          <rect class="dd-mask" x="920" y="128" width="232" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="920" y="128" width="232" height="96" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1036" y="172" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">restic restore latest</text>
          <text class="dd-txt-muted" x="1036" y="190" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Canary Paths: Vault + RAW + DB Dump</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: SHA-256 Manifest Diff, Media &amp; Archive Probes, Database Dry-Run">
          <rect class="dd-mask" x="1276" y="48" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1276" y="48" width="188" height="60" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="1370" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SHA-256 Manifest Diff</text>
          <text class="dd-txt-muted" x="1370" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sha256sum -c canary.sha256</text>
          <rect class="dd-mask" x="1268" y="144" width="200" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1268" y="144" width="200" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1368" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Media &amp; Archive Probes</text>
          <text class="dd-txt-muted" x="1368" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ffprobe / exiftool / git fsck</text>
          <rect class="dd-mask" x="1252" y="240" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1252" y="240" width="232" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1368" y="266" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database Dry-Run</text>
          <text class="dd-txt-muted" x="1368" y="284" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">pg_restore / psql into Ephemeral PG</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: All Assertions">
          <rect class="dd-mask" x="1584" y="128" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1584" y="128" width="152" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1592" y="134" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1612" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1660" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">All Assertions</text>
          <text class="dd-txt-muted" x="1660" y="197" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exit 0?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Destroy Sandbox + Log Audit JSON, Preserve Diagnostic Logs">
          <rect class="dd-mask" x="1828" y="80" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1828" y="80" width="232" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1944" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Destroy Sandbox + Log Audit</text>
          <text class="dd-txt-ink" x="1944" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">JSON</text>
          <text class="dd-txt-muted" x="1944" y="140" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ping Healthchecks.io PASS</text>
          <rect class="dd-mask" x="1836" y="192" width="212" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1836" y="192" width="212" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1942" y="218" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Preserve Diagnostic Logs</text>
          <text class="dd-txt-muted" x="1942" y="236" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Page Operator Immediately (P1</text>
          <text class="dd-txt-muted" x="1942" y="249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Alert)</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="2076" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="265" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="285" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="390" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 6.1 Production Quarterly Automated Verification Script

Schedule this script via a quarterly `systemd.timer` on a **separate host or ephemeral VM** (never solely on the primary NAS, to avoid false confidence from local cache or host-coupled secrets):

```bash
#!/usr/bin/env bash
# /usr/local/sbin/quarterly-restore-drill.sh
set -euo pipefail

source /etc/restic/b2-readonly.env   # Uses read-only B2 Application Key!
DRILL_DIR="$(mktemp -d /var/tmp/restore-drill-XXXXXX)"
HC_DRILL_URL="https://hc-ping.com/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"

cleanup() {
  rm -rf "${DRILL_DIR}"
}
trap cleanup EXIT

curl -fsS -m 10 "${HC_DRILL_URL}/start" >/dev/null

echo "[1/5] Verifying cryptographic integrity of 10% random pack subset..."
restic check --read-data-subset=10%

echo "[2/5] Selecting latest snapshot and restoring canary archive..."
LATEST_SNAP="$(restic snapshots --host nas-primary --json | jq -r 'sort_by(.time) | last | .short_id')"
echo "Testing snapshot: ${LATEST_SNAP}"

# Restore critical canary paths (manifest, sample RAW photo, tax PDF, Git bare repo, PG dump)
restic restore "${LATEST_SNAP}" \
  --target "${DRILL_DIR}" \
  --include "*/vault/canary/*" \
  --include "*/vault/db-dumps/postgres-latest.sql.zst" \
  --include "*/photos/*/2024/*"

echo "[3/5] Validating SHA-256 checksums against signed canary manifest..."
MANIFEST="$(find "${DRILL_DIR}" -name 'canary.sha256' -print -quit)"
test -n "${MANIFEST}"
(cd "$(dirname "${MANIFEST}")" && sha256sum -c canary.sha256)

echo "[4/5] Probing binary media & PostgreSQL dump parseability..."
DUMP_FILE="$(find "${DRILL_DIR}" -name 'postgres-latest.sql.zst' -print -quit)"
zstd -t "${DUMP_FILE}"
# Verify non-empty SQL dump header & schema statements
zstdcat "${DUMP_FILE}" | head -n 50 | grep -q "PostgreSQL database cluster dump"

SAMPLE_MEDIA="$(find "${DRILL_DIR}" -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.jpg' \) -print -quit)"
if [[ -n "${SAMPLE_MEDIA}" ]]; then
  ffprobe -v error -show_format -show_streams "${SAMPLE_MEDIA}" >/dev/null
fi

echo "[5/5] Quarterly restore drill PASSED for snapshot ${LATEST_SNAP}."
curl -fsS -m 10 "${HC_DRILL_URL}" >/dev/null
```

### 6.2 Bare-Metal Disaster Recovery Runbook (Zero-to-Restored)

Assume the worst-case scenario: a residential fire destroys your primary NAS, router, and laptop simultaneously. You have walked into a retail store, purchased a replacement Linux machine and blank CMR disks, and opened your physical Break-Glass Binder.

<doc-steps>
<doc-step title="Step 1: Retrieve Offsite Break-Glass Credentials & Bootstrap Clean OS">

Retrieve your physical **Emergency Access Binder** (from bank safety deposit box or trusted family executor). Install a fresh Debian / TrueNAS SCALE OS on the replacement hardware, verify SMART health on new CMR drives (`smartctl -H /dev/sdX`), and install only two standard packages: `restic` and `zfsutils-linux`. Never restore onto unverified disks.

</doc-step>
<doc-step title="Step 2: Provision Fresh ZFS Pool with Matching Geometry">

Recreate the ZFS pool using `/dev/disk/by-id/` identifiers with `ashift=12`, `compression=zstd-3`, `atime=off`, and workload-tuned `recordsize` (`1M` for `tank/photos` and `tank/media`, `128K` for `tank/vault`, `8K` for `tank/pgdata`). Verify `zpool status` reports `ONLINE` with zero errors before ingesting recovered bytes.

</doc-step>
<doc-step title="Step 3: Authenticate to Offsite Peer NAS or Cloud Object Storage">

Choose the fastest healthy recovery source:
- **Fastest Path (LAN/Physical Fetch)**: Physically drive to your offsite peer NAS (or fetch your quarterly air-gapped cold HDD) and run a local `zfs send -w | zfs receive` at 150–250 MB/s—recovering 4 TB in ~5 hours with zero ISP bandwidth limits.
- **Cloud Disaster Path**: Export `RESTIC_REPOSITORY`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `RESTIC_PASSWORD` from the Break-Glass Binder (remembering to toggle B2/S3 bucket listing to ignore any malicious Delete Markers if recovering from a ransomware event!).

</doc-step>
<doc-step title="Step 4: Inspect Snapshots & Execute Verified Parallel Restore">

List snapshots (`restic snapshots`), select the last known clean timestamp *before* the incident, and restore highest-priority tiers first (identity/tax documents and password vaults first, photos second, bulk media last):

```bash
restic restore <CLEAN_SNAP_ID> --target /srv/tank/vault --include "*/vault/*" --verify
restic restore <CLEAN_SNAP_ID> --target /srv/tank/photos --include "*/photos/*" --verify
```

The `--verify` flag hashes every written file after restoration and compares it against the cryptographic tree stored in the repository.

</doc-step>
<doc-step title="Step 5: Rehydrate Databases & Application State">

Before launching Immich, Paperless-ngx, or Gitea containers, initialize clean PostgreSQL instances and replay the logical dump (`zstdcat postgres-latest.sql.zst | sudo -u postgres psql`). Validate row counts, photo thumbnail indices, and Git repository integrity (`git fsck --full`).

</doc-step>
<doc-step title="Step 6: Rotate Compromised Credentials & Re-Arm 3-2-1-1-0">

If the recovery followed a security breach or theft, **immediately revoke all prior B2 application keys, SSH keys, WireGuard peer keys, and ZFS encryption passphrases**, generate fresh credentials, take a baseline `sanoid` snapshot, and execute one full verification cycle to confirm all dead-man's switches return green.

</doc-step>
</doc-steps>

### 6.3 The Emergency Access Envelope ("Bus Factor = 0" Family Continuity)

A technically perfect zero-knowledge encrypted home lab has one glaring human failure mode: **if you suffer an incapacitating accident tomorrow, your spouse, parents, or estate executor permanently lose every family photo, deed, insurance policy, and financial account.**

Security that destroys your family's inheritance is a design defect. Solve it with a **Break-Glass Binder** combining physical security with zero-ambiguity instructions:

1. **Physical Split-Custody Storage**: Keep one sealed, tamper-evident envelope in a **home UL Class 350 fireproof/waterproof safe** and a second copy in a **bank safety deposit box** or with a trusted family executor.
2. **Shamir's Secret Sharing (`ssss-split`) or Plaintext Emergency Sheet**:
   - For high-threat operators: split your master vault / `restic` passphrase into **2-of-3 Shamir shares** (`ssss-split -t 2 -n 3`)—Share 1 in the home safe, Share 2 with your spouse/executor, Share 3 with a trusted sibling or lawyer. No single stolen envelope reveals a single bit, yet any two recover the exact key.
   - For most households: a sealed physical **Password Manager Emergency Kit** (1Password Secret Key + Master Password, or Bitwarden Recovery Code + Master Password) inside a fireproof safe / bank box is dramatically less error-prone during grief than asking a grieving relative to compile `ssss-combine`.
3. **One-Page Plain-English Recovery Map**: Print on acid-free paper (no fading thermal receipts!) a single-page sheet containing:
   - Contact details of **one technically literate trusted friend** explicitly authorized to help execute the recovery.
   - Exact account URLs (Backblaze B2, Cloudflare, Domain Registrar, Password Manager) and where MFA recovery codes reside.
   - Exact copy-paste `restic` restore command and repository URL to extract `/vault/documents` and `/photos` onto a standard external USB hard drive readable on macOS/Windows.
4. **Annual Binder Audit**: Every January (paired with your Q1 restore drill), verify that every password, recovery code, and bucket name printed in the binder still matches production.

> [!IMPORTANT]
> **Avoid Crypto-Overengineering**: Never gate your family's irreplaceable photographs behind a YubiKey-only GPG smartcard with no paper fallback, a custom home-grown encryption script, or an obscure filesystem nobody else can mount. Standard open formats (**OpenZFS**, **Restic Repo v2**, **LUKS2**, **PostgreSQL SQL dumps**, **standard JPEG/DNG/MP4**) combined with a printed plain-English Break-Glass sheet guarantee that both you—and the people you love—can recover every byte 30 years from now.

---

## 7. Production Archival Readiness Checklist

| Layer | Non-Negotiable Verification Gate | Command / Evidence |
| :--- | :--- | :--- |
| **Hardware** | 100% CMR enterprise/NAS drives with TLER enabled; LSI IT-mode HBA; UPS wired to `nut` | `smartctl -l scterc /dev/sdX` (70 ds = 7.0 s); `upsc ups@localhost` |
| **ZFS Pool** | `ashift=12` confirmed; RAIDZ2 or Striped Mirrors; `/dev/disk/by-id/` paths; monthly scrub timer active | `zdb -C tank \| grep ashift`; `zpool status -P tank` |
| **Tuning** | `atime=off`, `compression=zstd-3`/`lz4`, `recordsize=1M` (media) vs `8K` (Postgres), zero un-PLP SLOG | `zfs get recordsize,compression,atime,logbias tank` |
| **Local & Peer Snapshots** | `sanoid` snapshots ticking every 15m/1h/1d; `syncoid` pull-based raw encrypted replication with zero remote `destroy` | `zfs list -t snapshot \| tail`; `zfs allow tank/vault` |
| **Immutable Cloud** | `restic` Repo v2 backing up `.zfs/snapshot/*` to Backblaze B2 with **S3 Object Lock Compliance Mode** | `restic snapshots`; verify B2 bucket Object Lock status |
| **Verification (0 Errors)** | Dead-man's switch active; quarterly automated restore drill checking `sha256sum`, `ffprobe`, and `pg_restore` | Healthchecks.io green badge + Q1–Q4 audit logs |
| **Human Continuity** | Physical Break-Glass Binder updated within last 12 months; trusted technical contact named | Annual January envelope audit |
