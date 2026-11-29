# Data Model: Chat System (WhatsApp)

A chat system requires real-time message delivery, offline support, and read receipts at massive scale. The data model splits across PostgreSQL for user/conversation metadata and Cassandra for messages and read status. Cassandra is chosen for messages because chat data is partitioned naturally by conversation, append-heavy, and requires high write throughput across global datacenters.

## High-Level Architecture

```mermaid
graph TD
    ClientA[Client A] <-->|WebSocket| CS1[Chat Server 1]
    ClientB[Client B] <-->|WebSocket| CS2[Chat Server 2]
    CS1 -->|Write messages| Cassandra[(Cassandra)]
    CS2 -->|Read messages| Cassandra
    CS1 -->|Publish events| Kafka[Kafka]
    Kafka --> FanOut[Fan-out Service]
    FanOut -->|Route to recipient| CS2
    FanOut -->|Offline users| Push[Push Notification - APNs/FCM]
    CS1 -->|User/conversation metadata| PG[(PostgreSQL)]

    subgraph Metadata
        PG
    end

    subgraph Message Storage
        Cassandra
    end

    subgraph Async Delivery
        Kafka
        FanOut
        Push
    end
```

## Table Responsibilities

| Table                    | Purpose                                  | Storage    | Key Characteristic                                   |
| ------------------------ | ---------------------------------------- | ---------- | ---------------------------------------------------- |
| **users**                | User profiles and authentication         | PostgreSQL | Low-write, frequently joined                         |
| **conversations**        | Conversation metadata (group name, type) | PostgreSQL | Relatively static after creation                     |
| **conversation_members** | Membership and roles in conversations    | PostgreSQL | Updated on join/leave/mute                           |
| **messages**             | Message content and metadata             | Cassandra  | Partitioned by conversation, ordered by time DESC    |
| **message_status**       | Per-user delivery/read receipts          | Cassandra  | Partitioned by (conversation, user) for fast lookups |
| **user_conversations**   | Each user's conversation list (inbox)    | Cassandra  | Partitioned by user, ordered by last activity        |

## Detailed Field Descriptions

### users (PostgreSQL)

| Field          | Type                   | Description                                                                                                                     |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| user_id        | BIGINT, PK (Snowflake) | Globally unique, time-sortable ID. Snowflake IDs embed timestamp + worker + sequence, avoiding coordination across datacenters. |
| username       | VARCHAR(50), UNIQUE    | Login handle. Unique constraint prevents duplicates.                                                                            |
| display_name   | VARCHAR(100)           | Displayed in chat UI. Can contain spaces and special characters unlike username.                                                |
| email          | VARCHAR(255)           | For account recovery and notifications.                                                                                         |
| phone          | VARCHAR(20), UNIQUE    | Primary identifier for WhatsApp-style systems. Phone verification prevents spam.                                                |
| avatar_url     | VARCHAR(500)           | CDN URL to profile picture. Stored as URL, not blob, to keep the database lean.                                                 |
| public_key     | TEXT                   | End-to-end encryption public key. Each device registers a key; the server never sees plaintext messages.                        |
| status_message | VARCHAR(200)           | "Hey there! I am using WhatsApp" equivalent.                                                                                    |

**Why Snowflake IDs?** Auto-increment IDs require a single coordinator, which is a bottleneck at global scale. Snowflake IDs are generated independently on each server while remaining globally unique and roughly time-ordered.

### conversations (PostgreSQL)

