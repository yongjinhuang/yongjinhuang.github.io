# Chapter 10: Cloud Document APIs

## Introduction

When local OCR and rule-based extraction are not enough — poor scan quality, complex layouts, handwriting, or the need for high accuracy at scale — cloud AI document services provide pre-trained models that understand document structure. AWS Textract, Azure AI Document Intelligence, and Google Document AI can extract tables, forms, and key-value pairs from documents with far higher accuracy than Tesseract alone. Additionally, vision-capable LLMs like Claude and GPT-4o can understand document images directly.

```html preview title="Introduction"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Introduction</title>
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
      max-width: 1260px;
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
    svg { width: 100%; min-width: 1260px; display: block; }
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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Introduction</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="10-cloud-document-apis-0-0-title 10-cloud-document-apis-0-0-desc">
        <title id="10-cloud-document-apis-0-0-title">Introduction</title>
        <desc id="10-cloud-document-apis-0-0-desc">Architecture diagram for Introduction illustrating relationships across AWS Textract - Text &amp; Table extraction - Form key-value pairs - Expense &amp; Identity analysis, Azure AI Document Intelligence - Pre-built &amp; Custom mod</desc>
        <defs>
          <pattern id="10-cloud-document-apis-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="10-cloud-document-apis-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="10-cloud-document-apis-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="10-cloud-document-apis-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="10-cloud-document-apis-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#10-cloud-document-apis-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1116" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLOUD DOCUMENT AI SER…</text>
          <rect class="dd-mask" x="88" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="84" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AWS Textract</text>
          <text class="dd-txt-muted" x="204" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Text &amp; Table extraction · - Form</text>
          <text class="dd-txt-muted" x="204" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">key-value pairs · - Expense &amp; Identi…</text>
          <text class="dd-wm-accent" x="312" y="162" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Azure AI Document</text>
          <text class="dd-txt-ink" x="488" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Intelligence</text>
          <text class="dd-txt-muted" x="488" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Pre-built &amp; Custom models · -</text>
          <text class="dd-txt-muted" x="488" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Invoice, receipt, ID · - Layout anal…</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="656" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="678" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="772" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Google Document AI &amp; Cloud</text>
          <text class="dd-txt-ink" x="772" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vision</text>
          <text class="dd-txt-muted" x="772" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Enterprise OCR &amp; Form parsing · -</text>
          <text class="dd-txt-muted" x="772" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Custom processors &amp; classification</text>
          <rect class="dd-mask" x="940" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1056" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Multimodal LLM Vision</text>
          <text class="dd-txt-muted" x="1056" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Anthropic Claude / OpenAI GPT-4o /</text>
          <text class="dd-txt-muted" x="1056" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Google Gemini · - Zero-shot structur…</text>
        <line class="dd-rule" x1="40" y1="208" x2="1220" y2="208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="275" y="236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 1. AWS Textract

### 1.1 Overview

```
AWS TEXTRACT CAPABILITIES

Detect Text:     Extract lines and words from images/PDFs
Analyze Document: Extract text + tables + forms (key-value pairs)
Analyze Expense:  Specialized for receipts and invoices
Analyze ID:       Extract data from identity documents
Analyze Lending:  Extract data from mortgage documents

Supported formats: PDF, JPEG, PNG, TIFF
Max file size:     10 MB (sync), 500 MB (async)
Max pages:         1 (sync), 3000 (async)
```

### 1.2 Basic Text Extraction

```python
import boto3

def textract_detect_text(image_path: str) -> list[str]:
    """Extract text lines from an image using Textract."""
    client = boto3.client("textract")

    with open(image_path, "rb") as f:
        image_bytes = f.read()

    response = client.detect_document_text(
        Document={"Bytes": image_bytes}
    )

    lines = []
    for block in response["Blocks"]:
        if block["BlockType"] == "LINE":
            lines.append(block["Text"])

    return lines
```

### 1.3 Table and Form Extraction

```python
import boto3

def textract_analyze(image_path: str) -> dict:
    """Extract text, tables, and forms from a document."""
    client = boto3.client("textract")

    with open(image_path, "rb") as f:
        image_bytes = f.read()

    response = client.analyze_document(
        Document={"Bytes": image_bytes},
        FeatureTypes=["TABLES", "FORMS"],
    )

    result = {"text": [], "tables": [], "forms": {}}

    # Parse blocks
    blocks_by_id = {b["Id"]: b for b in response["Blocks"]}

    for block in response["Blocks"]:
        if block["BlockType"] == "LINE":
            result["text"].append(block["Text"])

        elif block["BlockType"] == "KEY_VALUE_SET":
            if "KEY" in block.get("EntityTypes", []):
                key_text = _get_text(block, blocks_by_id)
                value_block = _get_value_block(block, blocks_by_id)
                if value_block:
                    value_text = _get_text(value_block, blocks_by_id)
                    result["forms"][key_text] = value_text

    return result

