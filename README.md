# LedgerLens — Offline Invoice OCR & Bookkeeping Software

**100% offline Windows desktop software for financial invoice OCR, interactive bounding-box verification, cited ledger Q&A, bank reconciliation, and accounting exports.**

[![Website](https://img.shields.io/badge/Live_Site-raj20023.github.io%2Foffline--ocr-111111?style=flat-square)](https://raj20023.github.io/offline-ocr/)
[![Download Windows Installer](https://img.shields.io/badge/Windows_x64-Download_Installer-1D4ED8?style=flat-square)](https://github.com/raj20023/offline-ocr/releases/latest)
[![Cloud Calls](https://img.shields.io/badge/Cloud_Calls-Zero_(100%25_Offline)-10B981?style=flat-square)](#privacy--security-architecture)
[![Platform](https://img.shields.io/badge/Platform-Windows_10_%2F_11_(x64)-0F172A?style=flat-square)](#windows-installation)

![LedgerLens Portfolio Showcase](media/portfolio/01-hero-showcase.png)

> [!NOTE]
> **Repository Scope:** This public repository hosts the **LedgerLens** landing website ([raj20023.github.io/offline-ocr](https://raj20023.github.io/offline-ocr/)), documentation, interactive media previews, and compiled Windows installers in **GitHub Releases**.
>
> **Free Beta Notice:** OCR and optional local LLM fallback extractions can make mistakes on unusual scans. Always verify extracted dates, GST/VAT IDs, and totals in **Review & Verify** before exporting.

---

## Table of Contents

- [Product Tour & Screenshots](#product-tour--screenshots)
- [Core Capabilities](#core-capabilities)
- [System Architecture](#system-architecture)
- [Supported Inputs & 8 Accounting Exports](#supported-inputs--8-accounting-exports)
- [Windows Installation](#windows-installation)
- [Privacy & Security Architecture](#privacy--security-architecture)
- [Synthetic Evaluation Benchmarks](#synthetic-evaluation-benchmarks)
- [Live Guides & Web Pages](#live-guides--web-pages)

---

## Product Tour & Screenshots

### 1. Multi-Currency Bills & Documents Queue
Drag-and-drop ingestion for `.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`, `.tiff`, and `.bmp` with instant RapidOCR confidence scores, multi-currency badges (`USD`, `EUR`, `INR`, `JPY`), instant search/filtering, retry, and batch export.

![Bills & Documents Queue](media/portfolio/02-bills-ledger.png)

### 2. Split Review & Interactive Bounding Boxes
Side-by-side document canvas paired with editable header & line-item forms. Click any extracted field to focus its exact OCR word coordinates, or click any word directly on the invoice to auto-populate fields.

![Review & Verify Bounding Boxes](media/portfolio/03-bounding-box-review.png)

### 3. Per-Currency Analytics & Bank Statement Reconciliation
Aggregates spend and GST/tax strictly per currency (preventing invalid cross-currency sums), visualizes vendor concentration and expense categories, and automatically matches imported bank CSV rows against approved payables.

![Reports & Bank Reconciliation](media/portfolio/04-analytics-reconciliation.png)

### 4. Hardware Tuning, Encrypted Local Vaults & Compliance Audit Trail
Adapts CPU/RAM execution profiles automatically, supports **Fast Mode** or optional local `.gguf` LLM fallback, locks company vaults with **AES-256-GCM** encryption, and logs every pipeline/reviewer change with UTC timestamps.

![Settings & Compliance Audit Log](media/portfolio/05-security-audit.png)

---

## Core Capabilities

- **Deterministic-First Extraction:** Reads native PDF text layers first (`pypdfium2` + `pdfplumber`) and falls back to OpenCV preprocessing + `RapidOCR` (`onnxruntime` PP-OCR ONNX models) for scanned PDFs and camera photos.
- **Dedicated Document Parsers:** Separate structural parsers for vendor invoices, thermal/retail receipts, bank statements, and multi-row line-item tables, plus per-vendor correction memory.
- **Optional Local LLM Fallback:** Escalates only low-confidence fields to a local `.gguf` model via `llama-cpp-python` (GBNF schema-constrained) — or enable **Fast Mode** for pure deterministic + ONNX speed.
- **Audit-Grade Validation & Anomaly Checks:**
  - Arithmetic consistency (`subtotal + tax - discount == total` and line-item totals).
  - Checksum validators for **Japanese Qualified Invoice (`T` + 13 digits)**, **EU VAT**, and **Indian GSTIN**.
  - Duplicate detection, vendor bank-account change alerts, and spend outlier detection via Median Absolute Deviation (MAD).
- **Cited Local Vault Q&A:** Hybrid **SQLite FTS5** + **`sqlite-vec`** + structured SQL router that answers questions across stored invoices with exact source page citations and refuses unsupported queries instead of guessing.
- **Keyboard-Driven Workflow:** Global `Ctrl+K` Command Palette and `Ctrl+Enter` approve-and-next shortcut.

---

## System Architecture

LedgerLens packages a native Windows `.NET 10` desktop shell alongside a self-contained offline Python OCR/vault sidecar communicating exclusively over localhost (`127.0.0.1`):

```mermaid
flowchart LR
    subgraph Desktop["Windows Desktop Shell (C# .NET 10 WPF + WebView2)"]
        UI["React 19 + TypeScript + Tailwind CSS UI"]
    end

    subgraph Sidecar["Local Python Sidecar (127.0.0.1 — OfflineNetworkGuard)"]
        API["Thread-Safe Loopback HTTP/JSON API"]
        Ingest["Ingest & OCR (pypdfium2 · pdfplumber · RapidOCR ONNX)"]
        Extract["Deterministic Rules + Vendor Memory (+ Optional GGUF LLM)"]
        Validate["Tax Checksums, Arithmetic, MAD Outliers & Bank Match"]
        RAG["Cited Q&A (FTS5 + sqlite-vec + SQL Router)"]
        Export["8 Accounting Exporters"]
    end

    subgraph Storage["Local Vault (~/.ledgerlens_vault)"]
        DB["SQLite + FTS5 + sqlite-vec (Optional AES-256-GCM Vault)"]
    end

    UI <-->|"Loopback JSON Bridge"| API
    API --> Ingest --> Extract --> Validate --> DB
    API <--> RAG <--> DB
    DB --> Export
```

---

## Supported Inputs & 8 Accounting Exports

### Supported Input Files
`PDF` (`.pdf`, native text & scanned), `PNG` (`.png`), `JPEG` (`.jpg`, `.jpeg`), `WEBP` (`.webp`), `AVIF` (`.avif`), `TIFF` (`.tif`, `.tiff`), `BMP` (`.bmp`).

### Accounting & Ledger Exports
| Accounting Target | Format | Output File |
| :--- | :--- | :--- |
| **Tally Prime** | Voucher XML | `ledgerlens_tally.xml` |
| **QuickBooks Desktop** | IIF Journal/Bill | `ledgerlens_quickbooks.iif` |
| **Xero** | Structured Bills CSV | `ledgerlens_xero.csv` |
| **Banking / Statement** | Open Financial Exchange | `ledgerlens_statement.ofx` |
| **Microsoft Excel** | `.xlsx` Multi-Sheet Workbook | `ledgerlens_export.xlsx` |
| **CSV Table** | UTF-8 CSV | `ledgerlens_export.csv` |
| **Structured JSON** | Full Header + Line Items JSON | `ledgerlens_export.json` |
| **Accountant Bundle** | Archival ZIP Package | `ledgerlens_accountant_bundle.zip` |

---

## Windows Installation

No Python, `.NET`, or external dependencies are required — everything ships inside the installer:

1. Download **`LedgerLens-Setup.exe`** (`153.6 MB`) from [GitHub Releases](https://github.com/raj20023/offline-ocr/releases) or [raj20023.github.io/offline-ocr](https://raj20023.github.io/offline-ocr/).
2. *(Optional)* Verify file integrity via PowerShell SHA-256:
   ```powershell
   Get-FileHash .\LedgerLens-Setup.exe -Algorithm SHA256
   ```
   Expected installer & portable ZIP hashes:
   - `LedgerLens-Setup.exe`: `5960515243D613FF0B232F07B57EC6F17692092873AB0C35B07C5C914621460C`
   - `LedgerLens-Windows-Portable.zip`: `D5C9E1DC2B60E5DD837FFFDBC9FDAA020E71F96D977EAAA90407E8535093441A`
3. Run `LedgerLens-Setup.exe` *(if Windows SmartScreen prompts for an unsigned beta installer, click **More info → Run anyway**)*.

---

## Privacy & Security Architecture

- **Zero Outbound Requests (`OfflineNetworkGuard`):** Runtime network guard prevents accidental outbound socket traffic from Python extraction/RAG modules.
- **Authenticated Encryption (`AES-256-GCM`):** Lock sensitive company or fiscal-year vaults with a user passphrase and generate local encrypted vault backups.
- **Compliance Audit Trail:** Every ingestion, retry, manual edit, and approval is logged with UTC timestamps, actor identity, and document ID.
- **Browser Walkthroughs:** Full workflow recordings are bundled on the live site (`media/demo-walkthrough.mp4`, `media/demo-review.mp4`).

---

## Synthetic Evaluation Benchmarks

Measured on the local synthetic EN/JA financial document benchmark (`44` automated `pytest` unit/integration tests passing):

| Metric | Measured Result |
| :--- | :--- |
| Synthetic EN/JA Docs Evaluated | 10 |
| Core Field F1 | 100.00% |
| Exact Match on `total` | 100.00% |
| Line-Item Table F1 | 100.00% |
| Validation Pass Rate | 100.00% |
| Avg Latency / Document | 0.0206s |
| Peak RSS Memory | 87.09 MB |
| Q&A Citation Page Accuracy | 100.00% |
| Unanswerable Refusal Accuracy | 100.00% |

---

## Live Guides & Web Pages

- **Home & Live Download Counter:** [https://raj20023.github.io/offline-ocr/](https://raj20023.github.io/offline-ocr/)
- **Tally Prime XML Guide:** [tally-xml-invoice-ocr.html](https://raj20023.github.io/offline-ocr/tally-xml-invoice-ocr.html)
- **QuickBooks IIF Guide:** [quickbooks-iif-ocr.html](https://raj20023.github.io/offline-ocr/quickbooks-iif-ocr.html)
- **GST Invoice Scanner Guide:** [gst-invoice-scanner.html](https://raj20023.github.io/offline-ocr/gst-invoice-scanner.html)
- **Releases & Checksums:** [releases.html](https://raj20023.github.io/offline-ocr/releases.html)
