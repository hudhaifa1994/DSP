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

Android arm64 debug APK (run with Rust, Java 17, Android SDK Platform 35 and NDK 27.3 installed):

```sh
npm run build:android:init
node scripts/patch-android-manifest.mjs
npm run build:android:apk
```

The `windows-build.yml` workflow has now completed successfully: it uploaded the unsigned Windows Setup/MSI bundle and an Android arm64 debug APK signed with Android's debug key. Artifacts are retained by GitHub Actions for 14 days. They are engineering/test builds only—not production-signed or device-tested. This sandbox cannot copy the binaries locally because GitHub's artifact download redirects to a storage host unavailable from this environment; download them from the successful Actions run. The Android UI is only responsively adapted, not yet device-QA tested.

## Current implemented workflow

- Arabic-first/English interface with immediate language and RTL/LTR switching.
- Fabric canvas with page tabs and custom dimensions, selectable/movable/resizable objects, direct text editing, rectangles/circles/lines, image and sanitized SVG imports, zoom, grid snapping, image brightness/contrast/saturation/blur, flat edge-background removal, object properties, layer visibility/lock/delete, group/ungroup, alignment/distribution, reorder, duplicate, undo/redo, keyboard shortcuts, and autosave.
- 153 editable starter layouts: 33 certificate variants plus 120 professional card layouts (10 card types × 4 visual systems × Arabic RTL, English LTR, and bilingual variants).
- Embedded open-license Arabic/Latin typefaces, import of TTF/OTF/WOFF/WOFF2, and a searchable 23-icon SVG library with source/license metadata.
- Local project save/reopen/import/export. `.designstudio` exports a ZIP containing `manifest.json` and `project.json`; inline image data remains in the document JSON. Native Tauri side includes transactional project/page/layer/object persistence, SQLite mirrors for settings/brands/certificate records, and database backup/integrity commands. Settings includes versioned JSON backup/restore for settings, brands, local certificates, projects, and imported font binaries (up to the documented per-font and total backup limits). Browser preview persists to localStorage.
- XLSX/XLS/CSV ingestion in a Web Worker (25 MB / 100k-row import limits), header-to-placeholder mapping, first-record preview, per-row PDF generation bundled as ZIP, collision-safe filenames, and IndexedDB checkpoints after each row so interrupted jobs can resume across app restarts (50 MB job data / 250 MB generated-output recovery limits).
- Local certificate number verification/revocation with generated QR payloads, camera scanning, and QR image import; records are not public or remotely verifiable.
- Brand profiles, print preflight, PDF/PNG/JPG/WebP/SVG export, offline local suggestions, optional Ollama connector.

## Known scope limitations — do not treat as print-production signoff

This is an initial working product foundation, not a claim that every item of the long brief is complete. Current export renders pages to raster artwork; PDF does not embed fonts or preserve vector text, and PDF/X, embedded ICC profiles, true CMYK conversion, foil, crop marks, and press calibration are not implemented. AI-quality background removal and advanced retouching, path boolean operations, robust nested groups, print-driver controls, worker-based bulk rendering, and a web-published certificate verification endpoint remain future work. A local flat-color edge-background remover and locally persisted resumable bulk jobs are included, within documented recovery limits. Bulk generation creates a ZIP containing one raster-artwork PDF per input row, not a source project per recipient. The `.designstudio` file is now a ZIP containing a manifest and validated `project.json`; imported image data remains embedded in project JSON and can increase project size. Bulk recovery persists job input and generated PDFs in IndexedDB after each row; jobs exceeding the documented recovery limits or removed browser/app storage cannot be resumed. Custom fonts are browser/app-library registrations and do not install system-wide.

The Rust/Tauri desktop installer and Android APK were built successfully in GitHub Actions; the E2E, unit and SQLite-schema checks also passed there. The installer has not been installed and smoke-tested on a clean Windows machine, and the APK has not been installed or tested on a physical Android device. Local Rust/Cargo, Android SDK and Chromium are unavailable in this sandbox. Avoid representing the builds as Windows-certified, Play-Store-ready, or a fully commercial print solution until signing, clean-device installation, and export QA pass.

See `docs/architecture/overview.md`, `docs/user-guide/quick-start.md`, `docs/developer-guide/building.md`, and `THIRD_PARTY_LICENSES`.