def _get_text(block: dict, blocks_map: dict) -> str:
    """Get text from a block's child relationships."""
    text = ""
    if "Relationships" in block:
        for rel in block["Relationships"]:
            if rel["Type"] == "CHILD":
                for child_id in rel["Ids"]:
                    child = blocks_map.get(child_id, {})
                    if child.get("BlockType") == "WORD":
                        text += child.get("Text", "") + " "
    return text.strip()

def _get_value_block(key_block: dict, blocks_map: dict):
    """Find the VALUE block associated with a KEY block."""
    if "Relationships" in key_block:
        for rel in key_block["Relationships"]:
            if rel["Type"] == "VALUE":
                for value_id in rel["Ids"]:
                    return blocks_map.get(value_id)
    return None
```

### 1.4 Async Processing for Large Documents

```python
import boto3
import time

def textract_async(s3_bucket: str, s3_key: str) -> dict:
    """Process a large PDF asynchronously via S3."""
    client = boto3.client("textract")

    # Start async job
    response = client.start_document_analysis(
        DocumentLocation={"S3Object": {"Bucket": s3_bucket, "Name": s3_key}},
        FeatureTypes=["TABLES", "FORMS"],
    )
    job_id = response["JobId"]

    # Poll for completion
    while True:
        result = client.get_document_analysis(JobId=job_id)
        status = result["JobStatus"]
        if status == "SUCCEEDED":
            break
        elif status == "FAILED":
            raise RuntimeError(f"Textract job failed: {result.get('StatusMessage')}")
        time.sleep(5)

    # Collect all pages
    blocks = result["Blocks"]
    next_token = result.get("NextToken")
    while next_token:
        result = client.get_document_analysis(JobId=job_id, NextToken=next_token)
        blocks.extend(result["Blocks"])
        next_token = result.get("NextToken")

    return {"blocks": blocks, "pages": result.get("DocumentMetadata", {}).get("Pages", 0)}
```

---

## 2. Azure AI Document Intelligence

### 2.1 Overview

```
AZURE AI DOCUMENT INTELLIGENCE

Pre-built models:
  prebuilt-invoice:    Invoice data extraction
  prebuilt-receipt:    Receipt parsing
  prebuilt-idDocument: ID card / passport / driver's license
  prebuilt-layout:     Tables, text, structure
  prebuilt-read:       OCR text extraction

Custom models:
  Train on your own document types
  Classify documents automatically
  Compose multiple models
```

### 2.2 Using the Python SDK

```python
from azure.ai.formrecognizer import DocumentAnalysisClient
from azure.core.credentials import AzureKeyCredential

def azure_analyze_invoice(filepath: str, endpoint: str, key: str) -> dict:
    """Extract invoice data using Azure Document Intelligence."""
    client = DocumentAnalysisClient(
        endpoint=endpoint,
        credential=AzureKeyCredential(key),
    )

    with open(filepath, "rb") as f:
        poller = client.begin_analyze_document("prebuilt-invoice", f)

    result = poller.result()
    invoices = []

    for doc in result.documents:
        invoice = {}
        for name, field in doc.fields.items():
            if field.value_type == "currency":
                invoice[name] = {"amount": field.value.amount, "code": field.value.code}
            elif field.value_type == "list":
                invoice[name] = [
                    {k: v.value for k, v in item.value.items()}
                    for item in field.value
                ]
            else:
                invoice[name] = field.value
        invoices.append(invoice)

    return {"invoices": invoices}
```

### 2.3 Layout Analysis

```python
def azure_analyze_layout(filepath: str, endpoint: str, key: str) -> dict:
    """Extract document layout (text, tables, structure)."""
    client = DocumentAnalysisClient(
        endpoint=endpoint,
        credential=AzureKeyCredential(key),
    )

    with open(filepath, "rb") as f:
        poller = client.begin_analyze_document("prebuilt-layout", f)

    result = poller.result()

    tables = []
    for table in result.tables:
        rows = {}
        for cell in table.cells:
            row_idx = cell.row_index
            if row_idx not in rows:
                rows[row_idx] = {}
            rows[row_idx][cell.column_index] = cell.content

        table_data = []
        for row_idx in sorted(rows.keys()):
            row = [rows[row_idx].get(col, "") for col in range(table.column_count)]
            table_data.append(row)
        tables.append(table_data)

    return {
        "text": result.content,
        "tables": tables,
        "page_count": len(result.pages),
    }
```

---

## 3. Google Document AI

### 3.1 Overview

```
GOOGLE DOCUMENT AI

Processors:
  OCR:              Text extraction
  Form Parser:      Key-value pairs and tables
  Invoice Parser:   Invoice-specific fields
  Expense Parser:   Receipt parsing
  ID Proofing:      Identity verification
  Document Splitter: Split multi-document PDFs
  Custom:           Train on your documents

