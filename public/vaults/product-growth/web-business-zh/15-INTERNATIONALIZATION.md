# 国际化

## 这是什么？

国际化（i18n）是让你的应用为全球用户服务——不同的语言、货币、日期格式、数字格式、文字方向和文化习惯。本地化（l10n）是针对特定地区的适配工作（翻译文字、按德国格式显示日期等）。作为开发者，i18n 是搭建让本地化成为可能的基础设施。你搭框架，翻译人员填内容。

## 为什么要懂？

出海是业务增长策略，开发者决定了这条路能不能走通。如果你的应用把英文字符串、美国日期格式和美元价格硬编码在代码里，加一种新语言意味着重写大量代码。如果你从一开始就按 i18n 模式搭建，加新语言基本上就是翻译工作。即使你的应用今天只有中文/英文，按 i18n 模式搭建也能为以后省下巨大的痛苦。

## 业务流程

### 文本翻译

i18n 的核心——所有面向用户的文本来自翻译文件，不是硬编码字符串。

```
// 错误：硬编码
<h1>欢迎回来！</h1>

// 正确：翻译键
<h1>{t('welcome_back')}</h1>
```

翻译文件：

```json
// zh.json
{ "welcome_back": "欢迎回来！" }

// en.json
{ "welcome_back": "Welcome back!" }

// de.json
{ "welcome_back": "Willkommen zurück!" }
```

### 语言检测与选择

应用怎么决定显示哪种语言：

1. **URL 路径**：`/zh/about`、`/en/about` — 语言在 URL 路径中
2. **子域名**：`zh.yourapp.com`、`en.yourapp.com`
3. **浏览器偏好**：读取 `Accept-Language` 头
4. **用户设置**：用户在个人设置中选择语言
5. **Cookie/Storage**：记住用户上次的选择

优先级通常是：用户设置 > URL > Cookie > 浏览器 > 默认。

### 日期、时间和数字格式化

不同地区差异很大：

| 格式 | 美国 (en-US) | 德国 (de-DE) | 中国 (zh-CN) | 日本 (ja-JP) |
| ---- | ------------ | ------------ | ------------ | ------------ |
| 日期 | 03/01/2026   | 01.03.2026   | 2026/03/01   | 2026年3月1日 |
| 数字 | 1,234.56     | 1.234,56     | 1,234.56     | 1,234.56     |
| 货币 | $1,234.56    | 1.234,56 €   | ¥1,234.56    | ¥1,234       |

用 JavaScript 内置的 `Intl` API 来正确格式化。

### 货币处理

货币不只是"加个 ¥ 号"：

1. 用最小单位（分）以整数存储金额——永远不用浮点数
2. 金额旁边存货币代码（CNY、USD、EUR）
3. 按地区的格式规则显示
4. 汇率是外部数据——从服务获取
5. 货币转换应该在服务端进行，明确标明汇率

### 复数形式

不同语言有不同的复数规则：

- **英语**：1 item, 2 items（2 种形式）
- **中文**：1 个项目（1 种形式——没有复数区分）
- **阿拉伯语**：0、1、2、少数、多数、其他（6 种形式！）

你的 i18n 库必须处理这个。ICU MessageFormat 是标准。

### 从右到左（RTL）语言

阿拉伯语、希伯来语、波斯语是从右到左书写的。这影响：

- 文本对齐翻转
- 布局镜像（侧栏在右边，返回按钮在右边）
- 图标可能需要翻转（方向性箭头）
- CSS 使用 `direction: rtl` 和逻辑属性（`margin-inline-start` 代替 `margin-left`）

## 常见术语

