# Google Apps Script Deployment

This document describes the repository-side steps required to deploy the Google Apps Script Web App used by the desktop client.

## Required Tools

- Google account with access to Google Forms
- Node.js dependencies installed in the repository with `npm install`
- [`clasp`](https://github.com/google/clasp) installed globally
- permission to create and deploy Apps Script projects

## Repository Files Used For Deployment

- `gas/Code.gs`
- `gas/appsscript.json`
- `.claspignore`
- `.clasp.json.example`
- `examples/smoke-test.csv`

## First-Time Setup

1. Install `clasp` globally:

   ```powershell
   npm install -g @google/clasp
   ```

2. Run:

   ```powershell
   clasp login
   ```

3. Create a new Apps Script project or open an existing one.
4. Copy `.clasp.json.example` to `.clasp.json`.
5. Replace `REPLACE_WITH_YOUR_GAS_SCRIPT_ID` with the real Apps Script `Script ID` from the target project.
6. Keep `rootDir` set to `gas`.
7. Enable the Apps Script API for the target Google account:
   - open [Apps Script user settings](https://script.google.com/home/usersettings)
   - enable `Google Apps Script API`
8. Wait a few minutes if the API was just enabled.

## Repository Commands

- `npm run gas:status`
- `npm run gas:push`
- `npm run gas:deploy`
- `npm run gas:open`
- `npm run gas:logs`

## Push And Deploy

1. Confirm the repository builds successfully:

   ```powershell
   npm run build
   ```

2. Push the current GAS files:

   ```powershell
   npm run gas:push
   ```

3. Create or update a deployment:

   ```powershell
   npm run gas:deploy
   ```

4. In the Apps Script UI, deploy as `Web app`.
5. Set `Execute as` to the Google account that will create and rebuild forms.
6. Set `Who has access` to a mode that allows the desktop app to reach the endpoint.
   For internal testing, use the widest acceptable option available in your environment.
7. Copy the resulting `Web app URL` ending in `/exec`.
8. Paste that URL into the desktop application field `Google Apps Script Web App URL`.

## Health Check

The deployed endpoint now exposes `doGet()`.

1. Open the `.../exec` Web App URL in a browser.
2. Confirm it returns a JSON success response indicating the Web App is reachable.
3. If you see an authorization page or HTML instead of JSON, re-check deployment access settings and ensure you are using the current `/exec` URL.

## Desktop Verification

1. Start the desktop app:

   ```powershell
   npm run dev
   ```

2. Load `examples/smoke-test.csv`.
3. Paste the current `Web app URL` into the app.
4. Click `Validate`.
5. Click `Generate New Form`.
6. Confirm the app returns `Form ID`, `Edit URL`, and `Responder URL`.
7. Copy the returned `Form ID` into `Existing form ID`.
8. Click `Rebuild Existing Form`.
9. Confirm the operation log shows `VALIDATE`, `CREATE`, and `REBUILD` entries.

## Packaged App Verification

After desktop packaging is enabled, you can verify deployment against the packaged application too:

1. Build the portable app:

   ```powershell
   npm run dist:win
   ```

2. Launch `release/El Forms-0.1.0-portable.exe`.
3. Repeat the same smoke test using `examples/smoke-test.csv` and the deployed Web App URL.

## Update Cycle

1. Modify `gas/Code.gs` or `gas/appsscript.json`.
2. Run:

   ```powershell
   npm run gas:push
   ```

3. If the existing deployment does not automatically point to the latest version, create a new Web App deployment and take the new `/exec` URL.
4. Re-run the browser health check against `doGet()`.
5. Re-test `Validate`, `Generate New Form`, and `Rebuild Existing Form` from the desktop UI.

## Troubleshooting

- If `clasp push` fails with an Apps Script API message, enable the Apps Script API in the target Google account settings.
- If the desktop app reports `HTTP 401` or returns HTML instead of JSON, the Web App access settings are not suitable for the current desktop call pattern.
- If the browser shows `Script function not found: doPost`, the deployed version does not include the current `gas/Code.gs`; run `npm run gas:push` and create a fresh deployment.
- If `doGet()` does not return JSON, confirm you are opening the current `/exec` URL and not an outdated deployment.
- If rebuild fails, confirm the `Existing form ID` belongs to a form accessible by the deployment identity.

## Manual Verification Checklist

- The Web App `/exec` URL returns JSON on `GET`.
- A valid CSV can create a new Google Form.
- A valid CSV plus existing form ID can rebuild a target Google Form.
- The desktop UI shows edit and responder links after success.
- Operation log entries appear in the desktop UI after validation and generation actions.

## Notes

- The desktop app persists the GAS Web App URL and last used existing form ID in Electron `userData`.
- Operator history is persisted separately in `operation-log.json` under the same `userData` directory.
- `npm run gas:open` may not be available in every installed `clasp` version; if that command fails, open the Apps Script project manually in the browser.
