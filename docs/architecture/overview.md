# Architecture overview

## Layers

- **Presentation** — React page routes, reusable panels, Tailwind styles, i18next locale dictionaries.
- **Application** — Zustand editor/settings stores and page-level workflows for editing, bulk generation, certificates and brand profiles.
- **Domain** — typed document/page/object/layer models, page size/unit conversion, history, alignment, placeholder and color helpers.
- **Design engine** — Fabric.js object adapter, SVG sanitizer and document serialization. The editor model is independent of React rendering.
- **Infrastructure** — browser project storage fallback, Tauri invoke bridge, file export, SheetJS parsing, QR generation, font/icon libraries.
- **Desktop / storage** — Tauri 2 commands in Rust, SQLite schema, application-data database location, project record commands, database backup.

## Data boundaries

Design documents are versioned JSON objects with pages, objects, and layers. `.designstudio` files are ZIP archives with `manifest.json` and a validated `project.json`; images are currently embedded as data URLs and are not yet externalized. Native SQLite stores project metadata and the current JSON document, and the Tauri save command transactionally mirrors document pages, layers and objects into normalized tables. Settings, brand profiles, and certificate records are mirrored through an allow-listed app-data command; the WebView localStorage remains a cache/compatibility layer. A JSON backup/restore flow is available in Settings, while a native database snapshot command creates a SQLite backup. Browser mode stores equivalent records locally for preview use. The database stores its schema version in SQLite `user_version` and applies numbered migrations transactionally; unknown future versions are rejected safely. Rust tests verify first initialization, repeat initialization and future-version protection. A full native integration test suite is still required before broader schema evolution.

## Deliberate engineering decisions

- Core design operations run offline. The AI area defaults to offline rule-based suggestions; Ollama is opt-in and only contacts localhost when selected.
- SVG import strips scripts, event handlers, foreign objects, and nonlocal links and enforces a 5 MB limit.
- Rasterized PDF is explicitly identified as a current limitation: no font embedding, vector fidelity guarantees, ICC/CMYK, or PDF/X claim.
- Asset libraries contain only in-repository generated/template artwork and permissively licensed libraries; no commercial assets are bundled.