| 术语                  | 解释                                                               |
| --------------------- | ------------------------------------------------------------------ |
| **i18n**              | 国际化——搭建支持多地区的系统                                       |
| **l10n**              | 本地化——针对特定地区适配产品                                       |
| **Locale**            | 语言 + 地区的组合（en-US、zh-CN、pt-BR）。决定格式化规则           |
| **翻译键**            | 映射到翻译文本的标识符（如 `welcome_back`）                        |
| **翻译文件**          | 包含某个语言所有翻译的文件（JSON、YAML）                           |
| **ICU MessageFormat** | 处理复杂翻译模式（复数、性别、选择）的标准                         |
| **RTL**               | 从右到左——像阿拉伯语和希伯来语这样从右往左阅读的语言               |
| **Locale 回退**       | 如果 `zh-TW` 翻译缺失，回退到 `zh`，再回退到 `en`                  |
| **字符串提取**        | 自动在代码中找到可翻译字符串并生成翻译文件                         |
| **TMS**               | 翻译管理系统——翻译人员工作的平台（Crowdin、Phrase、Lokalise）      |
| **机器翻译**          | 用 AI 生成初始翻译（Google 翻译、DeepL）。通常需要人工审校         |
| **伪本地化**          | 用带重音的字符替换英文文本（Ŵéĺçöḿé）来测试 i18n 而不需要真的翻译 |
| **CLDR**              | Unicode 通用区域数据仓库——行业标准的区域规则、复数与格式数据库     |
| **BiDi 双向隔离**     | 用 `<bdi>` 或 Unicode 隔离符包裹内嵌的 LTR/RTL 子串，防止排版错乱  |
| **CSS 逻辑属性**      | 与书写方向无关的 CSS 属性（如 `margin-inline-start`），在 RTL 自动镜像 |
| **Unicode 规范化**    | 将视觉相同但字节不同的字符序列（NFC vs NFD）统一为标准字节表示     |
| **Collation（排序规则）** | 特定语言区域的字符比较与排序规则（`Intl.Collator`）            |

## 常见模式

### 模式一：JSON 翻译文件

每个语言一个 JSON 文件，和应用打包在一起。构建时或按需加载。

**适用场景：** 大多数 Web 应用。Next.js、React（react-i18next、next-intl）都用这个。

**取舍：** 实现简单。但更新翻译需要代码部署。

### 模式二：远程翻译（CMS 驱动）

翻译存在 CMS 或 TMS 中，运行时获取。翻译人员不用部署就能更新文字。

**适用场景：** 大型应用、频繁改文案、营销内容多的场景。

**取舍：** 运行时依赖翻译服务。需要缓存策略。

### 模式三：基于 Locale 的路由

每个语言有自己的 URL 路径。Locale 是路由的一部分，不只是 Cookie。

```
/en/pricing
/zh/pricing
```

**适用场景：** 对 SEO 重要的网站（搜索引擎分别索引不同语言版本）。

**取舍：** 路由更复杂。但对 SEO 和分享性最好。

## 踩坑提醒

- **文本膨胀**：德文比英文长约 30%。中文比英文短约 30%。你的 UI 必须兼容两种。英文的 "Submit" 在德文是 "Formular absenden"。文本元素不要设固定宽度。
- **不要拼接字符串**：`"你好" + name + "，你有" + count + "条消息"` — 这在语序不同的语言中会断裂。用模板变量：`"你好 {name}，你有 {count} 条消息"`。
- **图片中的文字**：如果你的图片包含文字（横幅、图表），每个语言需要单独的版本。更好的做法：用 CSS 文字覆盖在图片上。
- **排序和比较**：不同语言的字母顺序不同。用 `Intl.Collator` 做语言感知的排序。
- **输入验证**：邮箱可以包含国际字符（IDN）。姓名可以有重音、变音符号。不要用纯 ASCII 正则验证。
- **时区不是语言**：一个在纽约的中文用户需要中文文本但美国东部时间。不要假设语言 = 时区。
- **法律内容**：隐私政策、服务条款在某些地区法律要求必须用当地语言提供。
- **翻译中的数字**：`"你有 5 条消息"` — 数字 5 应该按地区格式化（英文是 5，阿拉伯语是 ٥）。

## 行业实战经验与非显而易见的最佳实践

### 1. ICU MessageFormat 复数规则与性别选择（Gender Select）

习惯了中文（无复数词尾变化）或英文（仅区分单数 `1` 和复数 `other`）的开发者，经常写出下面这种代码：

```javascript
// 错误示范：假设全世界只有单数（1）和复数（其他）两种形态
const label = count === 1 ? `${count} file` : `${count} files`;
```

这种写法在斯拉夫语系、波罗的语系和闪米特语系（遵循 Unicode CLDR 规范）中会彻底崩溃：