| Field           | Type                       | Description                                                                                                |
| --------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PK                 | Unique conversation identifier.                                                                            |
| type            | ENUM('direct','group')     | Direct messages have exactly 2 members. Groups can have up to 1024. Different UI and business rules apply. |
| name            | VARCHAR(100), NULLABLE     | Group name. Null for direct messages (UI shows the other user's name instead).                             |
| avatar_url      | VARCHAR(500), NULLABLE     | Group avatar. Null for direct messages.                                                                    |
| creator_id      | BIGINT, FK → users.user_id | Who created the conversation. For direct messages, the user who initiated.                                 |

### conversation_members (PostgreSQL)

| Field           | Type                   | Description                                                                                   |
| --------------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PK (composite) | FK → conversations. Part of composite primary key.                                            |
| user_id         | BIGINT, PK (composite) | FK → users. Together with conversation_id, ensures a user appears only once per conversation. |
| role            | ENUM('admin','member') | Admins can add/remove members, change group settings. Creator is auto-admin.                  |
| nickname        | VARCHAR(100), NULLABLE | Per-group display name override.                                                              |
| joined_at       | TIMESTAMP              | When the user joined. Messages before this time are hidden from the user.                     |
| muted_until     | TIMESTAMP, NULLABLE    | Suppresses push notifications until this time. Null means not muted.                          |

**Why composite PK instead of a surrogate key?** The composite key (conversation_id, user_id) naturally prevents duplicate memberships and serves as the most common lookup pattern.

### messages (Cassandra)

| Field           | Type                                        | Description                                                                                                              |
| --------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| conversation_id | BIGINT, PARTITION KEY                       | All messages for a conversation live on the same Cassandra node. Enables efficient range scans for "load more messages." |
| message_id      | BIGINT, CLUSTERING KEY DESC                 | Snowflake ID, sorted descending. DESC ordering means the latest messages are read first without a full scan.             |
| sender_id       | BIGINT                                      | Who sent the message. Not a FK in Cassandra (no joins), denormalized from users.                                         |
| message_type    | ENUM('text','image','video','file','voice') | Determines how the client renders the message. Media types include a URL in metadata.                                    |
| content         | TEXT                                        | Message text for text messages. For media, this is a caption. Encrypted end-to-end in production.                        |
| metadata        | `MAP<TEXT, TEXT>`                           | Flexible key-value store for media_url, file_size, dimensions, duration, etc. Avoids schema changes for new media types. |
| reply_to_id     | BIGINT, NULLABLE                            | References another message_id for threaded replies. Client fetches the referenced message for preview.                   |
| is_deleted      | BOOLEAN                                     | Soft delete for "delete for everyone." Content is cleared but the tombstone remains so other clients know to remove it.  |
| created_at      | TIMESTAMP                                   | When the message was created. Redundant with Snowflake ID timestamp but useful for TTL and display.                      |

**Why Cassandra for messages?** Messages are partitioned by conversation (natural partition key), append-heavy (writes far exceed updates), and need high availability across regions. Cassandra's log-structured merge tree is optimized for this workload.

**Why DESC clustering?** Users always see the most recent messages first. DESC ordering means "load page 1" reads the first N rows sequentially from disk without scanning past old messages.

```html preview title="Cassandra Wide-Row Partition Explorer: Chat Messages, Read Receipts & Inbox"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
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
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 9px; }
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 6px 10px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; font-variant-numeric: tabular-nums;
  }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button:hover:not(:disabled) { border-color: var(--accent); }
  .stats { display: flex; flex-wrap: wrap; gap: 6px; }
  .pill {
    padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
  .stage {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .cql {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    color: var(--ink); font-variant-numeric: tabular-nums;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="controls">
      <button class="primary" id="btnSend">Send Message</button>
      <button id="btnRead">Mark Read</button>
      <button id="btnPage">Cursor Page (&lt; message_id)</button>
      <button id="btnReset">Reset</button>
    </div>
    <div class="stats">
      <span class="pill" id="statCells">cells: 5</span>
      <span class="pill" id="statUnread">unread (Bob): 2</span>
      <span class="pill" id="statCursor">cursor: HEAD (LIMIT 3)</span>
    </div>
  </div>

  <div class="stage">
    <svg id="wideRowSvg" viewBox="0 0 760 296" width="100%" height="auto" role="img" aria-label="Cassandra wide-row partitions for messages, message_status, and user_conversations"></svg>
  </div>

  <div class="cql" id="cqlBanner">SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3; -- Sequential SSTable read from partition head (DESC).</div>
</div>

<script>
(function () {
  var SAMPLE_TEXTS = ['Ship it?', 'LGTM!', 'Merged PR', 'Deploying', 'All green', 'Nice catch'];
  var state = {};

  function init() {
    state = {
      nextSnowflake: 730491825,
      nextTsSec: 48,
      textIdx: 0,
      pageStart: 0,
      pageSize: 3,
      oldTombstoneTs: null,
      messages: [
        { id: 730491824, ts: '10:42:44', text: 'Ready?', status: 'delivered' },
        { id: 730491821, ts: '10:42:31', text: 'Tests pass', status: 'delivered' },
        { id: 730491818, ts: '10:42:19', text: 'Checking CI', status: 'read' },
        { id: 730491814, ts: '10:41:55', text: 'Pushed fix', status: 'read' },
        { id: 730491810, ts: '10:41:12', text: 'Morning!', status: 'read' }
      ],
      otherChats: [
        { convId: 8810, ts: '10:39:05', preview: 'Design sync at 2pm', unread: 0 },
        { convId: 7741, ts: '09:15:22', preview: 'On-call handoff ok', unread: 0 }
      ]
    };
  }

  function unreadCount() {
    var c = 0;
    state.messages.forEach(function (m) { if (m.status !== 'read') c++; });
    return c;
  }

  function renderSvg() {
    var svg = document.getElementById('wideRowSvg');
    var msgs = state.messages.slice(0, 6);
    var unread = unreadCount();
    var pStart = state.pageStart;
    var pEnd = Math.min(msgs.length - 1, pStart + state.pageSize - 1);

    document.getElementById('statCells').textContent = 'partition cells: ' + state.messages.length;
    document.getElementById('statUnread').textContent = 'unread (user 202): ' + unread;
    document.getElementById('statCursor').textContent = pStart === 0
      ? 'cursor: HEAD (LIMIT 3)'
      : 'cursor: msg_id < ' + state.messages[pStart - 1].id;

    var out = [];
    // Row 1: messages wide row
    out.push('<text x="6" y="15" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">1. messages — PRIMARY KEY ((conversation_id), message_id DESC)  [Immutable payload, zero status-rewrite amplification]</text>');
    out.push('<rect x="6" y="22" width="148" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.5"/>');
    out.push('<text x="14" y="39" font-size="9.5" font-weight="700" fill="var(--accent)">PARTITION KEY</text>');
    out.push('<text x="14" y="55" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">conv_id = 9042</text>');
    out.push('<text x="14" y="72" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">token: -48190241</text>');

    var cellW = 94, gap = 6, startX = 166;
    if (msgs.length > 0 && pStart < msgs.length) {
      var bx = startX + pStart * (cellW + gap) - 3;
      var bw = (pEnd - pStart + 1) * (cellW + gap) - gap + 6;
      out.push('<rect x="' + bx + '" y="19" width="' + bw + '" height="68" rx="7" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 2"/>');
      out.push('<text x="' + (bx + 4) + '" y="97" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--accent)">▲ Sequential Disk Slice (LIMIT 3)</text>');
    }

    msgs.forEach(function (m, i) {
      var x = startX + i * (cellW + gap);
      var inSlice = i >= pStart && i <= pEnd;
      var fill = inSlice ? 'var(--panel)' : 'var(--panel-alt)';
      var stroke = i === 0 ? 'var(--accent)' : 'var(--border)';
      out.push('<rect x="' + x + '" y="23" width="' + cellW + '" height="60" rx="5" fill="' + fill + '" stroke="' + stroke + '"/>');
      out.push('<text x="' + (x + 6) + '" y="38" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">#' + m.id + '</text>');
      out.push('<text x="' + (x + 6) + '" y="53" font-size="10" fill="var(--ink)">"' + m.text + '"</text>');
      out.push('<text x="' + (x + 6) + '" y="71" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">' + m.ts + ' DESC</text>');
    });

    // Row 2: message_status wide row
    out.push('<text x="6" y="120" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">2. message_status — PRIMARY KEY ((conversation_id, user_id), message_id DESC)  [Single-partition receipt scan]</text>');
    out.push('<rect x="6" y="127" width="148" height="54" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>');
    out.push('<text x="14" y="143" font-size="9.5" font-weight="700" fill="var(--muted)">COMPOSITE PK</text>');
    out.push('<text x="14" y="158" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">(9042, user=202)</text>');
    out.push('<text x="14" y="172" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">token: +19044812</text>');

    msgs.forEach(function (m, i) {
      var x = startX + i * (cellW + gap);
      var col = m.status === 'read' ? 'var(--good)' : 'var(--warn)';
      out.push('<rect x="' + x + '" y="128" width="' + cellW + '" height="52" rx="5" fill="var(--panel)" stroke="' + col + '"/>');
      out.push('<text x="' + (x + 6) + '" y="145" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">msg #' + m.id + '</text>');
      out.push('<text x="' + (x + 6) + '" y="166" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + col + '">' + m.status.toUpperCase() + '</text>');
    });

    // Row 3: user_conversations inbox wide row
    out.push('<text x="6" y="208" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">3. user_conversations — PRIMARY KEY ((user_id), last_message_at DESC, conversation_id)  [Denormalized Inbox]</text>');
    out.push('<rect x="6" y="215" width="148" height="68" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>');
    out.push('<text x="14" y="232" font-size="9.5" font-weight="700" fill="var(--muted)">INBOX PK</text>');
    out.push('<text x="14" y="248" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">user_id = 202</text>');
    out.push('<text x="14" y="266" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">1-partition open</text>');

    var headMsg = state.messages[0];
    var inboxCells = [
      {
        ck: '(' + headMsg.ts + ', 9042)',
        preview: headMsg.text,
        unread: unread,
        active: true,
        tombstone: false
      }
    ];
    if (state.oldTombstoneTs) {
      inboxCells.push({
        ck: '(' + state.oldTombstoneTs + ', 9042)',
        preview: 'TOMBSTONE [DEL]',
        unread: 0,
        active: false,
        tombstone: true
      });
    }
    state.otherChats.forEach(function (c) {
      inboxCells.push({
        ck: '(' + c.ts + ', ' + c.convId + ')',
        preview: c.preview,
        unread: c.unread,
        active: false,
        tombstone: false
      });
    });

    inboxCells.slice(0, 3).forEach(function (cell, idx) {
      var w = 186, gx = 10;
      var x = startX + idx * (w + gx);
      var stroke = cell.tombstone ? 'var(--bad)' : (cell.active ? 'var(--accent)' : 'var(--border)');
      var dash = cell.tombstone ? ' stroke-dasharray="4 3"' : '';
      out.push('<rect x="' + x + '" y="215" width="' + w + '" height="68" rx="6" fill="var(--panel)" stroke="' + stroke + '" stroke-width="1.4"' + dash + '/>');
      out.push('<text x="' + (x + 8) + '" y="232" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (cell.tombstone ? 'var(--bad)' : 'var(--ink)') + '">CK ' + cell.ck + '</text>');
      out.push('<text x="' + (x + 8) + '" y="250" font-size="10.5" fill="' + (cell.tombstone ? 'var(--bad)' : 'var(--ink)') + '">' + cell.preview + '</text>');
      var badgeCol = cell.unread > 0 ? 'var(--warn)' : 'var(--good)';
      var subText = cell.tombstone ? 'prior ts cell deleted on move' : ('unread_count: ' + cell.unread);
      out.push('<text x="' + (x + 8) + '" y="270" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (cell.tombstone ? 'var(--muted)' : badgeCol) + '">' + subText + '</text>');
    });

    svg.innerHTML = out.join('');
  }

  document.getElementById('btnSend').addEventListener('click', function () {
    var prevTs = state.messages[0].ts;
    state.nextSnowflake += 4;
    state.nextTsSec = (state.nextTsSec + 3) % 60;
    var secStr = state.nextTsSec < 10 ? '0' + state.nextTsSec : '' + state.nextTsSec;
    var newTs = '10:43:' + secStr;
    var txt = SAMPLE_TEXTS[state.textIdx % SAMPLE_TEXTS.length];
    state.textIdx += 1;
    state.oldTombstoneTs = prevTs;
    state.pageStart = 0;
    state.messages.unshift({ id: state.nextSnowflake, ts: newTs, text: txt, status: 'delivered' });
    if (state.messages.length > 6) state.messages.pop();
    document.getElementById('cqlBanner').textContent =
      'Prepended Snowflake #' + state.nextSnowflake + ' at head of conv 9042; wrote tombstone for old CK (' + prevTs + ', 9042) & upserted (' + newTs + ', 9042) with unread_count = ' + unreadCount() + '.';
    renderSvg();
  });

  document.getElementById('btnRead').addEventListener('click', function () {
    state.messages.forEach(function (m) { m.status = 'read'; });
    document.getElementById('cqlBanner').textContent =
      'Updated message_status partition (9042, 202) → READ and set user_conversations.unread_count = 0. Zero rewrites on messages table!';
    renderSvg();
  });

  document.getElementById('btnPage').addEventListener('click', function () {
    var visibleMax = Math.min(6, state.messages.length);
    if (state.pageStart + state.pageSize >= visibleMax) {
      state.pageStart = 0;
      document.getElementById('cqlBanner').textContent =
        'Wrapped back to partition HEAD: SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3;';
    } else {
      var cursorId = state.messages[state.pageStart + state.pageSize - 1].id;
      state.pageStart += state.pageSize;
      document.getElementById('cqlBanner').textContent =
        'Keyset cursor seek: SELECT * FROM messages WHERE conversation_id = 9042 AND message_id < ' + cursorId + ' LIMIT 3; -- O(1) SSTable index jump, no OFFSET scan!';
    }
    renderSvg();
  });

  document.getElementById('btnReset').addEventListener('click', function () {
    init();
    document.getElementById('cqlBanner').textContent =
      'SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3; -- Sequential SSTable read from partition head (DESC).';
    renderSvg();
  });

  init();
  renderSvg();
})();
</script>
</body>
</html>
```

### message_status (Cassandra)

| Field           | Type                              | Description                                                                                                   |
| --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PARTITION KEY (composite) | First part of composite partition key.                                                                        |
| user_id         | BIGINT, PARTITION KEY (composite) | Together with conversation_id, partitions status by "which user in which conversation."                       |
| message_id      | BIGINT, CLUSTERING KEY            | Which message this status refers to. Enables range scans: "all unread messages for user X in conversation Y." |
| status          | ENUM('sent','delivered','read')   | Progression: sent → delivered (reached device) → read (user opened). Only moves forward, never backward.      |
| updated_at      | TIMESTAMP                         | When the status last changed. Used for "last seen" indicators.                                                |

**Why partition by (conversation_id, user_id)?** The query "how many unread messages does user X have in conversation Y" needs to scan message_status for that specific partition. This key makes it a single-partition query.

### user_conversations (Cassandra)

| Field                | Type                           | Description                                                                                                                                      |
| -------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| user_id              | BIGINT, PARTITION KEY          | Each user's inbox lives on one partition (`PRIMARY KEY ((user_id), last_message_at, conversation_id)`).                                          |
| last_message_at      | TIMESTAMP, CLUSTERING KEY DESC | Sorts conversations by most recent activity. DESC means opening the app immediately shows the most active chats.                                 |
| conversation_id      | BIGINT, CLUSTERING KEY ASC     | Tie-breaker clustering column ensuring two conversations updated in the same millisecond never overwrite each other.                             |
| last_message_preview | TEXT                           | Truncated preview of the last message (e.g., "Hey, are you coming to..."). Denormalized to avoid fetching the messages table for the inbox view. |
| unread_count         | INT                            | Number of unread messages. Denormalized counter, updated on new message and on read receipt.                                                     |

**Why include `conversation_id` in `PRIMARY KEY ((user_id), last_message_at, conversation_id)`?** Without `conversation_id` in the clustering key, two group chats receiving a message at the exact same `last_message_at` millisecond would share an identical primary key `(user_id, last_message_at)` and silently overwrite one chat in the user's inbox. Because `last_message_at` is a clustering key, bumping a chat to the top deletes its prior `(user_id, old_last_message_at, conversation_id)` cell and inserts the new `(user_id, new_last_message_at, conversation_id)` cell in one batch.

**Why denormalize `last_message_preview` and `unread_count`?** The inbox screen is the most viewed page. Without denormalization, rendering it would require joining conversations → messages → message_status, which is impossible in Cassandra and expensive even in a relational DB at scale.

## ER Diagram

```mermaid
erDiagram
    users ||--o{ conversation_members : "joins conversations"
    conversations ||--o{ conversation_members : "has members"
    conversations ||--o{ messages : "partitioned by conversation_id"
    conversations ||--o{ message_status : "partitioned by (conversation_id, user_id)"
    users ||--o{ message_status : "tracks per-user delivery/read"
    messages ||..o{ message_status : "status per message_id"
    users ||--o{ user_conversations : "inbox partitioned by user_id"
    conversations ||..o{ user_conversations : "denormalized inbox entry"

    users {
        BIGINT user_id PK
        VARCHAR username UK
        VARCHAR display_name
        VARCHAR email
        VARCHAR phone UK
        VARCHAR avatar_url
        TEXT public_key
        VARCHAR status_message
    }
    conversations {
        BIGINT conversation_id PK
        ENUM type
        VARCHAR name
        VARCHAR avatar_url
        BIGINT creator_id FK
    }
    conversation_members {
        BIGINT conversation_id PK, FK
        BIGINT user_id PK, FK
        ENUM role
        VARCHAR nickname
        TIMESTAMP joined_at
        TIMESTAMP muted_until
    }
    messages {
        BIGINT conversation_id PK
        BIGINT message_id PK
        BIGINT sender_id
        ENUM message_type
        TEXT content
        MAP metadata
        BIGINT reply_to_id
        BOOLEAN is_deleted
        TIMESTAMP created_at
    }
    message_status {
        BIGINT conversation_id PK
        BIGINT user_id PK
        BIGINT message_id PK
        ENUM status
        TIMESTAMP updated_at
    }
    user_conversations {
        BIGINT user_id PK
        TIMESTAMP last_message_at PK
        BIGINT conversation_id PK
        TEXT last_message_preview
        INT unread_count
    }
```


## Data Flow

### Sending a Message

```mermaid
flowchart TD
    A[User A types message] --> B[Client encrypts with recipient public key]
    B --> C[Send via WebSocket to Chat Server]
    C --> D[Generate Snowflake message_id]
    D --> E[Write to Cassandra in parallel]
    E --> E1[INSERT into messages]
    E --> E2[UPDATE user_conversations for all members]
    E --> E3[INSERT message_status as sent]
    E1 --> F[Publish event to Kafka]
    F --> G[Fan-out Service reads event]
    G --> H{Recipient online?}
    H -->|Yes| I[Route via WebSocket]
    I --> J[Update status to delivered]
    H -->|No| K[Send push notification]
    J --> L[User B opens conversation]
    L --> M[Send read receipt via WebSocket]
    M --> N[Update status to read + reset unread_count]
```

### Loading the Inbox

```mermaid
flowchart TD
    A[User opens app] --> B[Query user_conversations by user_id]
    B --> C[Return conversation list with previews + unread counts]
    C --> D[User taps a conversation]
    D --> E[Query messages by conversation_id LIMIT 50]
    E --> F[Display most recent messages]
    F --> G[User scrolls up]
    G --> H[Query next page: message_id < last_seen_id]
```

**Why Kafka between Chat Server and Fan-out?** The sending user's Chat Server should not be responsible for delivering to all recipients. Kafka decouples the write path from the delivery path, allowing independent scaling of each. It also provides durability: if the fan-out service crashes, messages are not lost.

**Why separate `messages` from `message_status`?** A message is written once but its status is updated per-recipient (sent → delivered → read). Mixing them would cause write amplification: every status update would rewrite the full message row in Cassandra.