Pricing:
  OCR:          $1.50 per 1000 pages
  Form Parser:  $30 per 1000 pages
  Specialized:  $10-50 per 1000 pages
```

### 3.2 Using the Python SDK

```python
from google.cloud import documentai_v1 as documentai

def google_docai_process(filepath: str, project_id: str, location: str, processor_id: str) -> dict:
    """Process a document with Google Document AI."""
    client = documentai.DocumentProcessorServiceClient()

    resource_name = client.processor_path(project_id, location, processor_id)

    with open(filepath, "rb") as f:
        content = f.read()

    request = documentai.ProcessRequest(
        name=resource_name,
        raw_document=documentai.RawDocument(
            content=content,
            mime_type="application/pdf",
        ),
    )

    result = client.process_document(request=request)
    document = result.document

    # Extract text
    text = document.text

    # Extract entities (for specialized processors)
    entities = []
    for entity in document.entities:
        entities.append({
            "type": entity.type_,
            "text": entity.mention_text,
            "confidence": entity.confidence,
        })

    # Extract tables
    tables = []
    for page in document.pages:
        for table in page.tables:
            rows = []
            for row in table.body_rows:
                cells = [
                    _get_text_from_layout(cell.layout, document.text)
                    for cell in row.cells
                ]
                rows.append(cells)
            tables.append(rows)

    return {"text": text, "entities": entities, "tables": tables}

def _get_text_from_layout(layout, full_text: str) -> str:
    """Extract text from a layout element."""
    result = ""
    for segment in layout.text_anchor.text_segments:
        start = int(segment.start_index)
        end = int(segment.end_index)
        result += full_text[start:end]
    return result.strip()
```

---

## 4. LLM-Powered Document Extraction

### 4.1 Using Claude for Document Understanding

```python
import anthropic
import base64

def claude_extract_document(image_path: str, prompt: str) -> str:
    """Use Claude's vision to extract data from a document image."""
    client = anthropic.Anthropic()

    with open(image_path, "rb") as f:
        image_data = base64.standard_b64encode(f.read()).decode("utf-8")

    # Determine media type
    ext = image_path.lower().split(".")[-1]
    media_types = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
    media_type = media_types.get(ext, "image/png")

    message = client.messages.create(
        model="claude-sonnet-4-5-20250514",
        max_tokens=4096,
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "source": {"type": "base64", "media_type": media_type, "data": image_data},
                },
                {
                    "type": "text",
                    "text": prompt,
                },
            ],
        }],
    )

    return message.content[0].text

# Usage: Extract structured data from an invoice image
result = claude_extract_document("invoice_scan.png", """
Extract all data from this invoice and return it as JSON with these fields:
- invoice_number
- date
- vendor_name
- vendor_address
- bill_to
- line_items (array of {description, quantity, unit_price, amount})
- subtotal
- tax
- total
""")

import json
invoice_data = json.loads(result)
```

### 4.2 Using Claude for PDF Pages

```python
import anthropic
import fitz
import base64

def claude_extract_pdf(pdf_path: str, prompt: str, max_pages: int = 5) -> str:
    """Convert PDF pages to images and send to Claude for extraction."""
    client = anthropic.Anthropic()

    # Render PDF pages as images
    doc = fitz.open(pdf_path)
    images = []
    for i, page in enumerate(doc):
        if i >= max_pages:
            break
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
        png_bytes = pix.tobytes("png")
        b64 = base64.standard_b64encode(png_bytes).decode("utf-8")
        images.append({
            "type": "image",
            "source": {"type": "base64", "media_type": "image/png", "data": b64},
        })
    doc.close()

    # Build message with all page images
    content = images + [{"type": "text", "text": prompt}]

    message = client.messages.create(
        model="claude-sonnet-4-5-20250514",
        max_tokens=4096,
        messages=[{"role": "user", "content": content}],
    )

    return message.content[0].text
```

### 4.3 Structured Output with LLMs

```python
import anthropic
import json