- **俄语 / 波兰语 / 乌克兰语（4 种复数类别：`one`、`few`、`many`、`other`）**：以俄语为例，以 1 结尾（但非 11）的数字用 `one`（`1 файл`、`21 файл`）；以 2–4 结尾（但非 12–14）的数字用 `few`（`2 файла`、`24 файла`）；0、5–20 以及以 5–9 或 0 结尾的数字用 `many`（`5 файлов`、`11 файлов`）；小数用 `other`（`1.5 файла`）。
- **阿拉伯语（6 种复数类别：`zero`、`one`、`two`、`few`、`many`、`other`）**：拥有专门的双数形态（`two`，恰好 2 个物品）、3–10 的少量形态（`few`）、11–99 的多数形态（`many`）以及 100 以上的 `other`。

此外，法语、西班牙语、俄语、希伯来语、阿拉伯语等语言会根据主语的**语法性别**改变动词和形容词词尾，且同一个句子往往同时包含**性别变化 + 复数变化**。如果把句子拆成碎片拼接（如 `t('user_invited') + count + t('guests')`），译者根本无法完成符合语法的翻译。

**最佳实践**：始终将**完整句子**交给 **ICU MessageFormat**，让译者在同一个翻译键内自主控制所有性别与复数分支：

```icu
{gender, select,
  female {
    {count, plural,
      =0 {{host} не пригласила гостей.}
      one {{host} пригласила # гостя.}
      few {{host} пригласила # гостей.}
      many {{host} пригласила # гостей.}
      other {{host} пригласила # гостя.}
    }
  }
  male {
    {count, plural,
      =0 {{host} не пригласил гостей.}
      one {{host} пригласил # гостя.}
      few {{host} пригласил # гостей.}
      many {{host} пригласил # гостей.}
      other {{host} пригласил # гостя.}
    }
  }
  other {
    {count, plural,
      =0 {{host} не пригласил(а) гостей.}
      other {{host} пригласил(а) # гостей.}
    }
  }
}
```

### 2. 双向文本（BiDi）隔离与 CSS 逻辑属性

在适配阿拉伯语（`ar`）、希伯来语（`he`）、波斯语（`fa`）等从右到左（RTL）语言时，生产环境最容易踩中两个深坑：物理方向样式硬编码，以及 Unicode 双向算法（UBA）导致的文本乱序。

#### CSS 逻辑属性 vs. 物理方向属性

如果 CSS 里写死了 `margin-left: 16px`、`text-align: left` 或 `right: 0`，切换到 `<html dir="rtl">` 后，间距和角标都会停留在错误的一侧，迫使你维护大量脆弱的 `[dir="rtl"]` 覆盖样式。现代 CSS 原生提供了**逻辑属性**，通过 `inline-start`（LTR 下为左，RTL 下为右）和 `inline-end`（LTR 下为右，RTL 下为左）自动完成镜像：

```css
/* 错误：物理属性在 RTL 模式下无法自动镜像 */
.sidebar-item {
  margin-left: 12px;
  padding-right: 8px;
  border-left: 3px solid var(--accent);
  text-align: left;
}

/* 正确：逻辑属性在 dir="rtl" 下自动左右翻转 */
.sidebar-item {
  margin-inline-start: 12px;
  padding-inline-end: 8px;
  border-inline-start: 3px solid var(--accent);
  text-align: start;
}
```

#### 内嵌 LTR 数据的 BiDi 乱序问题

即使正确设置了 `<html dir="rtl">`，当你在阿拉伯语/希伯来语句子中间插入从左到右（LTR）的字符串——例如电话号码（`+1 (415) 555-0199`）、邮箱地址、文件路径（`/var/log/nginx.log`）或带标点的英文用户名——浏览器的 BiDi 双向算法会把中性符号（`+`、`-`、`/`、`@`、括号）误判为归属于周围的 RTL 文本流。结果 `+1 (415) 555-0199` 在页面上会被倒序渲染成 `555-0199 (415) 1+`！

