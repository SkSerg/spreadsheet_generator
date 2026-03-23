# Desktop Packaging

This document describes how to build a runnable desktop artifact without `npm run dev`.

## Load This Doc For

- Windows packaging
- release artifact generation
- smoke-checking a packaged desktop build

## Prerequisites

- dependencies installed through `npm install`
- successful `npm run typecheck`
- successful `npm test`
- successful `npm run build`

## Commands

Build an unpacked application directory for local verification:

```powershell
npm run pack
```

Build a portable Windows executable:

```powershell
npm run dist:win
```

## Output

- `release/win-unpacked/` contains the unpacked desktop application
- `release/El Forms-0.1.0-portable.exe` is the portable Windows artifact

## Branding Assets

- `build/icon.ico` is the Windows application icon used by `electron-builder`
- `build/icon.png` is the source preview asset for the release icon bundle
- packaging metadata is defined in `package.json`

## Recommended Verification

1. Launch the packaged application.
2. Confirm the Google Apps Script URL and existing form ID persistence still work.
3. Load `examples/smoke-test.csv`.
4. Run `Validate`.
5. Run `Generate New Form` against the deployed Web App.
6. Confirm `Operation Log` records the action.

## Notes

- Packaging uses `electron-builder` with an `asar` archive and a Windows portable target.
- The packaged application still depends on the same deployed Google Apps Script Web App used during development.
- If a release build is created after renderer or GAS contract changes, re-run the smoke test before distribution.
