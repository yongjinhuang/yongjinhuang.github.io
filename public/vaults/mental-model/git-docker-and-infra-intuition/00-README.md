# Git Doesn’t Store Diffs: Commits Are Polaroids, Branches Are Sticky Notes

> [!TIP]
> **The 5-Second Mental Model**: Forget the myth that Git stores "a chain of diffs." Every **commit** is a full **Polaroid snapshot** of your project folder (reusing unchanged files via links), and every **branch (`main`, `feat`)** is literally a **41-byte sticky note** stuck onto one Polaroid!

---

## 1. Once You See Sticky Notes, Git Stops Feeling Scary

Why does `git checkout -b feature` take `0.001` seconds even on the Linux kernel repo? Because Git doesn't copy a single source file—it just writes a commit hash onto a tiny new sticky note!

| Scary Git Command | What Actually Happens to the Sticky Notes & Polaroids |
| :--- | :--- |
| **`git branch feat`** | Slaps a new yellow sticky note (`feat`) onto your current Polaroid |
| **`git commit`** | Snaps a new Polaroid pointing back to the previous one, and slides your active sticky note forward |
| **`git reset --hard HEAD~1`** | Peels your sticky note off `C3` and sticks it back onto `C2` (**`C3` is NOT deleted yet!**) |
| **`git reflog`** | Your secret security camera log—lets you find `C3` and stick a note back onto it within 30 days! |

---

## 2. Interactive Polaroid & Sticky-Note Playground

Click **📸 Commit**, **🏷️ New Branch**, **⏪ Reset Back (`HEAD~1`)**, and **🛟 Rescue via `reflog`**—watch the sticky notes move!

```html preview title="Git Polaroids & Sticky Notes — Why reset Never Instantly Deletes Your Work"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .desk { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn:hover { border-color: var(--blue); }
  .photos { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 11px; }
  .photo {
    min-width: 128px; padding: 10px; border-radius: 10px;
    border: 2px solid var(--border); background: var(--subtle);
  }
  .photo.dangling { opacity: 0.55; border-style: dashed; }
  .hash { font-family: ui-monospace, Menlo, monospace; font-size: 12px; font-weight: 800; display: block; margin-bottom: 6px; }
  .stickies { display: flex; flex-wrap: wrap; gap: 4px; min-height: 24px; }
  .note-tag {
    font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 5px;
    font-family: ui-monospace, Menlo, monospace;
  }
  .main-tag { background: rgba(14,165,233,0.2); color: var(--blue); border: 1px solid var(--blue); }
  .feat-tag { background: rgba(245,158,11,0.2); color: var(--amber); border: 1px solid var(--amber); }
  .head-tag { background: rgba(16,185,129,0.2); color: var(--green); border: 1px solid var(--green); }
  .explain { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="desk">
  <div class="btns">
    <button type="button" class="btn" id="bCommit">📸 git commit</button>
    <button type="button" class="btn" id="bBranch">🏷️ git branch feat</button>
    <button type="button" class="btn" id="bReset">⏪ git reset --hard HEAD~1</button>
    <button type="button" class="btn" id="bReflog">🛟 Rescue via git reflog</button>
  </div>

  <div class="photos" id="photoRow"></div>
  <div class="explain" id="expBox"></div>
</div>

<script>
(function() {
  var commits = ["a1b2 (Init)", "c3d4 (Login)"];
  var mainIdx = 1;
  var featIdx = -1;
  var lostIdx = -1;

  function render(msg) {
    var row = document.getElementById("photoRow");
    row.innerHTML = commits.map(function(c, i) {
      var isDangling = (i > mainIdx && i !== featIdx);
      var tags = "";
      if (i === mainIdx) tags += '<span class="note-tag main-tag">main</span><span class="note-tag head-tag">HEAD</span>';
      if (i === featIdx) tags += '<span class="note-tag feat-tag">feat</span>';
      if (isDangling) tags += '<span class="note-tag" style="color:var(--rose)">unpinned (in reflog!)</span>';
      return '<div class="photo' + (isDangling ? ' dangling' : '') + '">' +
        '<span class="hash">📷 ' + c + '</span>' +
        '<div class="stickies">' + tags + '</div>' +
      '</div>';
    }).join("");
    document.getElementById("expBox").innerHTML = msg;
  }

  document.getElementById("bCommit").addEventListener("click", function() {
    if (commits.length >= 5) {
      render("Already snapped 5 Polaroids! Try <code>git reset --hard HEAD~1</code> to see sticky-note time travel.");
      return;
    }
    var names = ["e5f6 (Cart)", "g7h8 (Pay)", "j9k0 (Ship)"];
    commits.push(names[commits.length - 2] || "z9y8 (Fix)");
    mainIdx = commits.length - 1;
    render('<strong>📸 New Polaroid Snapped!</strong> Git saved snapshot <code>' + commits[mainIdx] + '</code> and slid your <code>main</code> sticky note forward.');
  });

  document.getElementById("bBranch").addEventListener("click", function() {
    featIdx = mainIdx;
    render('<strong>🏷️ 0.001 Seconds!</strong> <code>git branch feat</code> wrote 41 bytes onto a yellow sticky note—zero files copied!');
  });

  document.getElementById("bReset").addEventListener("click", function() {
    if (mainIdx === 0) { render("Already at the very first Polaroid!"); return; }
    lostIdx = mainIdx;
    mainIdx--;
    render('<strong style="color:var(--amber)">Aha! Look at Polaroid <code>' + commits[lostIdx] + '</code>!</strong> <code>reset --hard</code> only peeled your <code>main</code> sticky note back one step—the Polaroid itself is still sitting on disk for ~30 days!');
  });

  document.getElementById("bReflog").addEventListener("click", function() {
    if (lostIdx <= mainIdx) { render("Peel back a commit with <strong>reset --hard</strong> first, then rescue it here!"); return; }
    mainIdx = lostIdx;
    render('<strong style="color:var(--green)">🛟 Rescued in 3 Seconds!</strong> <code>git reflog</code> showed the old hash, and <code>git reset --hard ' + commits[mainIdx].slice(0,4) + '</code> stuck your sticky note right back onto it!');
  });

  render('Each card above is an immutable Polaroid snapshot. Click <strong>git commit</strong> or <strong>git reset</strong>!');
})();
</script>
</body>
</html>
```