```html preview title="内嵌 LTR 数据的 BiDi 乱序问题"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>内嵌 LTR 数据的 BiDi 乱序问题</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>内嵌 LTR 数据的 BiDi 乱序问题</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-internationalization-0-0-title 15-internationalization-0-0-desc">
        <title id="15-internationalization-0-0-title">内嵌 LTR 数据的 BiDi 乱序问题</title>
        <desc id="15-internationalization-0-0-desc">内嵌 LTR 数据的 BiDi 乱序问题：Architecture图，展示 RTL 阿拉伯语句子 + 内嵌 LTR 电话/邮箱 'اتصل بـ +1 (415) 555-0199 الآن', 是否用 BiDi 隔离标签包裹？ ( 或 dir='ltr'), BiDi 算法将 '+' 和 '()' 归入 RTL 文本流 渲染错乱：'555-0199 (415) 1+', 独立隔离方向上下文 渲染正确：'+1 (415) 555-019</desc>
        <defs>
          <pattern id="15-internationalization-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-internationalization-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-internationalization-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,124 V 144 H 484 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-internationalization-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,260 V 272 Q 449,280 441,280 H 384 Q 376,280 376,288 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-internationalization-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,260 V 288 Q 511,296 519,296 H 602 Q 610,296 610,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-internationalization-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,124 V 144 H 484 V 188"/>
        <rect class="dd-mask" x="400" y="287" width="24" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="412" y="298" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">否</text>
        <rect class="dd-mask" x="536" y="275" width="48" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="286" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">是 ()</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: RTL 阿拉伯语句子 + 内嵌 LTR 电话 /邮箱">
          <rect class="dd-mask" x="364" y="48" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="75" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">RTL 阿拉伯语句子 + 内嵌 LTR 电话</text>
          <text class="dd-txt-ink" x="480" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">/邮箱</text>
          <text class="dd-txt-muted" x="480" y="108" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;اتصل بـ +1 (415) 555-0199 الآن&#x27;</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 是否用 BiDi 隔离标签包裹？">
          <rect class="dd-mask" x="380" y="188" width="200" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="188" width="200" height="72" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="388" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">是否用 BiDi 隔离标签包裹？</text>
          <text class="dd-txt-muted" x="480" y="244" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">( 或 dir=&#x27;ltr&#x27;)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: BiDi 算法将 &#x27;+&#x27; 和 &#x27;()&#x27; 归入 RTL 文本流, 独立隔离方向上下文">
          <rect class="dd-mask" x="264" y="340" width="224" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="340" width="224" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="376" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">BiDi 算法将 &#x27;+&#x27; 和 &#x27;()&#x27; 归入</text>
          <text class="dd-txt-ink" x="376" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">RTL 文本流</text>
          <text class="dd-txt-muted" x="376" y="399" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">渲染错乱：&#x27;555-0199 (415) 1+&#x27;</text>
          <rect class="dd-mask" x="528" y="340" width="164" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="340" width="164" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="610" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">独立隔离方向上下文</text>
          <text class="dd-txt-muted" x="610" y="384" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">渲染正确：&#x27;+1 (415)</text>
          <text class="dd-txt-muted" x="610" y="399" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">555-0199&#x27;</text>
        </g>
        <line class="dd-rule" x1="40" y1="448" x2="920" y2="448" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="464" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="476" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="484" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="476" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="484" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

**最佳实践**：
- 将所有动态用户输入变量（用户名、商品名）包裹在 `<bdi>`（Bidirectional Isolate，双向隔离）标签中，防止其字符方向污染周围的标点符号。
- 将天然从左到右的技术标识（电话号码、URL、代码片段、序列号、脱敏银行卡号）包裹在 `<span dir="ltr" class="unicode-bidi-isolate">` 中。
- 在不支持 HTML 标签的纯文本场景（邮件标题、App 推送通知、CSV 导出）中，使用 Unicode 方向隔离控制符包裹动态子串：`U+2068`（First Strong Isolate，`⁨`）与 `U+2069`（Pop Directional Isolate，`⁩`）。

### 3. 语言感知排序（Collation）、土耳其语带点/无点 I 陷阱与 Unicode 规范化

许多开发者默认 `.toLowerCase()`、`.toUpperCase()`、`===` 和 `.sort()` 在所有语言下行为一致，这往往会引发极其隐蔽的生产事故。

#### 土耳其语大小写转换陷阱（`tr-TR` 与 `az-AZ`）

在英语中，小写 `i` 对应大写 `I`。但在土耳其语和阿塞拜疆语中，这是**两个完全不同的字母**：
- 无点小写 `ı`（`U+0131`）↔ 无点大写 `I`（`U+0049`）
- 带点小写 `i`（`U+0069`）↔ 带点大写 `İ`（`U+0130`）

如果后端或前端代码在土耳其语区域设置下，使用区域敏感的大小写转换去处理枚举值、HTTP 头或 SQL 关键字：

```javascript
// 在土耳其语区域 (tr-TR) 下：
'id'.toLocaleUpperCase('tr-TR'); // 返回 "İD" (U+0130 + D)，而不是 "ID"！
'IMAGE'.toLocaleLowerCase('tr-TR'); // 返回 "ımage" (U+0131 + mage)，而不是 "image"！
```

诸如 `header.toUpperCase() === 'AUTHORIZATION'` 或 `role.toLowerCase() === 'admin'` 的校验会静默返回 `false`，直接导致土耳其用户无法登录或鉴权失败。
- **黄金法则**：处理内部标识符、协议头和数据库枚举时，必须使用与区域无关的大小写转换（JS 中的 `.toLowerCase()` / `.toUpperCase()`，Java 中的 `String.toLowerCase(Locale.ROOT)`，Go 中的 `strings.ToLower`）；仅在对面向用户的展示文本做转换时才调用 `.toLocaleLowerCase(locale)`。

#### Unicode 规范化（`NFC` vs. `NFD`）

带重音符号的字符（如 `é`、`ö`）或日文浊音假名（如 `が`）在 Unicode 中有两种截然不同的字节编码方式：
- **NFC（标准合成形式）**：单个码点 `é`（`U+00E9`，长度为 1）。Windows、Linux、Android 和普通网页输入法默认使用 NFC。
- **NFD（标准分解形式）**：基础字母 `e`（`U+0065`）加上组合重音符 `◌́`（`U+0301`，长度为 2！）。**macOS（HFS+/APFS 文件系统）会将所有文件名强制转换为 NFD。**

```javascript
const nfc = 'café'; // 'café' (length: 4)
const nfd = 'café'; // 'café' (length: 5)