def extract_with_schema(image_path: str, schema: dict) -> dict:
    """Extract data matching a specific schema using Claude."""
    client = anthropic.Anthropic()

    with open(image_path, "rb") as f:
        image_data = base64.standard_b64encode(f.read()).decode("utf-8")

    prompt = f"""Extract data from this document image.
Return ONLY valid JSON matching this schema:
{json.dumps(schema, indent=2)}

Rules:
- Use null for fields you cannot find
- Dates in YYYY-MM-DD format
- Currency as numbers without symbols
- Be precise, don't guess"""

    message = client.messages.create(
        model="claude-sonnet-4-5-20250514",
        max_tokens=4096,
        messages=[{
            "role": "user",
            "content": [
                {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": image_data}},
                {"type": "text", "text": prompt},
            ],
        }],
    )

    return json.loads(message.content[0].text)

# Usage
schema = {
    "invoice_number": "string",
    "date": "YYYY-MM-DD",
    "total": "number",
    "line_items": [{"description": "string", "amount": "number"}],
}
data = extract_with_schema("invoice.png", schema)
```

---

## 5. Comparing Cloud Services

```
CLOUD DOCUMENT AI COMPARISON

Feature              AWS Textract    Azure Doc Intel   Google Doc AI    LLM Vision
─────────────────────────────────────────────────────────────────────────────────────
Text OCR             Excellent       Excellent         Excellent        Good
Table extraction     Excellent       Excellent         Good             Good
Form key-values      Excellent       Excellent         Good             Excellent
Invoice parsing      Built-in        Built-in          Built-in         Via prompt
Custom models        No              Yes               Yes              Via prompt
Handwriting          Good            Good              Good             Excellent
Multi-language       Good            Excellent         Excellent        Excellent
Pricing (per page)   $1.50-15        $1-15             $1.50-30         $0.01-0.10*
Latency              1-5 sec         1-5 sec           2-10 sec         2-10 sec
Max document size    500 MB          500 MB            20 MB            ~10 images

* LLM pricing varies by model and token count

WHEN TO USE WHAT:
  High-volume, structured:  Cloud AI services (Textract, Azure, Google)
  Complex/varied layouts:   LLM vision (Claude, GPT-4o)
  Simple text extraction:   Local OCR (Tesseract) — free
  Handwriting/messy scans:  LLM vision or Azure
  Custom document types:    Azure or Google custom models
```

---

## 6. Worked Problems

### Problem: Hybrid Extraction Pipeline

```python
import fitz
import base64
import anthropic
import json

class HybridExtractor:
    """Use local extraction first, fall back to cloud AI for hard cases."""

    def __init__(self, anthropic_key: str = None):
        self.client = anthropic.Anthropic(api_key=anthropic_key) if anthropic_key else None

    def extract(self, pdf_path: str) -> dict:
        # Stage 1: Try local extraction
        doc = fitz.open(pdf_path)
        text = "\n".join(page.get_text() for page in doc)
        doc.close()

        # If we got good text, use regex extraction
        if len(text.strip()) > 100:
            return self._extract_from_text(text)

        # Stage 2: Fall back to LLM vision for scanned/complex documents
        if self.client:
            return self._extract_with_llm(pdf_path)

        return {"error": "No text found and no LLM API configured"}

    def _extract_from_text(self, text: str) -> dict:
        import re
        return {
            "method": "local",
            "dates": re.findall(r"\d{4}-\d{2}-\d{2}", text),
            "emails": re.findall(r"[\w.+-]+@[\w.-]+\.\w+", text),
            "money": re.findall(r"\$[\d,]+\.?\d*", text),
            "text_length": len(text),
        }

    def _extract_with_llm(self, pdf_path: str) -> dict:
        doc = fitz.open(pdf_path)
        page = doc[0]
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
        b64 = base64.standard_b64encode(pix.tobytes("png")).decode()
        doc.close()

        message = self.client.messages.create(
            model="claude-sonnet-4-5-20250514",
            max_tokens=4096,
            messages=[{
                "role": "user",
                "content": [
                    {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": b64}},
                    {"type": "text", "text": "Extract all text and data from this document. Return as JSON."},
                ],
            }],
        )

        return {"method": "llm_vision", "data": json.loads(message.content[0].text)}
```

---

## Appendix: Cloud Document APIs Cheat Sheet

```
CLOUD DOCUMENT APIS CHEAT SHEET

AWS Textract:
  detect_document_text():   OCR text only
  analyze_document():       Text + tables + forms
  analyze_expense():        Invoice/receipt specific
  start_document_analysis(): Async for large PDFs (via S3)

Azure AI Document Intelligence:
  prebuilt-read:        OCR
  prebuilt-layout:      Tables + structure
  prebuilt-invoice:     Invoice fields
  prebuilt-receipt:     Receipt fields
  Custom models:        Train on your documents

Google Document AI:
  OCR Processor:        Text extraction
  Form Parser:          Key-value pairs
  Invoice/Expense:      Specialized parsers
  Custom:               Train your own

LLM Vision (Claude/GPT-4o):
  Send document as image + extraction prompt
  Best for: varied layouts, handwriting, complex reasoning
  Return structured JSON with schema guidance
  Cost-effective for low volume

Decision Guide:
  Simple OCR:           Tesseract (free, local)
  Structured forms:     Cloud AI (Textract/Azure/Google)
  Complex/varied docs:  LLM vision
  High volume:          Cloud AI with async processing
  Privacy-sensitive:    Local OCR or on-premise deployment
```
