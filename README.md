# Design Studio Pro

Offline-first desktop design studio for certificate, card, and small-format print production. The repository contains a React + TypeScript/Vite frontend, Fabric.js canvas editor, Tauri 2/Rust desktop host, SQLite persistence commands, editable template library, local fonts/icons, data-merge PDF/ZIP production, certificate verification records, brand profiles, and Arabic/English UI.

## Development

Requirements: Node.js 20+, npm, and (for the native Windows package) Rust stable, the Tauri 2 prerequisites, Microsoft C++ Build Tools, and WebView2 runtime.

```sh
npm install
npm run dev
npm run build
npm test
npm run test:db
npm run test:e2e  # install Chromium first: npm run test:e2e:install
```

Windows NSIS Setup.exe (run on Windows with Rust/Tauri prerequisites):

```powershell
npm run build:windows:setup
```

Android arm64 APK (run with Rust, Java 17, Android SDK Platform 35 and NDK 27.2 installed):

```sh
npm run build:android:init
node scripts/patch-android-manifest.mjs
npm run build:android:apk
```

`windows-build.yml` also produces unsigned Windows Setup/MSI and Android APK CI artifacts. Portable packaging and signing are not configured. No EXE or APK was generated in this sandbox: a direct Windows build and Android initialization were attempted but both stopped at `cargo metadata` because Cargo is absent; Java, Android SDK and NDK are also absent. The Android UI is only responsively adapted, not yet device-QA tested.

## Current implemented workflow

- Arabic-first/English interface with immediate language and RTL/LTR switching.
- Fabric canvas with page tabs and custom dimensions, selectable/movable/resizable objects, direct text editing, rectangles/circles/lines, image and sanitized SVG imports, zoom, grid snapping, image brightness/contrast/saturation/blur, object properties, layer visibility/lock/delete, group/ungroup, alignment/distribution, reorder, duplicate, undo/redo, keyboard shortcuts, and autosave.
- 43 distinct editable starter layouts composed from 11 certificate variants/styles plus 10 card types.
- Embedded open-license Arabic/Latin typefaces, import of TTF/OTF/WOFF/WOFF2, and a searchable 23-icon SVG library with source/license metadata.
- Local project save/reopen/import/export. `.designstudio` exports a ZIP containing `manifest.json` and `project.json`; inline image data remains in the document JSON. Native Tauri side includes transactional project/page/layer/object persistence, SQLite mirrors for settings/brands/certificate records, and database backup/integrity commands. Settings includes JSON backup/restore; custom font binaries are not included in backups. Browser preview persists to localStorage.
- XLSX/XLS/CSV ingestion in a Web Worker (25 MB / 100k-row import limits), header-to-placeholder mapping, first-record preview, per-row PDF generation bundled as ZIP, record progress, collision-safe filename templates, and pause/resume while the current page remains open.
- Local certificate number verification/revocation with generated QR payloads, camera scanning, and QR image import; records are not public or remotely verifiable.
- Brand profiles, print preflight, PDF/PNG/JPG/WebP/SVG export, offline local suggestions, optional Ollama connector.

## Known scope limitations — do not treat as print-production signoff

This is an initial working product foundation, not a claim that every item of the long brief is complete. Current export renders pages to raster artwork; PDF does not embed fonts or preserve vector text, and PDF/X, embedded ICC profiles, true CMYK conversion, foil, crop marks, and press calibration are not implemented. Full image retouching/filter tools, path boolean operations, robust nested groups, print-driver controls, worker-based bulk rendering, resumable bulk jobs, background removal, and a web-published certificate verification endpoint remain future work. Bulk generation creates a ZIP containing one raster-artwork PDF per input row, not a source project per recipient. The `.designstudio` file is now a ZIP containing a manifest and validated `project.json`; imported image data remains embedded in project JSON and can increase project size. Resumable bulk progress is in-memory for the current open session, not crash-recoverable. Custom fonts are browser/app-library registrations and do not install system-wide.

The Rust/Tauri desktop build, installer, SQLite migration execution, and cross-restart native integration still require validation on a Windows build host. Core browser build, unit and SQLite-schema tests are available in this environment. Playwright E2E tests and the Windows packaging workflow are checked in, but were not verified here: the Playwright Chromium binary and Rust/Cargo are not installed. Avoid representing it as Windows-certified or a fully commercial print solution until the native workflow and export QA pass.

See `docs/architecture/overview.md`, `docs/user-guide/quick-start.md`, `docs/developer-guide/building.md`, and `THIRD_PARTY_LICENSES`.
