# WebRTC Fundamentals

A comprehensive guide for software engineers covering the complete WebRTC stack,
from high-level architecture down to protocol-level details.

---

## Table of Contents

1. [What is WebRTC](#1-what-is-webrtc)
2. [WebRTC Architecture](#2-webrtc-architecture)
3. [Signaling](#3-signaling)
4. [SDP (Session Description Protocol)](#4-sdp-session-description-protocol)
5. [ICE (Interactive Connectivity Establishment)](#5-ice-interactive-connectivity-establishment)
6. [STUN](#6-stun)
7. [TURN](#7-turn)
8. [DTLS and SRTP](#8-dtls-and-srtp)
9. [Media Pipeline](#9-media-pipeline)
10. [RTCPeerConnection API](#10-rtcpeerconnection-api)
11. [getUserMedia / MediaDevices API](#11-getusermedia--mediadevices-api)
12. [Complete Code Example](#12-complete-code-example)
13. [Common Interview Questions](#13-common-interview-questions)

---

## 1. What is WebRTC

### History

WebRTC (Web Real-Time Communication) is an open-source project that provides
browsers and mobile applications with real-time communication capabilities via
simple APIs. Its history is rooted in strategic acquisitions by Google:

- **2010**: Google acquires **On2 Technologies** for $124.6 million. On2 created
  the VP8 video codec, which Google subsequently open-sourced as part of the
  WebM project. VP8 and its successor VP9 became foundational video codecs in
  WebRTC.

- **2010**: Google acquires **Global IP Solutions (GIPS)** for $68.2 million.
  GIPS was a Swedish company that developed real-time voice and video processing
  engines used by companies including Yahoo, AOL, and Oovoo. GIPS provided:

  - Audio codecs (iSAC, iLBC)
  - Acoustic Echo Cancellation (AEC)
  - Automatic Gain Control (AGC)
  - Noise Reduction
  - Video processing (jitter buffer, error concealment)

- **2011**: Google open-sources the GIPS technology under a BSD license and
  proposes WebRTC as a web standard. The first WebRTC-enabled browser was
  Chrome Canary in late 2011.

- **2012**: Firefox adds WebRTC support. The first cross-browser video call
  between Chrome and Firefox is demonstrated.

- **2017**: Safari adds WebRTC support in Safari 11 with iOS 11, the last major
  holdout.

- **2021**: WebRTC 1.0 reaches W3C Recommendation status, marking formal
  standardization after a decade of development.

### Standards Bodies

WebRTC is jointly standardized by two organizations:

| Organization                               | Scope           | Key Specifications                                       |
| ------------------------------------------ | --------------- | -------------------------------------------------------- |
| **W3C** (World Wide Web Consortium)        | JavaScript APIs | `RTCPeerConnection`, `MediaStream`, `RTCDataChannel`     |
| **IETF** (Internet Engineering Task Force) | Wire protocols  | ICE, DTLS-SRTP, SCTP, SDP extensions, codec requirements |

Key RFCs include:

- **RFC 8825** - Overview: Real-Time Communication in Web Browsers
- **RFC 8826** - Security Architecture
- **RFC 8827** - Security Considerations for WebRTC
- **RFC 8829** - JavaScript Session Establishment Protocol (JSEP)
- **RFC 8834** - Media Transport and Use of RTP
- **RFC 8835** - Transports for WebRTC
- **RFC 7742** - WebRTC Video Processing and Codec Requirements
- **RFC 7874** - WebRTC Audio Codec and Processing Requirements

### Browser Support

As of 2025, WebRTC is supported in all major browsers:

| Browser          | Support Since         | Notes                                  |
| ---------------- | --------------------- | -------------------------------------- |
| Chrome           | 2012 (v23)            | Full support, reference implementation |
| Firefox          | 2013 (v22)            | Full support                           |
| Safari           | 2017 (v11)            | Initially limited, now full support    |
| Edge             | 2018 (Chromium-based) | Full support via Chromium              |
| Opera            | 2013                  | Full support via Chromium              |
| Samsung Internet | 2016                  | Full support                           |
| iOS Safari       | iOS 11+               | Full support                           |
| Android WebView  | Chrome 28+            | Supported                              |

### The Peer-to-Peer Promise

WebRTC enables direct peer-to-peer communication between browsers without
requiring media to pass through a server. This provides:

- **Low latency**: No intermediate server adds round-trip delay
- **Reduced bandwidth cost**: Server does not relay media (in direct cases)
- **End-to-end encryption**: DTLS-SRTP is mandatory, not optional
- **No plugins**: Runs natively in the browser via JavaScript APIs
- **Rich media**: Audio, video, and arbitrary data channels

However, the "peer-to-peer" nature has important caveats:

- **Signaling still requires a server** to exchange session metadata
- **NAT traversal** may require STUN/TURN servers
- **Roughly 15-20% of connections** require a TURN relay, making them
  effectively server-mediated at the transport level
- **Multi-party calls** often require an SFU (Selective Forwarding Unit)
  or MCU (Multipoint Control Unit) server

---

## 2. WebRTC Architecture

### The Full Stack

```html preview title="The Full Stack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Full Stack</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>The Full Stack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-webrtc-fundamentals-0-0-title 06-webrtc-fundamentals-0-0-desc">
        <title id="06-webrtc-fundamentals-0-0-title">The Full Stack</title>
        <desc id="06-webrtc-fundamentals-0-0-desc">Steps diagram for The Full Stack illustrating relationships across APPLICATION LAYER getUserMedia() (MediaStream) | RTCPeerConnection (Offer/Answer) | RTCDataChannel (SCTP), SESSION LAYER SDP (Session Description Protoco</desc>
        <defs>
          <pattern id="06-webrtc-fundamentals-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-webrtc-fundamentals-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-webrtc-fundamentals-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-webrtc-fundamentals-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-webrtc-fundamentals-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-webrtc-fundamentals-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: APPLICATION LAYER">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APPLICATION LAYER</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">getUserMedia() (MediaStream) |</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">RTCPeerConnection (Offer/Answer) |…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: SESSION LAYER">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SESSION LAYER</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SDP (Session Description Protocol)</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; JSEP (JS Session Establishment P…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: SECURITY LAYER">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SECURITY LAYER</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DTLS (Datagram TLS) &amp; SRTP (Secure</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Real-Time Transport Protocol)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: TRANSPORT &amp; NAT TRAVERSAL…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TRANSPORT &amp; NAT TRAVERSAL…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ICE (Interactive Connectivity</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Establishment) | STUN | TURN</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: NETWORK LAYER">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NETWORK LAYER</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">UDP (preferred) / TCP fallback</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

### Layer-by-Layer Breakdown

**Application Layer**: The JavaScript APIs that developers interact with.
`getUserMedia` captures local media, `RTCPeerConnection` manages the connection
and media exchange, and `RTCDataChannel` provides arbitrary data transport.

**Session Layer**: SDP describes the session parameters (codecs, resolutions,
network candidates). JSEP defines the offer/answer exchange model implemented
by browser APIs.

**Security Layer**: DTLS performs the key exchange. SRTP encrypts and
authenticates media packets. This layer is mandatory in WebRTC --- there is no
way to send unencrypted media.

**Transport Layer**: ICE determines the best network path between peers, using
STUN to discover public addresses and TURN to relay traffic when direct
connectivity is impossible.

**Network Layer**: WebRTC prefers UDP for low-latency media transport. TCP is
used as a fallback (ICE TCP candidates) and for TURN-over-TCP when UDP is
blocked by firewalls.

### Detailed Data Flow

```
Peer A                                              Peer B
+------------------+                         +------------------+
| Camera/Mic       |                         | Camera/Mic       |
|    |              |                         |    |              |
| getUserMedia()   |                         | getUserMedia()   |
|    |              |                         |    |              |
| MediaStream      |                         | MediaStream      |
|    |              |                         |    |              |
| addTrack()       |                         | addTrack()       |
|    |              |                         |    |              |
| RTCPeerConnection|                         | RTCPeerConnection|
|    |              |                         |    |              |
| createOffer()    |                         | createAnswer()   |
|    |              |                         |    |              |
| SDP Offer  ------+--> Signaling Server -->-+-- SDP Offer      |
| SDP Answer ------+-<-- Signaling Server -<-+-- SDP Answer     |
|    |              |                         |    |              |
| ICE Candidates --+--> Signaling Server -->-+-- ICE Candidates |
| ICE Candidates --+-<-- Signaling Server -<-+-- ICE Candidates |
|    |              |                         |    |              |
| ICE Connectivity Checks (STUN Binding)     |    |              |
|    |<============= Direct or TURN ========>|    |              |
|    |              |                         |    |              |
| DTLS Handshake <=========================> | DTLS Handshake   |
|    |              |                         |    |              |
| SRTP Encrypted Media <===================> | SRTP Media       |
+------------------+                         +------------------+
```

---

## 3. Signaling

### Why WebRTC Does Not Define Signaling

A deliberate design decision: WebRTC specifies how media is transported but
not how peers discover each other or exchange session metadata. This was
intentional for several reasons:

1. **Interoperability with existing systems**: Applications may need to
   integrate with SIP, XMPP, or proprietary signaling infrastructure
2. **Flexibility**: Different applications have different requirements
   (1:1 calls, group calls, broadcast)
3. **Simplicity**: Keeping signaling out of the spec keeps the spec focused
   on real-time media transport
4. **Existing solutions**: HTTP, WebSocket, and other transport mechanisms
   already solve the signaling problem well

### What Gets Exchanged in Signaling

Signaling must convey three types of information:

1. **Session Description (SDP)**: Codec capabilities, media types, connection
   parameters
2. **ICE Candidates**: Network addresses and ports that the peer can be
   reached at
3. **Session Control**: Join, leave, mute, hold, transfer operations

### The Offer/Answer Model

WebRTC uses an offer/answer model defined by JSEP (RFC 8829):

```html preview title="The Offer/Answer Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Offer/Answer Model</title>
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
    <p class="eyebrow">Sequence · Frontier Tech</p>
    <h1>The Offer/Answer Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-webrtc-fundamentals-1-1-title 06-webrtc-fundamentals-1-1-desc">
        <title id="06-webrtc-fundamentals-1-1-title">The Offer/Answer Model</title>
        <desc id="06-webrtc-fundamentals-1-1-desc">Sequence diagram for The Offer/Answer Model illustrating relationships across Caller (Offerer), Callee (Answerer).</desc>
        <defs>
          <pattern id="06-webrtc-fundamentals-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-webrtc-fundamentals-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-webrtc-fundamentals-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-webrtc-fundamentals-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-webrtc-fundamentals-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-webrtc-fundamentals-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="358" y1="108" x2="358" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="108" x2="554" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Caller to Callee">
          <line class="dd-line-link" x1="358" y1="152" x2="554" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-link)"/>
          <rect class="dd-mask" x="394" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="456" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDP OFFER (VIA SIGN…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Callee to Caller">
          <line class="dd-line-accent" x1="554" y1="200" x2="358" y2="200" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="394" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="456" y="190" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDP ANSWER (VIA SIG…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Caller to Callee">
          <line class="dd-line-link" x1="358" y1="248" x2="554" y2="248" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-link)"/>
          <rect class="dd-mask" x="394" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="456" y="238" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRICKLE ICE CANDIDA…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Caller to Callee">
          <line class="dd-line-link" x1="358" y1="296" x2="554" y2="296" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-link)"/>
          <rect class="dd-mask" x="398" y="277" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="456" y="286" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BIDIRECTIONAL SRTP…</text>
        </g>
        <rect class="dd-mask" x="288" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="288" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="296" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="312" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Caller</text>
        <text class="dd-txt-muted" x="358" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Offerer</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="484" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="492" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="506" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Callee</text>
        <text class="dd-txt-muted" x="554" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Answerer</text>
        <line class="dd-rule" x1="40" y1="368" x2="920" y2="368" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="384" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="400" x2="68" y2="400" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="400" x2="212" y2="400" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#06-webrtc-fundamentals-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="400" x2="352" y2="400" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-webrtc-fundamentals-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Common Signaling Approaches

#### WebSocket

The most popular approach for web applications. Provides full-duplex
communication, low latency, and natural fit for real-time signaling.

```javascript
// Signaling via WebSocket
const ws = new WebSocket('wss://signaling.example.com');

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  switch (message.type) {
    case 'offer':
      handleOffer(message.sdp);
      break;
    case 'answer':
      handleAnswer(message.sdp);
      break;
    case 'candidate':
      handleCandidate(message.candidate);
      break;
  }
};

function sendSignal(message) {
  ws.send(JSON.stringify(message));
}
```

#### HTTP Long Polling / Server-Sent Events

Used when WebSocket is not available. Higher latency but works through more
restrictive firewalls and proxies.

#### SIP (Session Initiation Protocol)

Used for interoperability with existing VoIP infrastructure. SIP over
WebSocket (RFC 7118) is commonly used with libraries like JsSIP or SIP.js.

#### XMPP (Jingle)

Used in some messaging platforms. Jingle (XEP-0166) is the XMPP extension
for session negotiation.

#### Custom REST API

Some applications use simple HTTP POST endpoints for exchanging SDP and
candidates, polling for updates. Simple but higher latency.

### Trickle ICE vs Vanilla ICE

- **Vanilla ICE**: All ICE candidates are gathered before the SDP is sent.
  Slower but simpler.
- **Trickle ICE** (RFC 8838): ICE candidates are sent incrementally as they
  are discovered. Faster connection establishment. This is the preferred
  approach in modern implementations.

---

## 4. SDP (Session Description Protocol)

### Overview

SDP (RFC 8866, originally RFC 4566) is a text-based format for describing
multimedia sessions. In WebRTC, SDP carries codec capabilities, media
descriptions, ICE candidates, DTLS fingerprints, and more.

SDP was not designed for WebRTC --- it predates it by decades. WebRTC
reuses SDP with extensions, which is why SDP in WebRTC can appear verbose
and sometimes confusing.

### SDP Anatomy Line by Line

An SDP message consists of lines in the format `<type>=<value>`:

```
v=0
o=- 4622731051429708location 2 IN IP4 127.0.0.1
s=-
t=0 0
a=group:BUNDLE 0 1
a=extmap-allow-mixed
a=msid-semantic: WMS stream0

m=audio 9 UDP/TLS/RTP/SAVPF 111 103 104 9 0 8 106 105 13 110 112 113 126
c=IN IP4 0.0.0.0
a=rtcp:9 IN IP4 0.0.0.0
a=ice-ufrag:abcd
a=ice-pwd:efghijklmnopqrstuvwxyz1234
a=ice-options:trickle
a=fingerprint:sha-256 AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99
a=setup:actpass
a=mid:0
a=extmap:1 urn:ietf:params:rtp-hdrext:ssrc-audio-level
a=extmap:2 http://www.webrtc.org/experiments/rtp-hdrext/abs-send-time
a=sendrecv
a=msid:stream0 audioTrack0
a=rtcp-mux
a=rtpmap:111 opus/48000/2
a=rtcp-fb:111 transport-cc
a=fmtp:111 minptime=10;useinbandfec=1
a=rtpmap:103 ISAC/16000
a=rtpmap:9 G722/8000
a=rtpmap:0 PCMU/8000
a=rtpmap:8 PCMA/8000
a=ssrc:1234567890 cname:localCname
a=candidate:1 1 udp 2113937151 192.168.1.100 54321 typ host
a=candidate:2 1 udp 1845501695 203.0.113.50 12345 typ srflx raddr 192.168.1.100 rport 54321
a=candidate:3 1 udp 8331263 198.51.100.10 3478 typ relay raddr 203.0.113.50 rport 12345

m=video 9 UDP/TLS/RTP/SAVPF 96 97 98 99 100 101
c=IN IP4 0.0.0.0
a=rtcp:9 IN IP4 0.0.0.0
a=ice-ufrag:abcd
a=ice-pwd:efghijklmnopqrstuvwxyz1234
a=fingerprint:sha-256 AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99
a=setup:actpass
a=mid:1
a=extmap:14 urn:ietf:params:rtp-hdrext:toffset
a=extmap:2 http://www.webrtc.org/experiments/rtp-hdrext/abs-send-time
a=extmap:3 urn:3gpp:video-orientation
a=sendrecv
a=msid:stream0 videoTrack0
a=rtcp-mux
a=rtcp-rsize
a=rtpmap:96 VP8/90000
a=rtcp-fb:96 goog-remb
a=rtcp-fb:96 transport-cc
a=rtcp-fb:96 ccm fir
a=rtcp-fb:96 nack
a=rtcp-fb:96 nack pli
a=rtpmap:97 rtx/90000
a=fmtp:97 apt=96
a=rtpmap:98 H264/90000
a=rtcp-fb:98 goog-remb
a=rtcp-fb:98 transport-cc
a=rtcp-fb:98 ccm fir
a=rtcp-fb:98 nack
a=rtcp-fb:98 nack pli
a=fmtp:98 level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42001f
a=ssrc:9876543210 cname:localCname
```

### Line-by-Line Explanation

**Session-level fields:**

| Line                            | Meaning                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `v=0`                           | Protocol version. Always 0.                                                     |
| `o=- 462... 2 IN IP4 127.0.0.1` | Origin: username (-), session ID, version, network type, address type, address  |
| `s=-`                           | Session name. Typically unused in WebRTC (set to `-`).                          |
| `t=0 0`                         | Timing: start time and stop time. 0 0 means the session is permanent.           |
| `a=group:BUNDLE 0 1`            | BUNDLE groups media sections (audio `0` and video `1`) onto a single transport. |
| `a=extmap-allow-mixed`          | Allows mixing one-byte and two-byte RTP header extensions.                      |
| `a=msid-semantic: WMS stream0`  | MediaStream identification semantic. `WMS` = WebRTC Media Streams.              |

**Media-level fields (per m= section):**

| Line                                      | Meaning                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| `m=audio 9 UDP/TLS/RTP/SAVPF 111 103 ...` | Media type, port (9 = placeholder with ICE), profile, payload type numbers      |
| `c=IN IP4 0.0.0.0`                        | Connection address. 0.0.0.0 is a placeholder; actual address determined by ICE. |
| `a=rtcp:9 IN IP4 0.0.0.0`                 | RTCP connection info. Also a placeholder.                                       |
| `a=ice-ufrag:abcd`                        | ICE username fragment for authentication.                                       |
| `a=ice-pwd:efgh...`                       | ICE password for authentication.                                                |
| `a=ice-options:trickle`                   | Supports trickle ICE (incremental candidate delivery).                          |
| `a=fingerprint:sha-256 AA:BB:...`         | DTLS certificate fingerprint for identity verification.                         |
| `a=setup:actpass`                         | DTLS role: offerer proposes `actpass` (willing to be active or passive).        |
| `a=mid:0`                                 | Media identification tag. Referenced by BUNDLE grouping.                        |
| `a=sendrecv`                              | Direction: send and receive media. Others: `sendonly`, `recvonly`, `inactive`.  |
| `a=msid:stream0 audioTrack0`              | Associates this media with a MediaStream and track ID.                          |
| `a=rtcp-mux`                              | Multiplex RTP and RTCP on the same port. Mandatory in WebRTC.                   |
| `a=rtpmap:111 opus/48000/2`               | Payload type 111 maps to Opus codec, 48kHz, 2 channels.                         |
| `a=fmtp:111 minptime=10;useinbandfec=1`   | Format parameters: minimum packet time 10ms, in-band FEC enabled.               |
| `a=rtcp-fb:111 transport-cc`              | RTCP feedback: transport-wide congestion control for payload 111.               |
| `a=ssrc:1234567890 cname:localCname`      | Synchronization source identifier and canonical name.                           |
| `a=candidate:...`                         | ICE candidate (see ICE section for full breakdown).                             |

### ICE Candidates in SDP

Candidates can appear inline in the SDP or be trickled separately:

```
a=candidate:foundation component-id transport priority address port typ type [raddr related-addr] [rport related-port]
```

Example breakdown:

```
a=candidate:2 1 udp 1845501695 203.0.113.50 12345 typ srflx raddr 192.168.1.100 rport 54321
            ^  ^  ^   ^          ^             ^         ^          ^                ^
            |  |  |   |          |             |         |          |                |
        found. comp proto priority  public-IP  port    type     private-IP      private-port
```

### Plan B vs Unified Plan

Historically there were two competing approaches to representing multiple
media tracks in SDP:

**Plan B** (Google's approach, now deprecated):

- Multiple tracks of the same media type share a single `m=` line
- Tracks distinguished by SSRC
- Used in older Chrome versions

**Unified Plan** (RFC 8829, current standard):

- Each track gets its own `m=` line
- Tracks identified by `a=mid` attribute
- Uses `a=msid` to associate tracks with MediaStreams
- Supported by all modern browsers
- Allows mid-session track addition/removal

```
// Plan B (DEPRECATED): One m=audio line with multiple SSRCs
m=audio 9 UDP/TLS/RTP/SAVPF 111
a=ssrc:1111 cname:peer1
a=ssrc:2222 cname:peer2

// Unified Plan (CURRENT): Separate m= lines per track
m=audio 9 UDP/TLS/RTP/SAVPF 111
a=mid:0
a=msid:stream1 track1

m=audio 9 UDP/TLS/RTP/SAVPF 111
a=mid:1
a=msid:stream2 track2
```

---

## 5. ICE (Interactive Connectivity Establishment)

### The NAT Problem

Most devices sit behind NAT (Network Address Translation) routers. A device
with private IP `192.168.1.100` cannot be directly reached from the public
internet. ICE (RFC 8445) solves the problem of establishing connectivity
between two peers behind NATs.

### NAT Types

Understanding NAT types is critical for predicting WebRTC connectivity:

```
+------------------------------------------------------------------+
|                         NAT TYPES                                 |
+------------------------------------------------------------------+
|                                                                    |
|  1. Full Cone NAT (Least Restrictive)                             |
|     - Any external host can send to the mapped port               |
|     - Once mapping is created, it's open to everyone              |
|                                                                    |
|     Internal: 192.168.1.100:5000                                  |
|     External: 203.0.113.50:12345                                  |
|     Any host can send to 203.0.113.50:12345                       |
|                                                                    |
|  2. Address-Restricted Cone NAT                                   |
|     - Only hosts that the internal host has sent to can reply      |
|     - Checks source IP but not source port                        |
|                                                                    |
|     Internal sends to 198.51.100.5:80                             |
|     198.51.100.5 (any port) can send back                         |
|     198.51.100.6 CANNOT send back                                 |
|                                                                    |
|  3. Port-Restricted Cone NAT                                     |
|     - Checks both source IP AND source port                       |
|                                                                    |
|     Internal sends to 198.51.100.5:80                             |
|     198.51.100.5:80 can send back                                 |
|     198.51.100.5:81 CANNOT send back                              |
|                                                                    |
|  4. Symmetric NAT (Most Restrictive)                              |
|     - Different mapping for each destination                       |
|     - Cannot be traversed by STUN alone                            |
|     - Requires TURN relay                                          |
|                                                                    |
|     Internal sends to Host A => Mapped to 203.0.113.50:12345     |
|     Internal sends to Host B => Mapped to 203.0.113.50:12346     |
|     (Different external port per destination!)                     |
|                                                                    |
+------------------------------------------------------------------+
```

**Connectivity matrix between NAT types:**

```
                   Full Cone  Addr-Rest  Port-Rest  Symmetric
Full Cone            STUN       STUN       STUN       STUN
Addr-Restricted      STUN       STUN       STUN       STUN
Port-Restricted      STUN       STUN       STUN       TURN*
Symmetric            STUN       STUN       TURN*      TURN
                                          (* sometimes works)
```

### ICE Candidate Types

ICE gathers multiple candidates and tests them to find the best path:

| Type    | Name             | Description                                                   | Priority |
| ------- | ---------------- | ------------------------------------------------------------- | -------- |
| `host`  | Host candidate   | Local interface address (e.g., 192.168.1.100:5000)            | Highest  |
| `srflx` | Server Reflexive | Public address discovered via STUN (e.g., 203.0.113.50:12345) | Medium   |
| `prflx` | Peer Reflexive   | Discovered during connectivity checks (surprise address)      | Medium   |
| `relay` | Relay candidate  | Address allocated on a TURN server                            | Lowest   |

### Candidate Gathering Process

```
+-------------------------------------------------------------------+
|                   ICE CANDIDATE GATHERING                          |
+-------------------------------------------------------------------+
|                                                                    |
|  Step 1: Enumerate local interfaces                               |
|    -> host candidates (192.168.1.100:5000, 10.0.0.5:5001, etc.)  |
|                                                                    |
|  Step 2: Send STUN Binding Requests to STUN server               |
|    -> server reflexive candidates (203.0.113.50:12345)            |
|                                                                    |
|  Step 3: Send TURN Allocate Requests to TURN server              |
|    -> relay candidates (198.51.100.10:49152)                      |
|                                                                    |
|  Step 4: Report all candidates to application (onicecandidate)    |
|                                                                    |
|  Step 5: Signal candidates to remote peer via signaling channel   |
|                                                                    |
+-------------------------------------------------------------------+
```

### Connectivity Checks

Once both peers have exchanged candidates, ICE forms candidate pairs and
performs connectivity checks:

```
ICE Connectivity Check Flow
============================

Peer A                                              Peer B
  |                                                    |
  |  Form candidate pairs from local + remote          |
  |  Sort by priority                                  |
  |                                                    |
  |  1. STUN Binding Request (USE-CANDIDATE) -------> |
  |     From: A.host     To: B.host                    |
  |                                                    |
  |  <---- STUN Binding Response (Success) ----------  |
  |        Pair (A.host, B.host) = SUCCEEDED           |
  |                                                    |
  |  2. STUN Binding Request -----------------------> |
  |     From: A.host     To: B.srflx                   |
  |                                                    |
  |  <---- STUN Binding Response (Success) ----------  |
  |        Pair (A.host, B.srflx) = SUCCEEDED          |
  |                                                    |
  |  3. STUN Binding Request -----------------------> |
  |     From: A.srflx    To: B.host                    |
  |                                                    |
  |  X---- Timeout (FAILED) -----X                     |
  |        Pair (A.srflx, B.host) = FAILED             |
  |                                                    |
  |  ... (continue for all pairs)                      |
  |                                                    |
  |  Select best successful pair as nominated pair      |
  |                                                    |
  |  ======= Media flows on nominated pair =========>  |
  |  <======= Media flows on nominated pair =========  |
```

### Nomination

ICE uses nomination to select which candidate pair will carry media:

- **Regular nomination**: The controlling agent (typically the offerer) tests
  all pairs, then sends a new check with the `USE-CANDIDATE` flag on the
  selected pair.
- **Aggressive nomination**: The controlling agent sets `USE-CANDIDATE` on
  every check. The first pair that succeeds is nominated. Faster but may
  select a suboptimal path.

### ICE States

The `RTCPeerConnection.iceConnectionState` property tracks the ICE state:

```html preview title="ICE States"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ICE States</title>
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
    <p class="eyebrow">State Machine · Frontier Tech</p>
    <h1>ICE States</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1204" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-webrtc-fundamentals-2-2-title 06-webrtc-fundamentals-2-2-desc">
        <title id="06-webrtc-fundamentals-2-2-title">ICE States</title>
        <desc id="06-webrtc-fundamentals-2-2-desc">State Machine diagram for ICE States illustrating relationships across [start], new, checking, connected and 4 related components.</desc>
        <defs>
          <pattern id="06-webrtc-fundamentals-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-webrtc-fundamentals-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-webrtc-fundamentals-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-webrtc-fundamentals-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-webrtc-fundamentals-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-webrtc-fundamentals-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 452,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 456,192 V 208 Q 456,212 452,212 H 452 Q 448,212 448,216 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 429,320 V 332 Q 429,340 437,340 H 471 Q 479,340 479,348 V 416" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-webrtc-fundamentals-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 475,320 V 348 Q 475,356 483,356 H 540 Q 548,356 548,364 V 828 Q 548,836 540,836 H 479 Q 471,836 471,844 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 417,480 V 492 Q 417,500 425,500 H 452 Q 460,500 460,508 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 452,480 V 508 Q 452,516 460,516 H 556 Q 564,516 564,524 V 652 Q 564,660 556,660 H 554 a 6,6 0 0,0 -12,0 H 495 Q 487,660 487,668 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 437,640 V 669 Q 437,676 444,676 H 445 Q 452,676 452,683 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 417,752 V 700 Q 417,692 409,692 H 364 Q 356,692 356,684 V 380 Q 356,372 364,372 H 425 Q 433,372 433,380 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 444,816 V 844 Q 444,852 436,852 H 433 Q 425,852 425,860 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 464,960 V 972 Q 464,980 456,980 H 425 Q 417,980 417,988 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 487,480 V 524 Q 487,532 495,532 H 542 a 6,6 0 0,1 12,0 H 572 Q 580,532 580,540 V 988 Q 580,996 572,996 H 460 Q 452,996 452,1004 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 483,640 V 700 Q 483,708 491,708 H 542 a 6,6 0 0,1 12,0 H 588 Q 596,708 596,716 V 1004 Q 596,1012 588,1012 H 495 Q 487,1012 487,1020 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-2-2-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 429,320 V 332 Q 429,340 437,340 H 471 Q 479,340 479,348 V 416"/>
        <rect class="dd-mask" x="456" y="228" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="504" y="237" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ICE CANDIDATES…</text>
        <rect class="dd-mask" x="487" y="372" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="535" y="381" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NOMINATED PAIR…</text>
        <rect class="dd-mask" x="556" y="590" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="599" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALL CANDIDATE P…</text>
        <rect class="dd-mask" x="468" y="532" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="541" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALL CHECKS FINI…</text>
        <rect class="dd-mask" x="572" y="565" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="622" y="574" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TEMPORARY CONNE…</text>
        <rect class="dd-mask" x="460" y="708" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="717" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TEMPORARY CONNE…</text>
        <rect class="dd-mask" x="364" y="526" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="535" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONNECTIVITY RE…</text>
        <rect class="dd-mask" x="433" y="868" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="459" y="877" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TIMEOUT</text>
        <rect class="dd-mask" x="588" y="758" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="614" y="767" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLOSE()</text>
        <rect class="dd-mask" x="604" y="854" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="630" y="863" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLOSE()</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="452" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: new">
          <rect class="dd-mask" x="376" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">new</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: checking">
          <rect class="dd-mask" x="376" y="256" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="256" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="262" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="299" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">checking</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: connected">
          <rect class="dd-mask" x="376" y="416" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="416" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="422" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="402" y="431" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">connected</text>
          <text class="dd-wm-accent" x="520" y="474" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: completed">
          <rect class="dd-mask" x="376" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">completed</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: disconnected">
          <rect class="dd-mask" x="376" y="752" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="752" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="758" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="767" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="795" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">disconnected</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: failed">
          <rect class="dd-mask" x="376" y="896" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="896" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="902" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">failed</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: closed">
          <rect class="dd-mask" x="376" y="1056" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1056" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1062" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="1071" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="1099" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">closed</text>
        </g>
        <line class="dd-rule" x1="40" y1="1152" x2="920" y2="1152" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1168" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1180" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1180" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### ICE Restart

When connectivity is lost (e.g., network change, NAT rebinding), an ICE
restart can re-establish the connection without full renegotiation:

```javascript
// Trigger ICE restart
const offer = await pc.createOffer({ iceRestart: true });
await pc.setLocalDescription(offer);
// Send offer to remote peer via signaling
```

An ICE restart generates new ICE credentials (`ice-ufrag` and `ice-pwd`)
and triggers fresh candidate gathering, while preserving the existing
DTLS association.

---

## 6. STUN

### Overview

STUN (Session Traversal Utilities for NAT, RFC 8489) allows a client behind
a NAT to discover its public IP address and port mapping. It is a lightweight
request/response protocol.

### How STUN Works

```
STUN Binding Request/Response
==============================

Client (192.168.1.100:5000)       NAT (203.0.113.50)       STUN Server (stun.example.com:3478)
        |                               |                            |
        |  UDP packet ----------------->|                            |
        |  Src: 192.168.1.100:5000      |                            |
        |  Dst: stun.example.com:3478   |                            |
        |                               |                            |
        |       NAT creates mapping     |                            |
        |       192.168.1.100:5000 <--> 203.0.113.50:12345          |
        |                               |                            |
        |                               |  UDP packet -------------->|
        |                               |  Src: 203.0.113.50:12345  |
        |                               |  Dst: stun.example.com:3478|
        |                               |                            |
        |                               |                            | Server sees packet
        |                               |                            | from 203.0.113.50:12345
        |                               |                            |
        |                               |  STUN Binding Response <---|
        |                               |  XOR-MAPPED-ADDRESS:       |
        |                               |    203.0.113.50:12345      |
        |                               |                            |
        |  <----------------------------|                            |
        |  Client now knows its public                               |
        |  address: 203.0.113.50:12345                               |
        |                                                            |
        |  This becomes a "srflx" ICE candidate                      |
```

### STUN Message Structure

```
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|0 0|     STUN Message Type     |       Message Length          |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                     Magic Cookie (0x2112A442)                 |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                                                               |
|                  Transaction ID (96 bits)                      |
|                                                               |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|         Attribute Type        |        Attribute Length        |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                       Attribute Value...                       |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```

Key attributes:

- **MAPPED-ADDRESS**: The public IP:port as seen by the server
- **XOR-MAPPED-ADDRESS**: Same but XOR'd with magic cookie (prevents ALG
  tampering)
- **USERNAME**: Used for ICE authentication
- **MESSAGE-INTEGRITY**: HMAC-SHA1 for message authentication
- **FINGERPRINT**: CRC32 for demultiplexing from other protocols

### STUN Server Operation

A STUN server is extremely lightweight --- it simply echoes back the source
address it sees. This makes STUN servers cheap to operate. Google provides
free public STUN servers:

```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};
```

### STUN Limitations

- Does not work with **Symmetric NAT**: The port mapping changes per
  destination, so the mapping discovered via STUN server is useless for
  communicating with a peer
- Only discovers addresses; does not relay traffic
- Cannot traverse firewalls that block incoming UDP

---

## 7. TURN

### Why TURN Is Needed

When STUN fails (symmetric NAT, restrictive firewalls), TURN (Traversal
Using Relays around NAT, RFC 8656) provides a relay server that both peers
can route media through. TURN guarantees connectivity at the cost of
increased latency and server bandwidth.

### TURN Relay Operation

```
TURN Relay Architecture
========================

Peer A                    TURN Server                    Peer B
(192.168.1.100)          (198.51.100.10)               (10.0.0.50)
     |                         |                            |
     | 1. Allocate Request --->|                            |
     |    (authenticate)       |                            |
     |                         |                            |
     | <-- Allocate Response --|                            |
     |    Relayed Address:     |                            |
     |    198.51.100.10:49152  |                            |
     |                         |                            |
     |  (This relayed address becomes a "relay" candidate)  |
     |                         |                            |
     | 2. CreatePermission --->|                            |
     |    (allow Peer B)       |                            |
     |                         |                            |
     | 3. Send Indication ---->|                            |
     |    Data for Peer B      |                            |
     |                         | 4. Forward data ---------->|
     |                         |    From 198.51.100.10:49152|
     |                         |                            |
     |                         | <--- Data from Peer B -----|
     |                         |      To 198.51.100.10:49152|
     | <-- Data Indication ----|                            |
     |    Data from Peer B     |                            |
     |                         |                            |
```

### TURN Messages

| Message              | Purpose                                                            |
| -------------------- | ------------------------------------------------------------------ |
| **Allocate**         | Request a relay address on the TURN server                         |
| **Refresh**          | Keep the allocation alive (must be refreshed periodically)         |
| **CreatePermission** | Authorize a peer IP to send through the relay                      |
| **ChannelBind**      | Create an efficient channel for a specific peer (reduces overhead) |
| **Send**             | Send data via the relay (uses Send Indication)                     |
| **Data**             | Receive data via the relay (uses Data Indication)                  |

### TURN over TCP and TLS

When UDP is completely blocked:

1. **TURN over TCP**: Client connects to TURN server via TCP. The TURN server
   relays traffic over UDP to the peer. Adds TCP overhead.
2. **TURN over TLS (port 443)**: Client connects to TURN server via TLS on
   port 443. Appears as normal HTTPS traffic to firewalls. Most reliable
   fallback but highest overhead.

```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.example.com:3478' },
    {
      urls: [
        'turn:turn.example.com:3478?transport=udp',
        'turn:turn.example.com:3478?transport=tcp',
        'turns:turn.example.com:443?transport=tcp',
      ],
      username: 'user',
      credential: 'password',
    },
  ],
};
```

### Cost Considerations

TURN servers are expensive because they relay all media traffic:

| Factor            | STUN                                     | TURN                                    |
| ----------------- | ---------------------------------------- | --------------------------------------- |
| **Bandwidth**     | Negligible (only binding requests)       | Full media bandwidth per session        |
| **CPU**           | Minimal                                  | Moderate (relaying, auth)               |
| **Scalability**   | Thousands of concurrent users per server | Hundreds, depends on bandwidth          |
| **Cost**          | Essentially free to run                  | $0.05-0.40 per GB depending on provider |
| **Typical usage** | 80-85% of connections                    | 15-20% of connections                   |

Managed TURN services include Twilio, Xirsys, and Cloudflare. Self-hosted
options include coturn (the most popular open-source TURN server).

### Allocation Lifetime and Refresh

- Default allocation lifetime: 600 seconds (10 minutes)
- Client must send Refresh before expiration
- If allocation expires, the relay address is released and connectivity is lost
- Permissions also expire (300 seconds) and must be refreshed

---

## 8. DTLS and SRTP

### Overview

WebRTC mandates encryption for all media. The security architecture uses:

- **DTLS** (Datagram Transport Layer Security, RFC 6347): Performs the key
  exchange and certificate verification
- **SRTP** (Secure Real-time Transport Protocol, RFC 3711): Encrypts the
  actual media packets
- **DTLS-SRTP** (RFC 5764): The mechanism for deriving SRTP keys from the
  DTLS handshake

### DTLS Handshake

DTLS is essentially TLS adapted for unreliable datagram transport (UDP). The
handshake establishes a shared secret used to derive SRTP keys.

```
DTLS-SRTP Handshake
=====================

Peer A (DTLS Client)                           Peer B (DTLS Server)
       |                                              |
       |  ClientHello -------------------------------->|
       |    (supported cipher suites,                  |
       |     DTLS version, random,                     |
       |     use_srtp extension)                       |
       |                                              |
       |  <------ HelloVerifyRequest (cookie) --------|
       |                                              |
       |  ClientHello (with cookie) ------------------>|
       |                                              |
       |  <-------------- ServerHello ----------------|
       |                 Certificate                   |
       |                 ServerKeyExchange             |
       |                 CertificateRequest            |
       |                 ServerHelloDone               |
       |                                              |
       |  Certificate -------------------------------->|
       |  ClientKeyExchange                            |
       |  CertificateVerify                            |
       |  [ChangeCipherSpec]                           |
       |  Finished ------------------------------------->
       |                                              |
       |  <------------- [ChangeCipherSpec] ----------|
       |  <------------- Finished --------------------|
       |                                              |
       |  DTLS handshake complete                      |
       |  SRTP keys derived from shared secret         |
       |                                              |
       |  ======= SRTP Encrypted Media ============>  |
       |  <====== SRTP Encrypted Media =============  |
```

### DTLS-SRTP Key Derivation

After the DTLS handshake completes:

1. Both peers have a shared master secret
2. The `use_srtp` DTLS extension negotiates an SRTP protection profile
   (e.g., `SRTP_AES128_CM_HMAC_SHA1_80`)
3. SRTP keys are exported from the DTLS master secret using the
   `DTLS-SRTP Key Material Exporter` (RFC 5705)
4. Four keys are derived:
   - Client SRTP master key
   - Server SRTP master key
   - Client SRTP master salt
   - Server SRTP master salt

### Fingerprint Verification

WebRTC uses self-signed certificates for DTLS. Trust is established by
including the certificate fingerprint in the SDP, which is delivered through
the (trusted) signaling channel:

```
a=fingerprint:sha-256 AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:...
```

During the DTLS handshake, each peer verifies that the certificate presented
matches the fingerprint from the SDP. If it does not match, the connection
is rejected. This is why the signaling channel must be secure --- if an
attacker can modify the SDP, they can perform a man-in-the-middle attack.

### SRTP Packet Structure

```
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|V=2|P|X|  CC   |M|     PT      |       Sequence Number         |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                           Timestamp                           |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|           Synchronization Source (SSRC) Identifier            |
+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+
|      ...Encrypted Payload (audio or video frame data)...      |
|                                                               |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                    SRTP Authentication Tag                     |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```

- **RTP header is NOT encrypted** (needed for routing)
- **Payload IS encrypted** using AES-128 Counter Mode
- **Authentication tag** covers the header and encrypted payload (HMAC-SHA1)
- Prevents tampering, eavesdropping, and replay attacks

### Protocol Demultiplexing

Since DTLS, SRTP, SRTCP, and STUN all share the same port (via ICE and
BUNDLE), the first byte of each packet is used to demultiplex:

| First Byte Range | Protocol                          |
| ---------------- | --------------------------------- |
| 0-3              | STUN                              |
| 20-63            | DTLS                              |
| 128-191          | RTP/SRTP                          |
| 192-223          | RTCP/SRTCP (when not muxed, rare) |

---

## 9. Media Pipeline

### End-to-End Media Flow

```html preview title="End-to-End Media Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End Media Flow</title>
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
      max-width: 2860px;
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
    svg { display: block; width: 100%; min-width: 2860px; }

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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>End-to-End Media Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2860 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-webrtc-fundamentals-3-3-title 06-webrtc-fundamentals-3-3-desc">
        <title id="06-webrtc-fundamentals-3-3-title">End-to-End Media Flow</title>
        <desc id="06-webrtc-fundamentals-3-3-desc">Architecture diagram for End-to-End Media Flow illustrating relationships across 1. Capture getUserMedia(), 2. Pre-Process AEC, NS, AGC, 3. Encode VP8/VP9/H.264/AV1, Opus, 4. Packetize RTP packets and 6 related component</desc>
        <defs>
          <pattern id="06-webrtc-fundamentals-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-webrtc-fundamentals-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-webrtc-fundamentals-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-webrtc-fundamentals-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-webrtc-fundamentals-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-webrtc-fundamentals-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="116" width="1336" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="120" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="116" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SENDER PIPELINE</text>
        <rect class="dd-zone" x="1492" y="116" width="1328" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="1504" y="120" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1558" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">RECEIVER PIPELINE</text>
        <path class="dd-line-accent" d="M 224,178 H 260 V 182 H 356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-webrtc-fundamentals-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 508,174 H 538 Q 544,174 544,180 V 180 Q 544,186 550,186 H 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 808,170 H 836 Q 844,170 844,178 V 182 Q 844,190 852,190 H 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1092,166 H 1122 Q 1128,166 1128,172 V 172 Q 1128,178 1134,178 H 1224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1664,178 H 1796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1948,178 H 2080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 2236,178 H 2368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 2520,178 H 2652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 1376,178 H 1508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-webrtc-fundamentals-3-3-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,178 H 260 V 182 H 356"/>
        <rect class="dd-mask" x="1392" y="159" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1442" y="168" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UDP / NETWORK T…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Capture, 2. Pre-Process">
          <rect class="dd-mask" x="72" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="144" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="159" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Capture</text>
          <text class="dd-txt-muted" x="148" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">getUserMedia()</text>
          <rect class="dd-mask" x="356" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="144" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="380" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="432" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Pre-Process</text>
          <text class="dd-txt-muted" x="432" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AEC, NS, AGC</text>
          <text class="dd-wm-accent" x="500" y="206" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 3. Encode">
          <rect class="dd-mask" x="640" y="144" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="640" y="144" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="648" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="662" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Encode</text>
          <text class="dd-txt-muted" x="724" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VP8/VP9/H.264/AV1, Opus</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 4. Packetize">
          <rect class="dd-mask" x="940" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="144" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1016" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Packetize</text>
          <text class="dd-txt-muted" x="1016" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">RTP packets</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 5. Encrypt">
          <rect class="dd-mask" x="1224" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="1224" y="144" width="152" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="1232" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1248" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="1300" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Encrypt</text>
          <text class="dd-txt-muted" x="1300" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SRTP + Auth Tag</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 6. Decrypt, 7. Depacketize">
          <rect class="dd-mask" x="1508" y="144" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1508" y="144" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1516" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1530" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1586" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Decrypt</text>
          <text class="dd-txt-muted" x="1586" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SRTP verify &amp; decrypt</text>
          <rect class="dd-mask" x="1796" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1796" y="144" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1804" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1818" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1872" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7. Depacketize</text>
          <text class="dd-txt-muted" x="1872" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reorder &amp; reassemble</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 8. Decode">
          <rect class="dd-mask" x="2080" y="144" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2080" y="144" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2088" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2102" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2158" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">8. Decode</text>
          <text class="dd-txt-muted" x="2158" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Video / Audio Decoder</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 9. Post-Process">
          <rect class="dd-mask" x="2368" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2368" y="144" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2376" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2390" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2444" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">9. Post-Process</text>
          <text class="dd-txt-muted" x="2444" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Jitter Buffer &amp; PLC</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 10. Render">
          <rect class="dd-mask" x="2652" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2652" y="144" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2660" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2674" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2728" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">10. Render</text>
          <text class="dd-txt-muted" x="2728" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&lt;video&gt; / &lt;audio&gt;</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="2820" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="392" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

### Audio Pipeline Details

**Capture**: Raw PCM audio from the microphone, typically at 48 kHz, 16-bit.

**Pre-processing** (all done in the browser engine, not JavaScript):

- **AEC (Acoustic Echo Cancellation)**: Removes echo from speaker playback
  that the microphone picks up
- **AGC (Automatic Gain Control)**: Normalizes audio volume levels
- **NS (Noise Suppression)**: Removes background noise

**Encoding**: WebRTC mandates Opus support. Opus is adaptive (6-510 kbps),
handles both voice and music, and supports in-band FEC for packet loss
resilience.

**Jitter Buffer** (receiver side): Buffers incoming packets to smooth out
arrival time variations. Trades latency for quality. Adaptive jitter buffers
adjust their size based on network conditions.

### Video Pipeline Details

**Encoding**: WebRTC requires VP8 and H.264 support. Common codecs:

- **VP8**: Older, widely supported, royalty-free
- **VP9**: Better compression than VP8, royalty-free
- **H.264**: Hardware acceleration on most devices, patent-encumbered
- **AV1**: Newest, best compression, increasingly supported

**Simulcast**: Sender encodes multiple quality levels simultaneously.
The SFU or receiver selects the appropriate quality based on available
bandwidth.

**SVC (Scalable Video Coding)**: A single bitstream with multiple layers.
Base layer provides basic quality; enhancement layers add resolution,
frame rate, or fidelity. More efficient than simulcast but harder to
implement.

### Congestion Control

WebRTC uses bandwidth estimation to prevent network congestion:

- **GCC (Google Congestion Control)**: Delay-based and loss-based estimation.
  Uses REMB (Receiver Estimated Maximum Bitrate) or Transport-CC feedback.
- **Transport-CC**: Receiver reports per-packet arrival times. Sender
  computes bandwidth estimate. More accurate than REMB.
- **NACK (Negative Acknowledgment)**: Receiver requests retransmission of
  lost packets.
- **PLI (Picture Loss Indication)**: Receiver requests a new keyframe when
  too many packets are lost to decode.
- **FIR (Full Intra Request)**: Similar to PLI but more forceful.

---

## 10. RTCPeerConnection API

### Full Lifecycle

```javascript
// 1. Configuration
const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:turn.example.com:3478',
      username: 'user',
      credential: 'pass',
    },
  ],
  iceTransportPolicy: 'all', // 'all' or 'relay' (force TURN)
  bundlePolicy: 'max-bundle', // Bundle all media on one transport
  rtcpMuxPolicy: 'require', // Require RTCP multiplexing
};

// 2. Create peer connection
const pc = new RTCPeerConnection(configuration);

// 3. Add local media tracks
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true,
});

stream.getTracks().forEach((track) => {
  pc.addTrack(track, stream);
});

// 4. Handle remote tracks
pc.ontrack = (event) => {
  const remoteVideo = document.getElementById('remoteVideo');
  remoteVideo.srcObject = event.streams[0];
};

// 5. Handle ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    // Send candidate to remote peer via signaling
    signalingChannel.send(
      JSON.stringify({
        type: 'candidate',
        candidate: event.candidate,
      })
    );
  }
};

// 6. Handle ICE connection state changes
pc.oniceconnectionstatechange = () => {
  console.log('ICE state:', pc.iceConnectionState);
  // new -> checking -> connected -> completed
  // OR: new -> checking -> failed
  // OR: connected -> disconnected -> connected (recovery)
};

// 7. Handle connection state changes
pc.onconnectionstatechange = () => {
  console.log('Connection state:', pc.connectionState);
  if (pc.connectionState === 'failed') {
    // Attempt ICE restart
    pc.restartIce();
  }
};

// 8. Handle negotiation needed (triggered when tracks are added/removed)
pc.onnegotiationneeded = async () => {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  signalingChannel.send(
    JSON.stringify({
      type: 'offer',
      sdp: pc.localDescription,
    })
  );
};
```

### Creating and Handling Offers

```javascript
// OFFERER SIDE

async function createAndSendOffer() {
  // createOffer() generates an SDP offer based on:
  // - Added tracks (addTrack / addTransceiver)
  // - Data channels
  // - Current configuration
  const offer = await pc.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true,
    iceRestart: false, // Set true to restart ICE
  });

  // setLocalDescription triggers ICE candidate gathering
  await pc.setLocalDescription(offer);

  // Send offer via signaling
  signalingChannel.send(
    JSON.stringify({
      type: 'offer',
      sdp: offer,
    })
  );
}
```

### Creating and Handling Answers

```javascript
// ANSWERER SIDE

async function handleOffer(offerSdp) {
  // Set the remote description (the offer we received)
  await pc.setRemoteDescription(new RTCSessionDescription(offerSdp));

  // Add local tracks before creating answer
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true,
  });
  stream.getTracks().forEach((track) => pc.addTrack(track, stream));

  // createAnswer() generates a compatible SDP answer
  const answer = await pc.createAnswer();

  // setLocalDescription triggers ICE candidate gathering
  await pc.setLocalDescription(answer);

  // Send answer via signaling
  signalingChannel.send(
    JSON.stringify({
      type: 'answer',
      sdp: answer,
    })
  );
}
```

### Adding ICE Candidates

```javascript
async function handleRemoteCandidate(candidateData) {
  const candidate = new RTCIceCandidate(candidateData);
  await pc.addIceCandidate(candidate);
}
```

### RTCPeerConnection State Machine

```
signalingState transitions:
==========================

                        setLocal(offer)
            stable -----------------------> have-local-offer
              ^                                    |
              |                          setRemote(answer)
              |                                    |
              +------------------------------------+

                       setRemote(offer)
            stable -----------------------> have-remote-offer
              ^                                    |
              |                           setLocal(answer)
              |                                    |
              +------------------------------------+

            Any state -----> closed (via close())
```

### Data Channels

```javascript
// Create a data channel (offerer side)
const dataChannel = pc.createDataChannel('chat', {
  ordered: true, // Guarantee order (default: true)
  maxRetransmits: 3, // Max retransmission attempts
  // maxPacketLifeTime: 3000, // Alternative: max time in ms (mutually exclusive with maxRetransmits)
  protocol: '', // Sub-protocol name
  negotiated: false, // If true, both sides must create with same ID
});

dataChannel.onopen = () => {
  dataChannel.send('Hello from Peer A!');
};

dataChannel.onmessage = (event) => {
  console.log('Received:', event.data);
};

// Handle incoming data channels (answerer side)
pc.ondatachannel = (event) => {
  const channel = event.channel;
  channel.onmessage = (event) => {
    console.log('Received:', event.data);
  };
};
```

Data channels use SCTP (Stream Control Transmission Protocol) over DTLS,
providing reliable/unreliable and ordered/unordered delivery modes.

---

## 11. getUserMedia / MediaDevices API

### Basic Usage

```javascript
// Request audio and video
const stream = await navigator.mediaDevices.getUserMedia({
  audio: true,
  video: true,
});

// Display in a video element
const videoElement = document.getElementById('localVideo');
videoElement.srcObject = stream;
```

### Video Constraints

```javascript
const constraints = {
  video: {
    // Resolution
    width: { min: 640, ideal: 1280, max: 1920 },
    height: { min: 480, ideal: 720, max: 1080 },

    // Frame rate
    frameRate: { min: 15, ideal: 30, max: 60 },

    // Aspect ratio
    aspectRatio: { ideal: 16 / 9 },

    // Camera selection
    facingMode: 'user', // 'user' = front camera, 'environment' = rear
    // facingMode: { exact: 'environment' },  // Must be rear camera or fail

    // Specific device
    // deviceId: { exact: 'abc123' },

    // Resize mode
    resizeMode: 'crop-and-scale', // or 'none'
  },
};

const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

### Audio Constraints

```javascript
const constraints = {
  audio: {
    // Echo cancellation
    echoCancellation: { ideal: true },

    // Noise suppression
    noiseSuppression: { ideal: true },

    // Automatic gain control
    autoGainControl: { ideal: true },

    // Sample rate (browser may not honor this)
    sampleRate: 48000,

    // Channel count
    channelCount: { ideal: 1 }, // Mono for voice

    // Latency
    latency: { ideal: 0.01 }, // 10ms

    // Specific device
    // deviceId: { exact: 'xyz789' },
  },
};
```

### Device Enumeration

```javascript
async function listDevices() {
  // Must call getUserMedia first to get permission and labels
  await navigator.mediaDevices.getUserMedia({ audio: true, video: true });

  const devices = await navigator.mediaDevices.enumerateDevices();

  const audioInputs = devices.filter((d) => d.kind === 'audioinput');
  const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');
  const videoInputs = devices.filter((d) => d.kind === 'videoinput');

  // Each device has:
  // - deviceId: unique identifier
  // - kind: 'audioinput' | 'audiooutput' | 'videoinput'
  // - label: human-readable name (empty before permission granted)
  // - groupId: devices from same physical device share a group

  return { audioInputs, audioOutputs, videoInputs };
}
```

### Switching Devices

```javascript
async function switchCamera(deviceId) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { deviceId: { exact: deviceId } },
  });

  const [newTrack] = stream.getVideoTracks();

  // Replace track on existing peer connection
  const sender = pc
    .getSenders()
    .find((s) => s.track && s.track.kind === 'video');

  if (sender) {
    await sender.replaceTrack(newTrack);
  }
}
```

### Handling Permission Changes

```javascript
navigator.mediaDevices.ondevicechange = async () => {
  // A device was added or removed
  const devices = await navigator.mediaDevices.enumerateDevices();
  // Update device selection UI
};

// Check permission status
const cameraPermission = await navigator.permissions.query({ name: 'camera' });
cameraPermission.onchange = () => {
  console.log('Camera permission:', cameraPermission.state);
  // 'granted', 'denied', or 'prompt'
};
```

### Screen Sharing

```javascript
// getDisplayMedia for screen/window/tab capture
const screenStream = await navigator.mediaDevices.getDisplayMedia({
  video: {
    cursor: 'always', // Show cursor
    displaySurface: 'monitor', // 'monitor', 'window', 'browser'
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { max: 30 },
  },
  audio: true, // System audio (limited browser support)
});

// Replace camera track with screen share
const [screenTrack] = screenStream.getVideoTracks();
const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');

if (sender) {
  await sender.replaceTrack(screenTrack);
}

// Detect when user stops sharing
screenTrack.onended = () => {
  // Switch back to camera
};
```

---

## 12. Complete Code Example

A full working peer-to-peer video call with WebSocket signaling.

### Signaling Server (Node.js)

```javascript
// server.js
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');
const fs = require('fs');

const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    const html = fs.readFileSync(path.join(__dirname, 'index.html'));
    res.end(html);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const wss = new WebSocketServer({ server });

const rooms = new Map();

wss.on('connection', (ws) => {
  let currentRoom = null;
  let clientId = null;

  ws.on('message', (data) => {
    const message = JSON.parse(data);

    switch (message.type) {
      case 'join': {
        currentRoom = message.room;
        clientId = message.clientId;

        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Map());
        }

        const room = rooms.get(currentRoom);
        room.set(clientId, ws);

        // Notify existing peers about the new participant
        room.forEach((peerWs, peerId) => {
          if (peerId !== clientId) {
            peerWs.send(
              JSON.stringify({
                type: 'peer-joined',
                peerId: clientId,
              })
            );
          }
        });

        // Notify the joiner about existing peers
        const existingPeers = Array.from(room.keys()).filter(
          (id) => id !== clientId
        );
        ws.send(
          JSON.stringify({
            type: 'existing-peers',
            peers: existingPeers,
          })
        );
        break;
      }

      case 'offer':
      case 'answer':
      case 'candidate': {
        const room = rooms.get(currentRoom);
        if (room) {
          const targetWs = room.get(message.target);
          if (targetWs && targetWs.readyState === 1) {
            targetWs.send(
              JSON.stringify({
                ...message,
                sender: clientId,
              })
            );
          }
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom && clientId) {
      const room = rooms.get(currentRoom);
      if (room) {
        room.delete(clientId);
        room.forEach((peerWs) => {
          peerWs.send(
            JSON.stringify({
              type: 'peer-left',
              peerId: clientId,
            })
          );
        });
        if (room.size === 0) {
          rooms.delete(currentRoom);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
});
```

### Client (HTML + JavaScript)

```html
<!-- index.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>WebRTC Video Call</title>
    <style>
      body {
        font-family: sans-serif;
        max-width: 900px;
        margin: 0 auto;
        padding: 20px;
        background: #1a1a2e;
        color: #eee;
      }
      .video-container {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      video {
        width: 420px;
        height: 315px;
        background: #000;
        border-radius: 8px;
      }
      #localVideo {
        transform: scaleX(-1);
      }
      button {
        padding: 10px 20px;
        margin: 5px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
      }
      .join-btn {
        background: #4ecca3;
        color: #1a1a2e;
      }
      .hang-up-btn {
        background: #e74c3c;
        color: #fff;
      }
      .controls {
        margin: 15px 0;
      }
      input {
        padding: 10px;
        border: 1px solid #333;
        border-radius: 4px;
        background: #16213e;
        color: #eee;
        font-size: 14px;
      }
      #status {
        margin: 10px 0;
        font-style: italic;
        color: #4ecca3;
      }
    </style>
  </head>
  <body>
    <h1>WebRTC Video Call</h1>
    <div class="controls">
      <input id="roomInput" placeholder="Enter room name" value="test-room" />
      <button class="join-btn" id="joinBtn" onclick="joinRoom()">
        Join Room
      </button>
      <button class="hang-up-btn" id="hangUpBtn" onclick="hangUp()" disabled>
        Hang Up
      </button>
    </div>
    <div id="status">Not connected</div>
    <div class="video-container">
      <div>
        <h3>Local</h3>
        <video id="localVideo" autoplay muted playsinline></video>
      </div>
      <div>
        <h3>Remote</h3>
        <video id="remoteVideo" autoplay playsinline></video>
      </div>
    </div>

    <script>
      // -------------------------------------------------------
      // State
      // -------------------------------------------------------
      let ws = null;
      let localStream = null;
      let peerConnection = null;
      const clientId = crypto.randomUUID();

      // -------------------------------------------------------
      // ICE server configuration
      // -------------------------------------------------------
      const rtcConfig = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          // Add TURN servers here for production:
          // {
          //   urls: 'turn:turn.example.com:3478',
          //   username: 'user',
          //   credential: 'pass'
          // }
        ],
      };

      // -------------------------------------------------------
      // UI helpers
      // -------------------------------------------------------
      function setStatus(text) {
        document.getElementById('status').textContent = text;
      }

      // -------------------------------------------------------
      // Join a room
      // -------------------------------------------------------
      async function joinRoom() {
        const room = document.getElementById('roomInput').value.trim();
        if (!room) return;

        setStatus('Requesting camera and microphone...');

        // Capture local media
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        document.getElementById('localVideo').srcObject = localStream;

        // Connect to signaling server
        const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
        ws = new WebSocket(`${protocol}://${location.host}`);

        ws.onopen = () => {
          setStatus('Connected to signaling server. Waiting for peer...');
          ws.send(JSON.stringify({ type: 'join', room, clientId }));
          document.getElementById('joinBtn').disabled = true;
          document.getElementById('hangUpBtn').disabled = false;
        };

        ws.onmessage = (event) => {
          const message = JSON.parse(event.data);
          handleSignalingMessage(message);
        };

        ws.onclose = () => {
          setStatus('Disconnected from signaling server');
        };
      }

      // -------------------------------------------------------
      // Handle signaling messages
      // -------------------------------------------------------
      async function handleSignalingMessage(message) {
        switch (message.type) {
          case 'existing-peers': {
            // We are the newer peer; create offers to existing peers
            if (message.peers.length > 0) {
              const peerId = message.peers[0]; // 1:1 call
              await createPeerConnection(peerId);
              const offer = await peerConnection.createOffer();
              await peerConnection.setLocalDescription(offer);
              ws.send(
                JSON.stringify({
                  type: 'offer',
                  target: peerId,
                  sdp: peerConnection.localDescription,
                })
              );
              setStatus('Sending offer to peer...');
            }
            break;
          }

          case 'peer-joined': {
            // A new peer joined; wait for their offer
            setStatus('Peer joined. Waiting for offer...');
            break;
          }

          case 'offer': {
            await createPeerConnection(message.sender);
            await peerConnection.setRemoteDescription(
              new RTCSessionDescription(message.sdp)
            );
            const answer = await peerConnection.createAnswer();
            await peerConnection.setLocalDescription(answer);
            ws.send(
              JSON.stringify({
                type: 'answer',
                target: message.sender,
                sdp: peerConnection.localDescription,
              })
            );
            setStatus('Received offer. Sending answer...');
            break;
          }

          case 'answer': {
            await peerConnection.setRemoteDescription(
              new RTCSessionDescription(message.sdp)
            );
            setStatus('Answer received. Establishing connection...');
            break;
          }

          case 'candidate': {
            if (peerConnection) {
              await peerConnection.addIceCandidate(
                new RTCIceCandidate(message.candidate)
              );
            }
            break;
          }

          case 'peer-left': {
            setStatus('Peer disconnected');
            closePeerConnection();
            break;
          }
        }
      }

      // -------------------------------------------------------
      // Create RTCPeerConnection
      // -------------------------------------------------------
      async function createPeerConnection(peerId) {
        peerConnection = new RTCPeerConnection(rtcConfig);

        // Add local tracks
        localStream.getTracks().forEach((track) => {
          peerConnection.addTrack(track, localStream);
        });

        // Handle remote tracks
        peerConnection.ontrack = (event) => {
          document.getElementById('remoteVideo').srcObject = event.streams[0];
          setStatus('Connected! Video call in progress.');
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
          if (event.candidate) {
            ws.send(
              JSON.stringify({
                type: 'candidate',
                target: peerId,
                candidate: event.candidate,
              })
            );
          }
        };

        // Monitor connection state
        peerConnection.oniceconnectionstatechange = () => {
          const state = peerConnection.iceConnectionState;
          switch (state) {
            case 'checking':
              setStatus('Checking connectivity...');
              break;
            case 'connected':
              setStatus('Connected! Video call in progress.');
              break;
            case 'completed':
              setStatus('Connection established (optimal path found).');
              break;
            case 'disconnected':
              setStatus('Peer disconnected. Attempting to reconnect...');
              break;
            case 'failed':
              setStatus('Connection failed. Try refreshing.');
              break;
            case 'closed':
              setStatus('Connection closed.');
              break;
          }
        };

        // Handle negotiation needed (for renegotiation scenarios)
        peerConnection.onnegotiationneeded = async () => {
          // Only the offerer initiates renegotiation
          if (peerConnection.signalingState === 'stable') {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            ws.send(
              JSON.stringify({
                type: 'offer',
                target: peerId,
                sdp: peerConnection.localDescription,
              })
            );
          }
        };
      }

      // -------------------------------------------------------
      // Hang up
      // -------------------------------------------------------
      function hangUp() {
        closePeerConnection();
        if (localStream) {
          localStream.getTracks().forEach((track) => track.stop());
          localStream = null;
        }
        document.getElementById('localVideo').srcObject = null;
        document.getElementById('remoteVideo').srcObject = null;
        if (ws) {
          ws.close();
          ws = null;
        }
        document.getElementById('joinBtn').disabled = false;
        document.getElementById('hangUpBtn').disabled = true;
        setStatus('Call ended');
      }

      function closePeerConnection() {
        if (peerConnection) {
          peerConnection.close();
          peerConnection = null;
        }
        document.getElementById('remoteVideo').srcObject = null;
      }
    </script>
  </body>
</html>
```

### Running the Example

```bash
# 1. Install dependency
npm init -y
npm install ws

# 2. Start the signaling server
node server.js

# 3. Open two browser tabs to http://localhost:8080
# 4. Enter the same room name in both tabs
# 5. Click "Join Room" in both tabs
# 6. Allow camera/microphone permissions
# 7. Video call should establish automatically
```

### Full WebRTC Connection Establishment Sequence

```
Complete Connection Establishment Sequence
============================================

Tab A (Offerer)           Signaling Server           Tab B (Answerer)
     |                          |                          |
     |  1. getUserMedia()       |                          |
     |  (camera + mic)          |                          |
     |                          |                          |
     |  2. WebSocket connect -->|                          |
     |     join(room, idA)      |                          |
     |                          |                          |
     |                          |          3. getUserMedia()|
     |                          |          (camera + mic)   |
     |                          |                          |
     |                          |<-- WebSocket connect ----|
     |                          |    join(room, idB)       |
     |                          |                          |
     |  <-- existing-peers: []  |                          |
     |                          |-- peer-joined(idA) ----->|
     |                          |-- existing-peers:[idA] ->|
     |                          |                          |
     |                          |                   4. new RTCPeerConnection()
     |                          |                      addTrack() x2
     |                          |                      createOffer()
     |                          |                      setLocalDescription()
     |                          |                          |
     |                          |<--- offer(sdp, to:idA) --|
     |  <-- offer(sdp, from:idB)|                          |
     |                          |                          |
     |  5. new RTCPeerConnection()                         |
     |     addTrack() x2        |                          |
     |     setRemoteDescription()|                         |
     |     createAnswer()       |                          |
     |     setLocalDescription()|                          |
     |                          |                          |
     |  -- answer(sdp, to:idB)->|                          |
     |                          |-- answer(sdp,from:idA)-->|
     |                          |                   6. setRemoteDescription()
     |                          |                          |
     |  7. ICE gathering starts |          ICE gathering starts
     |     (host candidates)    |          (host candidates)
     |     (srflx via STUN)     |          (srflx via STUN)
     |     (relay via TURN)     |          (relay via TURN)
     |                          |                          |
     |  -- candidate(c1,to:idB)>|                          |
     |  -- candidate(c2,to:idB)>|-- candidate(c1,from:idA)>|
     |  -- candidate(c3,to:idB)>|-- candidate(c2,from:idA)>|
     |                          |-- candidate(c3,from:idA)>|
     |                          |                          |
     |                          |<-- candidate(c4,to:idA)--|
     |  <-- candidate(c4,frm:B)|<-- candidate(c5,to:idA)--|
     |  <-- candidate(c5,frm:B)|<-- candidate(c6,to:idA)--|
     |  <-- candidate(c6,frm:B)|                          |
     |                          |                          |
     |  8. ICE connectivity checks (STUN binding on each pair)
     |     A.host <----> B.host         (check)            |
     |     A.host <----> B.srflx        (check)            |
     |     A.srflx <---> B.host         (check)            |
     |     A.srflx <---> B.srflx        (check)            |
     |     A.relay <---> B.host         (check)            |
     |     ...                                             |
     |                          |                          |
     |  9. Best pair selected and nominated                |
     |     (e.g., A.host <-> B.host)                       |
     |                          |                          |
     | 10. DTLS handshake over the nominated pair          |
     |     ClientHello --------------------------------->  |
     |     <--------------------------- ServerHello       |
     |     <--------------------------- Certificate       |
     |     <--------------------------- ServerHelloDone   |
     |     ClientKeyExchange ----->                        |
     |     ChangeCipherSpec ------>                        |
     |     Finished --------------->                       |
     |     <--------------- ChangeCipherSpec               |
     |     <--------------- Finished                       |
     |                          |                          |
     | 11. SRTP keys derived from DTLS master secret       |
     |                          |                          |
     | 12. SRTP encrypted media flows bidirectionally      |
     |     [Audio SRTP] ===============================>   |
     |     [Video SRTP] ===============================>   |
     |     <============================== [Audio SRTP]    |
     |     <============================== [Video SRTP]    |
     |                          |                          |
     |  ontrack fires           |           ontrack fires  |
     |  remoteVideo.srcObject   |    remoteVideo.srcObject |
     |  = remote stream         |    = remote stream       |
     |                          |                          |
     |  CALL IS LIVE            |           CALL IS LIVE   |
```

---

## 13. Common Interview Questions

### Q1: What is the difference between STUN and TURN?

**STUN** (Session Traversal Utilities for NAT) helps a client discover its
public IP address and port mapping by sending a binding request to a STUN
server. The server simply reflects the source address back. STUN is
lightweight and does not relay traffic.

**TURN** (Traversal Using Relays around NAT) acts as a relay. When direct
connectivity between peers is impossible (e.g., symmetric NAT or restrictive
firewalls), media is routed through the TURN server. TURN is bandwidth-
intensive and more expensive to operate.

Key differences:

- STUN only discovers addresses; TURN relays traffic
- STUN is nearly free; TURN has significant bandwidth costs
- STUN fails with symmetric NAT; TURN always works
- About 80-85% of connections use STUN; 15-20% need TURN

---

### Q2: Why does WebRTC not define a signaling protocol?

WebRTC intentionally leaves signaling unspecified to enable:

- **Interoperability**: Integration with existing systems (SIP, XMPP, custom)
- **Flexibility**: Different use cases need different signaling (1:1, group, broadcast)
- **Separation of concerns**: Signaling is an application-level concern; WebRTC focuses on real-time media transport
- **Avoid redundancy**: Reliable messaging protocols already exist (WebSocket, HTTP)

Signaling must exchange SDP (session descriptions) and ICE candidates, but
the transport mechanism is left to the application developer.

---

### Q3: Explain the WebRTC offer/answer model.

The offer/answer model (based on RFC 3264, adapted for WebRTC by JSEP RFC 8829)
is a negotiation protocol:

1. The **offerer** calls `createOffer()` to generate an SDP describing their
   media capabilities (codecs, resolutions, ICE credentials, DTLS fingerprint).
2. The offerer calls `setLocalDescription(offer)` to apply it locally.
3. The SDP offer is sent to the answerer via the signaling channel.
4. The **answerer** calls `setRemoteDescription(offer)` to process the offer.
5. The answerer calls `createAnswer()` to generate a compatible SDP response.
6. The answerer calls `setLocalDescription(answer)` to apply it locally.
7. The SDP answer is sent back to the offerer.
8. The offerer calls `setRemoteDescription(answer)` to complete negotiation.

The answer is a subset of the offer: it selects compatible codecs, confirms
media directions, and provides the answerer's ICE credentials and DTLS
fingerprint.

---

### Q4: What is ICE and why is it necessary?

ICE (Interactive Connectivity Establishment, RFC 8445) is a framework for
finding the best network path between two peers, especially when one or both
are behind NATs or firewalls.

ICE is necessary because:

- Most devices are behind NAT (no directly reachable public IP)
- Different NAT types have different traversal requirements
- Firewalls may block incoming connections
- Multiple network interfaces may be available (WiFi, cellular, VPN)

ICE works by:

1. Gathering multiple candidates (host, server reflexive, relay)
2. Exchanging candidates via signaling
3. Performing connectivity checks on all candidate pairs
4. Selecting the best working pair (highest priority that succeeds)
5. Nominating that pair for media transport

---

### Q5: What is SDP and what role does it play in WebRTC?

SDP (Session Description Protocol) is a text-based format that describes
multimedia session parameters. In WebRTC, SDP carries:

- **Media descriptions**: Audio/video, codecs, payload types
- **Network information**: ICE candidates, connection addresses
- **Security**: DTLS fingerprints, SRTP parameters
- **Directionality**: sendrecv, sendonly, recvonly, inactive
- **Codec parameters**: Bitrate, sampling rate, FEC settings
- **Bundle grouping**: Which media share a transport
- **Stream identification**: MediaStream and track IDs

SDP is used in the offer/answer exchange to negotiate a compatible session
configuration between two peers.

---

### Q6: How does WebRTC ensure security?

WebRTC mandates encryption --- there is no way to send unencrypted media:

1. **DTLS** (Datagram Transport Layer Security) performs the key exchange
   between peers. Self-signed certificates are used; trust is established
   by verifying the certificate fingerprint included in the SDP.
2. **SRTP** (Secure Real-time Transport Protocol) encrypts media payloads
   using keys derived from the DTLS handshake (DTLS-SRTP).
3. **SRTCP** encrypts control protocol messages.
4. The **signaling channel** must be secured separately (typically via
   HTTPS/WSS) to prevent SDP tampering.
5. **Permissions**: Browsers require explicit user consent for camera/mic access.
6. **Same-origin policy**: Applies to screen sharing and other sensitive APIs.

---

### Q7: What is the difference between Plan B and Unified Plan?

**Plan B** (deprecated):

- Google's original approach
- Multiple tracks of the same media type share one `m=` section in SDP
- Distinguished by SSRC identifiers
- Not standardized, removed from modern browsers

**Unified Plan** (current standard, RFC 8829):

- Each track gets its own `m=` section
- Uses `a=mid` for identification and `a=msid` for stream association
- Supports mid-session track addition and removal
- Standardized and required by all modern browsers

All new WebRTC code should use Unified Plan.

---

### Q8: What happens when a peer changes networks (e.g., WiFi to cellular)?

When a network change occurs:

1. The existing ICE candidate pair becomes unreachable
2. `iceConnectionState` transitions to `disconnected`
3. ICE may attempt to find an alternative pair from existing candidates
4. If that fails, an **ICE restart** can be triggered:
   - Call `pc.restartIce()` or `createOffer({ iceRestart: true })`
   - New ICE credentials are generated
   - Fresh candidate gathering occurs on the new network
   - A new offer/answer exchange happens
5. The DTLS association is preserved across ICE restarts
6. Media resumes on the new path once a valid pair is found

---

### Q9: Explain the difference between SFU and MCU for multi-party calls.

**SFU (Selective Forwarding Unit)**:

- Receives media streams from each participant
- Forwards selected streams to other participants without transcoding
- Each receiver decides quality via simulcast/SVC layer selection
- Lower server CPU (no transcoding), higher client bandwidth
- Most popular architecture (used by Zoom, Google Meet, Discord)

**MCU (Multipoint Control Unit)**:

- Receives all streams, decodes them, composites into a single layout
- Each participant receives one combined stream
- Higher server CPU (decoding + encoding), lower client bandwidth
- Used when clients have limited bandwidth or processing power

**Mesh (pure P2P)**:

- Each participant connects directly to every other participant
- N-1 upload streams and N-1 download streams per participant
- No server cost but scales very poorly (practical limit: 3-4 peers)

---

### Q10: How do you debug WebRTC connection issues?

Key debugging tools and approaches:

1. **chrome://webrtc-internals**: The most important tool. Shows detailed
   stats for all RTCPeerConnections including ICE candidates, selected pairs,
   codec info, packet loss, jitter, and bandwidth graphs.

2. **RTCPeerConnection.getStats()**: Programmatic access to stats:

   ```javascript
   const stats = await pc.getStats();
   stats.forEach((report) => {
     if (report.type === 'candidate-pair' && report.nominated) {
       console.log('Selected pair:', report);
       console.log('RTT:', report.currentRoundTripTime);
     }
   });
   ```

3. **Checking ICE state transitions**: Monitor `iceConnectionState` and
   `iceGatheringState`. If ICE stays in `checking`, candidates are not
   reaching each other (signaling issue or firewall).

4. **SDP inspection**: Log and inspect the SDP offer/answer for missing
   codecs, wrong directions, or missing ICE candidates.

5. **Network conditions**: Use browser DevTools Network Throttling or
   `tc` (Linux traffic control) to simulate packet loss and latency.

6. **TURN server verification**: If connections fail, check if TURN is
   configured and working. Force relay-only mode with
   `iceTransportPolicy: 'relay'` to test.

---

### Q11: What is Trickle ICE?

Trickle ICE (RFC 8838) is an optimization that sends ICE candidates
incrementally as they are discovered, rather than waiting for all candidates
to be gathered before sending the SDP.

Without Trickle ICE (Vanilla ICE):

- Wait for all candidates (host, srflx, relay)
- Include all candidates in the SDP
- Send SDP with all candidates at once
- Connection establishment is slow (TURN allocation can take seconds)

With Trickle ICE:

- Send SDP immediately (may have zero candidates)
- Send each candidate separately as it is discovered via `onicecandidate`
- Remote peer adds candidates incrementally via `addIceCandidate()`
- Connectivity checks begin as soon as the first pair is available
- Much faster connection establishment

---

### Q12: What are RTCDataChannels and when would you use them?

RTCDataChannels provide peer-to-peer data transfer using SCTP over DTLS.
They support both reliable/ordered and unreliable/unordered modes.

Use cases:

- **Chat messages**: Reliable, ordered delivery
- **Game state**: Unreliable, unordered for low-latency updates
- **File transfer**: Reliable delivery with progress tracking
- **Remote control**: Low-latency command delivery
- **Collaborative editing**: Real-time document sync

Key features:

- Binary and text data support
- Configurable reliability (maxRetransmits, maxPacketLifeTime)
- Multiple concurrent channels on one connection
- No server bandwidth cost (peer-to-peer)
- Encrypted via DTLS

---

### Q13: How does WebRTC handle bandwidth adaptation?

WebRTC adapts to network conditions through several mechanisms:

1. **GCC (Google Congestion Control)**: Estimates available bandwidth using
   delay-based (inter-packet delay variation) and loss-based feedback.

2. **Simulcast**: Sender encodes 2-3 spatial layers (e.g., 180p, 360p, 720p).
   The SFU or receiver selects the appropriate layer based on bandwidth.

3. **SVC (Scalable Video Coding)**: Single bitstream with embeddable layers.
   Intermediate nodes can drop enhancement layers without transcoding.

4. **Dynamic resolution/framerate**: Encoder adjusts resolution and frame rate
   based on the bandwidth estimate.

5. **RTCP feedback**:

   - **REMB**: Receiver reports estimated maximum bitrate
   - **Transport-CC**: Per-packet arrival times for sender-side estimation
   - **NACK**: Request retransmission of lost packets
   - **PLI/FIR**: Request new keyframes when too much data is lost

6. **Codec bitrate adjustment**: Opus (audio) adjusts from 6 kbps to 510 kbps.
   VP8/VP9/H.264/AV1 adjust bitrate target in response to bandwidth changes.

---

### Q14: What is SRTP and why is it used instead of regular RTP?

RTP (Real-time Transport Protocol) sends media packets in the clear with no
encryption or authentication. SRTP (Secure RTP, RFC 3711) adds:

- **Confidentiality**: AES-128 Counter Mode encryption of the payload
  (header remains in the clear for routing)
- **Authentication**: HMAC-SHA1 tag covers header and encrypted payload,
  preventing tampering
- **Replay protection**: Sequence number tracking prevents replay attacks

WebRTC mandates SRTP --- plain RTP is not allowed. Keys are derived from the
DTLS handshake via the DTLS-SRTP key exporter, ensuring end-to-end encryption
without requiring a trusted certificate authority (self-signed certificates
with fingerprint verification).

---

### Q15: How would you implement a production WebRTC application?

A production WebRTC application requires:

1. **Signaling server**: WebSocket-based, handles room management, SDP
   exchange, and ICE candidate relay. Must support reconnection and
   authentication.

2. **TURN infrastructure**: Deploy coturn or use a managed service (Twilio,
   Xirsys). Configure both UDP and TCP/TLS transports. Budget for bandwidth.

3. **SFU for multi-party**: Use mediasoup, Janus, or a commercial SFU
   for calls with more than 2-3 participants. SFU handles simulcast selection,
   bandwidth estimation per receiver, and recording.

4. **Media quality monitoring**: Track `RTCPeerConnection.getStats()` metrics:
   packet loss, jitter, round-trip time, available bandwidth. Alert on
   degradation.

5. **Fallback strategies**: ICE restart on disconnection, TURN fallback when
   direct connectivity fails, codec fallback (VP8 as universal fallback).

6. **Testing**: Automated testing with Puppeteer/Playwright for media flow
   verification. Network condition simulation for reliability testing.

7. **Security**: Secure signaling (WSS/HTTPS), short-lived TURN credentials
   (TURN REST API, RFC 8489), rate limiting, room authentication.

8. **Client-side**: Handle permission prompts gracefully, device enumeration
   and switching, echo cancellation and noise suppression configuration,
   graceful degradation on constrained devices.

---

## Quick Reference Card

```
+----------------------------------------------------------------------+
|                     WEBRTC QUICK REFERENCE                            |
+----------------------------------------------------------------------+
|                                                                      |
|  PROTOCOLS                                                           |
|  ---------                                                           |
|  ICE   = Find the best path through NATs                             |
|  STUN  = Discover public IP:port (lightweight, reflection only)      |
|  TURN  = Relay traffic when direct path fails (expensive)            |
|  DTLS  = Key exchange and certificate verification (like TLS for UDP)|
|  SRTP  = Encrypt media packets (mandatory, no opt-out)               |
|  SCTP  = Data channel transport (reliable/unreliable)                |
|  SDP   = Session description format (codecs, candidates, crypto)     |
|                                                                      |
|  API METHODS (RTCPeerConnection)                                     |
|  --------------------------------                                    |
|  createOffer()           -> Generate SDP offer                       |
|  createAnswer()          -> Generate SDP answer                      |
|  setLocalDescription()   -> Apply local SDP + start ICE gathering    |
|  setRemoteDescription()  -> Apply remote SDP                         |
|  addIceCandidate()       -> Add remote ICE candidate                 |
|  addTrack()              -> Add media track to connection            |
|  addTransceiver()        -> Add transceiver (more control)           |
|  getSenders()            -> Get RTPSender objects                    |
|  getReceivers()          -> Get RTPReceiver objects                  |
|  getStats()              -> Get connection statistics                |
|  restartIce()            -> Trigger ICE restart                      |
|  close()                 -> Close the connection                     |
|                                                                      |
|  EVENTS (RTCPeerConnection)                                          |
|  ---------------------------                                         |
|  ontrack                 -> Remote track received                    |
|  onicecandidate          -> New local ICE candidate                  |
|  oniceconnectionstatechange -> ICE state changed                     |
|  onconnectionstatechange -> Overall state changed                    |
|  onnegotiationneeded     -> Renegotiation required                   |
|  ondatachannel           -> Remote data channel opened               |
|  onicegatheringstatechange -> Gathering state changed                |
|  onsignalingstatechange  -> Signaling state changed                  |
|                                                                      |
|  ICE CANDIDATE TYPES                                                 |
|  --------------------                                                |
|  host   = Local IP address          (highest priority)               |
|  srflx  = Public IP via STUN        (medium priority)                |
|  prflx  = Discovered during checks  (medium priority)                |
|  relay  = TURN server address        (lowest priority)               |
|                                                                      |
|  NAT TYPES (restrictiveness)                                         |
|  ---------------------------                                         |
|  Full Cone < Address-Restricted < Port-Restricted < Symmetric        |
|  (most open)                                      (most restrictive) |
|                                                                      |
|  OHHH-FFFFFFFF MOMENT NUMBERS                                        |
|  ----------------------------                                        |
|  ~80-85% connections succeed via STUN (no TURN needed)               |
|  ~15-20% connections require TURN relay                              |
|  ICE gathering: 100ms-3s typical                                     |
|  DTLS handshake: 100-500ms typical                                   |
|  Total connection time: 500ms-5s typical                             |
|  Opus audio: 6-510 kbps adaptive                                     |
|  VP8 720p video: 1-2.5 Mbps typical                                  |
|  H.264 720p video: 0.8-2 Mbps typical                                |
|  TURN bandwidth cost: $0.05-0.40/GB                                  |
|                                                                      |
+----------------------------------------------------------------------+
```
