# Fieldglass ◈

**A local-first data quality studio for CSV and TSV files.**

Profile a dataset, inspect missing values and duplicates, preview cleaning operations, and export the result. No server, sign-up, API key, or CDN. All processing runs in your browser.

![Fieldglass overview — actual running application](docs/overview.png)

## Quick start

1. Download or clone this repository.
2. Open `index.html` in Chrome, Edge, Firefox or another modern browser. On Windows, you can also double-click `START-WINDOWS.bat`.
3. Explore the synthetic retail sample, or click **Import CSV** and choose a local file.

Alternatively, from the project folder, run `python -m http.server 8000` and open `http://localhost:8000`.

## Features

- CSV/TSV/semicolon-separated parsing, quoted values, escaped quotes and multiline cells.
- Full-data profiling: missing cells, exact duplicate rows, distinct values, completeness, numeric min/max/mean/median, simple type detection and frequent values.
- Reversible cleaning: trim whitespace, fill empty cells by column, lowercase normalization, remove incomplete rows, and remove exact duplicates.
- Impact preview before changes; undo up to ten commits.
- Searchable, paginated data explorer.
- CSV export with mitigation for common spreadsheet formula injection patterns; JSON quality report.
- Responsive layout, synthetic demo dataset, no runtime dependencies.

![Fieldglass cleaning preview — actual running application](docs/cleaning.png)

[Watch the browser walkthrough](docs/demo.mp4).

## Quality decisions

The imported data stays unchanged until **Apply changes**. Missing values are not invented, and repeated rows are not removed unless selected. Transformations operate on an in-memory copy. Empty means whitespace-only or empty; duplicates are exact matches across all fields after earlier selected operations.

Inference recognizes decimal numbers, strict ISO dates (YYYY-MM-DD), true/false booleans, text, and empty-only columns. It is a heuristic, not semantic schema validation; for example, an all-digit ID can be inferred as numeric. CSV exports prefix common potentially executable nonnumeric leading formulas with an apostrophe; review exports before opening them in spreadsheet software. This is mitigation, not a guarantee for every parser. JSON reports can contain real field values, so review them before sharing.

## Limits

Input: 20 MiB, 50,000 data rows, 200 columns and 1,000,000 data cells. The first record must contain unique, nonempty headers. Malformed files are rejected rather than silently repaired. Refreshing clears edits. No database or persistent project storage. Large files may take noticeable time on slower devices. Numeric values are JS floating-point and may lose precision for very large identifiers; underlying CSV text is preserved. Table displays truncate very long values to 180 code units without changing data or export.

## Development and verification

Runtime: `index.html`, `style.css`, `core.js`, and `app.js`.

Unit tests (Node 18+):

```sh
node --test tests/core.test.js
```

Browser checks (Python 3, Playwright and Chromium):

```sh
pip install playwright
python -m playwright install chromium
python tests/browser_check.py
```

If Chromium is installed separately, set the `CHROMIUM_PATH` environment variable to its executable. Screen recording: `python tests/record_demo.py` after installing FFmpeg and Playwright's FFmpeg dependency.

**Release verification:** all 11 unit tests passed; actual Chromium browser checks passed for direct file launch, profile navigation, cleaning preview/apply/undo, search, pagination, CSV/JSON downloads, valid/malformed CSV imports, safe rendering of markup and simulated mobile layout. Browser screenshots show the real running app. Native Windows/mobile device testing not performed.

## License

MIT.
