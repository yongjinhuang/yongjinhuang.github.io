export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeArticleHtmlForPrint(rawHtml: string): string {
  if (typeof DOMParser === 'undefined') return rawHtml;
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  doc
    .querySelectorAll('button[data-doc-link-vault], button[data-doc-link-slug]')
    .forEach((btn) => {
      const isBlockCard =
        btn.classList.contains('block') ||
        btn.classList.contains('flex') ||
        btn.classList.contains('grid') ||
        Boolean(btn.querySelector('div, p, h1, h2, h3, h4, h5, h6'));
      const replacement = doc.createElement(isBlockCard ? 'div' : 'span');
      if (btn.className) {
        replacement.className = btn.className;
      }
      replacement.innerHTML = btn.innerHTML;
      btn.replaceWith(replacement);
    });

  doc
    .querySelectorAll(
      '[data-docs-ui], button:not([data-doc-link-slug]), nav[aria-label="Document navigation"]'
    )
    .forEach((el) => el.remove());

  return doc.body.innerHTML;
}

function buildPrintDocumentHtml(
  title: string,
  stylesheetLinks: string,
  cleanBodyHtml: string
): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  ${stylesheetLinks}
  <style>
    @page { margin: 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Noto Sans SC', 'Segoe UI', sans-serif;
      max-width: 820px;
      margin: 0 auto;
      padding: 40px 20px;
      color: #171717;
      background: white;
      line-height: 1.7;
    }
    h1 { font-size: 26px; color: #0f172a; margin-bottom: 18px; letter-spacing: -0.02em; }
    h2 { font-size: 20px; color: #0f172a; margin-top: 32px; margin-bottom: 12px; border-bottom: 1.5px solid #e5e7eb; padding-bottom: 8px; }
    h3 { font-size: 17px; color: #0f172a; margin-top: 22px; margin-bottom: 8px; }
    h4, h5, h6 { font-size: 15px; color: #0f172a; margin-top: 16px; margin-bottom: 6px; }
    p { margin-bottom: 13px; font-size: 14.5px; }
    code { background: #f3f4f6; padding: 1px 5px; border-radius: 4px; font-size: 12.5px; font-family: 'JetBrains Mono', 'SFMono-Regular', Consolas, monospace; word-break: break-word; }
    pre { background: #f8fafc !important; color: #24292e !important; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; overflow-x: auto; margin: 16px 0; font-size: 12px; line-height: 1.65; }
    pre code { background: none; padding: 0; word-break: normal; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12.5px; font-variant-numeric: tabular-nums; }
    th { background: #f3f4f6; padding: 8px 10px; text-align: left; border: 1px solid #d1d5db; font-weight: 700; }
    td { padding: 7px 10px; border: 1px solid #e5e7eb; vertical-align: top; }
    ul, ol { padding-left: 24px; margin-bottom: 12px; font-size: 14.5px; }
    li { margin-bottom: 4px; }
    blockquote { border-left: 4px solid #cbd5e1; padding: 10px 16px; margin: 16px 0; background: #f8fafc; border-radius: 0 6px 6px 0; }
    hr { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
    strong { color: #0f172a; }
    a { color: #1d4ed8; text-decoration: underline; text-underline-offset: 2px; }
    img, svg { max-width: 100%; height: auto; }
    [data-docs-ui], button:not([data-doc-link-slug]) { display: none !important; }
    .katex { font-size: 1.04em !important; }
    .katex-display > .katex { font-size: 1.1em !important; }
    .katex-display { overflow-x: auto; overflow-y: hidden; margin: 14px 0 !important; }
    @media print {
      body { padding: 0; max-width: none; }
      .overflow-x-auto { overflow: visible !important; }
      pre { white-space: pre-wrap; word-break: break-word; }
      table { page-break-inside: auto; font-size: 11.5px; }
      tr { page-break-inside: avoid; }
      h2, h3 { page-break-after: avoid; }
    }
  </style>
</head>
<body data-code-theme="github">${cleanBodyHtml}</body>
</html>`;
}

export function printArticleHtml(title: string, bodyHtml: string): void {
  const stylesheetLinks = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
  )
    .map((link) => `<link rel="stylesheet" href="${escapeHtml(link.href)}" />`)
    .join('\n  ');

  const cleanHtml = sanitizeArticleHtmlForPrint(bodyHtml);
  const fullHtml = buildPrintDocumentHtml(title, stylesheetLinks, cleanHtml);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  let cleaned = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    setTimeout(() => {
      iframe.remove();
    }, 1000);
  };

  const frameDoc = iframe.contentDocument;
  const frameWin = iframe.contentWindow;

  if (!frameDoc || !frameWin) {
    iframe.remove();
    const fallbackWin = window.open('', '_blank');
    if (!fallbackWin) return;
    fallbackWin.document.write(fullHtml);
    fallbackWin.document.close();
    setTimeout(() => fallbackWin.print(), 450);
    return;
  }

  frameDoc.open();
  frameDoc.write(fullHtml);
  frameDoc.close();

  let printed = false;
  let loadTimer: ReturnType<typeof setTimeout> | null = null;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    if (loadTimer !== null) {
      clearTimeout(loadTimer);
      loadTimer = null;
    }
    const runPrint = () => {
      try {
        frameWin.focus();
        frameWin.addEventListener('afterprint', cleanup, { once: true });
        frameWin.print();
        fallbackTimer = setTimeout(cleanup, 60_000);
      } catch {
        cleanup();
      }
    };
    if (frameDoc.fonts?.ready) {
      Promise.race([
        frameDoc.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]).then(runPrint);
    } else {
      runPrint();
    }
  };

  iframe.addEventListener('load', triggerPrint, { once: true });
  loadTimer = setTimeout(triggerPrint, 500);
}