console.log(nfc === nfd); // false！导致对象存储 Key、数据库唯一索引、搜索匹配全部失效！
console.log(nfc.normalize('NFC') === nfd.normalize('NFC')); // true
```

当 Mac 用户上传名为 `résumé.pdf` 的文件时，其文件名是 NFD 编码。如果 API 入口层没有对所有入站字符串统一执行 `str.normalize('NFC')`，用户用网页搜索框（NFC）搜索 `résumé.pdf` 将永远搜不到结果。

#### 语言感知排序（Locale-Aware Collation）

JavaScript 默认的 `array.sort()` 按 UTF-16 码点排序（导致 `"Z" < "a"`，且 `"ä"` 排在 `"z"` 后面）。更重要的是，不同语言对相同字母的字典序定义完全不同：
- 在**德语（`de-DE`）**中，`ä` 紧挨着 `a` 排序。
- 在**瑞典语（`sv-SE`）**中，`ä` 是字母表末尾排在 `z` 之后的独立字母（`x, y, z, å, ä, ö`）。
- 在**中文（`zh-CN`）**中，用户期望按拼音排序（`Intl.Collator('zh-CN-u-co-pinyin')`），而不是按汉字生僻程度的 Unicode 码点乱排。

在渲染前端表格或下拉列表排序时，务必复用预实例化的 `Intl.Collator(locale, { sensitivity: 'base', numeric: true })`。

## 速查表

| 方面           | 实现方式                                                           |
| -------------- | ------------------------------------------------------------------ |
| 文本           | 翻译键 + 每个语言一个 JSON 文件                                    |
| 日期           | `Intl.DateTimeFormat` 加 locale 参数与显式 `timeZone`              |
| 数字           | `Intl.NumberFormat` 加 locale 参数                                 |
| 货币           | 用最小整数单位（分）+ ISO 4217 货币代码存储，用 `Intl` 格式化      |
| 复数与性别     | 整句 ICU MessageFormat（`plural`、`select`、`selectordinal`）      |
| RTL 与双向文本 | CSS 逻辑属性（`margin-inline-start`）、`<bdi>` / `dir="ltr"` 隔离  |
| 字符串规范化   | 在 API 边界对所有用户输入和文件名执行 `.normalize('NFC')`          |
| 字典排序       | `new Intl.Collator(locale, { numeric: true }).compare`             |
| URL 路由       | `/[locale]/path` 模式                                              |
| 回退           | 具体 locale → 语言 → 默认 locale                                   |
