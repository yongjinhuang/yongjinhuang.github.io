const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'out');

if (!fs.existsSync(outDir)) {
  console.warn('postbuild: out directory does not exist, skipping');
  process.exit(0);
}

// 1. Create .nojekyll
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

// 2. Inject XSL stylesheet into sitemap.xml (idempotent)
const sitemapPath = path.join(outDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  if (!sitemap.includes('sitemap.xsl')) {
    fs.writeFileSync(
      sitemapPath,
      sitemap.replace(
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<?xml version="1.0" encoding="UTF-8"?><?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>'
      )
    );
  }
}

// 3. Recursively fix html lang attribute for non-English locales
const HTML_LANG_EN_RE = /<html\b([^>]*?)\blang="en"/i;

function patchHtmlLangFile(filePath, lang) {
  const html = fs.readFileSync(filePath, 'utf8');
  if (!HTML_LANG_EN_RE.test(html)) {
    console.warn(
      `postbuild: expected lang="en" attribute not found in ${filePath}`
    );
    return;
  }
  const updated = html.replace(HTML_LANG_EN_RE, `<html$1lang="${lang}"`);
  if (/<html[^>]*>\s+class=/i.test(updated)) {
    throw new Error(
      `postbuild: malformed <html> tag produced while patching ${filePath}`
    );
  }
  if (updated !== html) {
    fs.writeFileSync(filePath, updated);
  }
}

function patchHtmlLangInDir(dirPath, lang) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return;
  }
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      patchHtmlLangInDir(fullPath, lang);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      patchHtmlLangFile(fullPath, lang);
    }
  }
}

const localeMap = { zh: 'zh' };
for (const [locale, lang] of Object.entries(localeMap)) {
  const htmlPath = path.join(outDir, `${locale}.html`);
  if (fs.existsSync(htmlPath)) {
    patchHtmlLangFile(htmlPath, lang);
  }
  patchHtmlLangInDir(path.join(outDir, locale), lang);
}

// 4. Recursively remove any .DS_Store files inside out/
function removeDsStoreInDir(dirPath) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return 0;
  }
  let removed = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      removed += removeDsStoreInDir(fullPath);
    } else if (entry.isFile() && entry.name === '.DS_Store') {
      fs.unlinkSync(fullPath);
      removed += 1;
    }
  }
  return removed;
}

const removedDsStore = removeDsStoreInDir(outDir);

console.log(
  `postbuild: .nojekyll, sitemap XSL, lang attributes done (removed ${removedDsStore} .DS_Store files)`
);