---

## 3. Explore This Folder

```html preview title="Explore This Folder"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Explore This Folder</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1280px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 1280px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Git Graph · Mental Model</p>
    <h1>Explore This Folder</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Explore This Folder</title>
        <desc id="00-readme-0-0-desc">Git Graph diagram for 3. Explore This Folder illustrating relationships across a1b2-init, c3d4-auth, e5f6-cart-ui, f7g8-hotfix and 1 related components.</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <text class="dd-txt-muted" x="64" y="144" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">main</text>
        <line class="dd-line-soft" x1="260" y1="140" x2="724" y2="140" stroke="#bfc0c0" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="64" y="256" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">feat-cart</text>
        <path class="dd-line-muted" d="M 260,140 H 376" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 376,140 V 252 H 492" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 376,140 H 608" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 608,140 H 724" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-accent" d="M 492,252 H 724 V 140" fill="none" stroke="#bf4520" stroke-width="1.4"/>
        <circle class="dd-filled-dia" cx="260" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="376" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="492" cy="252" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="608" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-hollow-tri" cx="724" cy="140" r="11" fill="#f5f5f5" stroke="#bf4520" stroke-width="1.2"/>
        <circle class="dd-txt-accent" cx="724" cy="140" r="7" fill="#bf4520"/>
        <line class="dd-rule" x1="64" y1="496" x2="1216" y2="496" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="64" y="514" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND · TIME FLOWS LEFT TO RIGHT</text>
        <circle class="dd-filled-dia" cx="72" cy="532" r="5" fill="#2d3142"/>
        <text class="dd-txt-muted" x="84" y="536" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Commit</text>
        <circle class="dd-txt-accent" cx="164" cy="532" r="5" fill="#bf4520"/>
        <text class="dd-txt-muted" x="176" y="536" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Tagged / release focal</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

<cards cols="2">
<card title="Docker: Studio Apartments, Not Tiny VMs" icon="cpu" badge="01" href="./01-DOCKER-CONTAINERS-ARE-SHARED-KERNEL-APARTMENTS-NOT-TINY-VMS.md">

Why containers boot in 0.2 seconds—and why line order in your `Dockerfile` makes builds 20x faster or slower.

</card>
<card title="Kubernetes & Terraform as Thermostats" icon="sparkles" badge="02" href="./02-DECLARATIVE-INFRA-KUBERNETES-AND-TERRAFORM-AS-THERMOSTATS.md">

Stop writing fragile step-by-step shell scripts; declare `22°C` and let a control loop heal crashes while you sleep.

</card>
<card title="Reverse Proxies: The Restaurant Host" icon="globe" badge="03" href="./03-REVERSE-PROXIES-AND-LOAD-BALANCERS-THE-RESTAURANT-HOST.md">

How Nginx, Cloudflare, and API Gateways shield your backend servers behind one polite front desk.

</card>
<card title="Message Queues: The Kitchen Ticket Rail" icon="bolt" badge="04" href="./04-MESSAGE-QUEUES-AND-WORKERS-THE-KITCHEN-ORDER-RAIL.md">

Why cashiers never cook the burgers—and how queues absorb sudden 10x traffic spikes without dropping a single order.

</card>
</cards>
