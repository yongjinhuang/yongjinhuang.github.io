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
    .querySelectorAll(
      '[data-docs-ui], button, nav[aria-label="Document navigation"]'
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
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      color: #1a1a1a;
      background: white;
      line-height: 1.65;
    }
    h1 { font-size: 24px; color: #111; margin-bottom: 16px; }
    h2 { font-size: 20px; color: #111; margin-top: 32px; margin-bottom: 12px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; }
    h3 { font-size: 17px; color: #111; margin-top: 20px; margin-bottom: 8px; }
    h4 { font-size: 15px; color: #111; margin-top: 16px; margin-bottom: 6px; }
    p { margin-bottom: 12px; font-size: 14px; }
    code { background: #f3f4f6; padding: 1px 4px; border-radius: 3px; font-size: 13px; font-family: 'SFMono-Regular', Consolas, monospace; word-break: break-word; }
    pre { background: #f8f9fa; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; overflow-x: auto; margin: 16px 0; font-size: 12px; line-height: 1.6; }
    pre code { background: none; padding: 0; word-break: normal; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
    th { background: #f3f4f6; padding: 8px 12px; text-align: left; border: 1px solid #e5e7eb; font-weight: 600; }
    td { padding: 8px 12px; border: 1px solid #e5e7eb; }
    ul, ol { padding-left: 24px; margin-bottom: 12px; font-size: 14px; }
    li { margin-bottom: 4px; }
    blockquote { border-left: 4px solid #d1d5db; padding: 8px 16px; margin: 16px 0; background: #f9fafb; }
    hr { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
    strong { color: #111; }
    a { color: #2563eb; text-decoration: none; }
    img, svg { max-width: 100%; height: auto; }
    [data-docs-ui], button { display: none !important; }
    .katex { font-size: 1em !important; }
    .katex-display > .katex { font-size: 1.05em !important; }
    .katex-display { overflow-x: auto; overflow-y: hidden; margin: 12px 0 !important; }
    @media print {
      body { padding: 0; }
      pre { white-space: pre-wrap; word-break: break-word; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
      h2, h3 { page-break-after: avoid; }
    }
  </style>
</head>
<body>${cleanBodyHtml}</body>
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

  const cleanup = () => {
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
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      frameWin.focus();
      frameWin.addEventListener('afterprint', cleanup, { once: true });
      frameWin.print();
      setTimeout(cleanup, 60_000);
    } catch {
      cleanup();
    }
  };

  iframe.addEventListener('load', triggerPrint, { once: true });
  setTimeout(triggerPrint, 500);
}
