# Design Studio Pro

Offline-first desktop design studio for certificate, card, and small-format print production. The repository contains a React + TypeScript/Vite frontend, Fabric.js canvas editor, Tauri 2/Rust desktop host, SQLite persistence commands, editable template library, local fonts/icons, data-merge PDF/ZIP production, certificate verification records, brand profiles, and Arabic/English UI.

## Development

Requirements: Node.js 22.22.2 or newer, npm, and (for the native Windows package) Rust stable, the Tauri 2 prerequisites, Microsoft C++ Build Tools, and WebView2 runtime.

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

The `windows-build.yml` workflow produces Windows NSIS/MSI artifacts and an Android arm64 debug APK. Windows installers are signed with Authenticode only when the repository secrets `WINDOWS_SIGNING_CERTIFICATE_BASE64` and `WINDOWS_SIGNING_CERTIFICATE_PASSWORD` are configured; otherwise they are explicitly labeled unsigned. Android output uses a debug key. CI artifacts are retained for 14 days and are not automatically published as releases. Do not distribute an unsigned Windows build as a trusted production installer; verify installation and updates on clean Windows devices before release. The Android UI is not yet device-QA tested.

## Current implemented workflow

- Arabic-first/English interface with immediate language and RTL/LTR switching.
- Fabric canvas with page tabs and custom dimensions, selectable/movable/resizable objects, direct text editing, rectangles/circles/lines, image and sanitized SVG imports, zoom, grid snapping, image brightness/contrast/saturation/blur, flat edge-background removal, object properties, layer visibility/lock/delete, group/ungroup, alignment/distribution, reorder, duplicate, union/subtract/intersect/exclude path operations, undo/redo, keyboard shortcuts, and autosave.
- Print preflight catches Arabic text left in LTR mode, unresolved bulk-data placeholders, very small text, rotated objects outside page bounds, fonts not bundled with the app, low-resolution images, and empty pages. The print page checks every document page and each reported issue can jump to its page/object for correction. Editor-only 3 mm bleed bounds and crop-mark guides are visual aids; PDF export can optionally include up to 10 mm of bleed and vector crop marks around the raster artwork.
- Image crop supports free selection plus 1:1, 4:3, 3:2 and 16:9 aspect ratios, reports crop pixel dimensions, and preserves the original for restore/re-crop. Background removal runs in a Web Worker with automatic edge-color detection or a manually selected color, adjustable tolerance and soft-edge feathering. This is a color-key tool, not AI semantic segmentation; complex hair/transparency scenes still need dedicated matte tools.
- The shape palette includes geometric and decorative primitives; the SVG icon library has expanded certificate, ID, security, event, business, travel and decorative symbols with source/license metadata.
- Word `.docx` import creates editable A4 design pages from paragraphs, headings, lists, tables and embedded images. It is an approximation/reflow, not a pixel-identical Word renderer; exact pagination, columns and advanced Word formatting are not retained.
- Proof review is stored inside the design document: reviewers can set Draft/In review/Approved status and leave page comments, optionally anchored to one selected object. This is a local review workflow, not multi-user collaboration or a cryptographic approval.
- Path boolean operations accept exactly two rectangles, ellipses, or existing paths. Text, raster images, imported SVG containers, lines, and grouped objects are not supported; subtraction order follows layer order (earlier layer object minus later layer object), and the result adopts the earlier object's fill and stroke.
- 153 editable starter layouts: 33 certificate variants plus 120 professional card layouts (10 card types × 4 visual systems × Arabic RTL, English LTR, and bilingual variants).
- Embedded open-license Arabic/Latin typefaces, import of TTF/OTF/WOFF/WOFF2, and a searchable 23-icon SVG library with source/license metadata.
- Local project save/reopen/import/export with a local revision timeline: the latest eight versions per project are deduplicated across unchanged autosaves and capped at 100 MB per project. Revisions can be opened/restored from Projects; they remain on this device and are not included in portable backups. `.designstudio` exports a ZIP containing `manifest.json` and `project.json`; inline image data remains in the document JSON. Native Tauri side includes transactional project/page/layer/object persistence, SQLite mirrors for settings/brands/certificate records, and database backup/integrity commands. Settings includes versioned JSON backup/restore for settings, brands, local certificates, projects, and imported font binaries (up to the documented per-font and total backup limits). Browser preview persists to localStorage.
- XLSX/XLS/CSV ingestion in a Web Worker (25 MB / 100k-row import limits), header-to-placeholder mapping, first-record preview, per-row PDF generation bundled as ZIP, collision-safe filenames, and IndexedDB checkpoints after each row so interrupted jobs can resume across app restarts (50 MB job data / 250 MB generated-output recovery limits).
- Local certificate number verification/revocation with generated QR payloads, camera scanning, and QR image import. A separately runnable pilot API now supports Ed25519-signed issuance/revocation, a public JSON lookup and a bilingual public verification page; the desktop app is not yet connected to it and no public deployment is provided.
- Brand profiles can be applied as replaceable, locked grouped kits with a color band, organization name, optional logo, letterhead text and contact line. They remain editable after unlocking; application is limited to the active page and the profile is saved locally.
- PDF/PNG/JPG/WebP/SVG export, offline local suggestions, optional Ollama connector.

## Known scope limitations — do not treat as print-production signoff

This is an initial working product foundation, not a claim that every item of the long brief is complete. Current export renders pages to raster artwork; PDF does not embed fonts or preserve vector text, and PDF/X, embedded ICC profiles, true CMYK conversion, foil, and press calibration are not implemented. Optional bleed and vector crop marks do not turn the raster-based PDF into a press-certified output. AI-quality background removal and advanced retouching, robust nested groups, print-driver controls, worker-based bulk rendering, deployment of the certificate verification pilot, and connecting the desktop app/QR generation to that service remain future work. A local flat-color edge-background remover and locally persisted resumable bulk jobs are included, within documented recovery limits. Bulk generation creates a ZIP containing one raster-artwork PDF per input row, not a source project per recipient. The `.designstudio` file is now a ZIP containing a manifest and validated `project.json`; imported image data remains embedded in project JSON and can increase project size. Bulk recovery persists job input and generated PDFs in IndexedDB after each row; jobs exceeding the documented recovery limits or removed browser/app storage cannot be resumed. Custom fonts are browser/app-library registrations and do not install system-wide.

The Windows workflow now includes a smoke-install, launch, local-database initialization, and uninstall check on its Windows runner. That is not a substitute for a clean end-user device test. Unless a valid Authenticode certificate is configured in the two documented GitHub Actions secrets, the installer artifact remains unsigned and may trigger Windows security warnings; a new signing certificate may also lack SmartScreen reputation. This sandbox lacks Windows, Rust/Cargo, and Chromium, so it cannot run the native bundle, Rust tests, or browser E2E tests locally. Before broad distribution, run the Windows workflow, verify a signed release, test upgrades and uninstall on clean supported Windows devices, and perform print export QA. Do not claim Windows certification or press-production compliance.

See `docs/architecture/overview.md`, `docs/user-guide/quick-start.md`, `docs/developer-guide/building.md`, and `THIRD_PARTY_LICENSES`.
