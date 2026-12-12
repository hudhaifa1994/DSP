# Developer build and QA

## Browser build

```sh
npm ci
npm run build
npm test
npm run test:db
npm run test:e2e:install
npm run test:e2e
```

## Windows desktop build

Install current Rust stable, Visual Studio C++ Build Tools, WebView2, and the Tauri 2 Windows prerequisites. Then run `npm ci` and `npm run build:windows:setup` on Windows. The NSIS bundle should produce a `*-setup.exe`; the workflow also creates MSI. Validate the resulting installation, project persistence after relaunch, file pickers, PDF/Arabic rendering, and uninstall on a clean Windows 10/11 VM before distribution. Signing, SmartScreen reputation, portable ZIP packaging, installer upgrade path, and crash recovery need release engineering work.

## Android APK build

On a host with Rust stable, Java 17, Android SDK Platform 35, Build Tools 35, and NDK 27.3 installed and configured (`ANDROID_HOME`, `NDK_HOME`), run:

```sh
npm ci
npm run build:android:init
node scripts/patch-android-manifest.mjs
npm run build:android:apk
```

The target is Android arm64 and CI builds a debug APK signed with Android's debug key, for installation and engineering tests only. The GitHub Actions workflow uploads the APK artifact. Install on a physical Android device and test startup, file pickers, SQLite, camera permission/QR scan, Arabic shaping, screen rotation and usability before public distribution. A Play Store release needs a protected production signing key, signed AAB, privacy declarations and Play testing; do not distribute the debug CI APK as a production release.

## Tests

`tests/unit` covers model serialization, bounds checks, alignment, color conversion, placeholder replacement, filename safety, history bounds and starter template generation. These unit tests do not substitute for E2E, native integration, 1000-row stress, DPI, accessibility, or print-shop validation.
