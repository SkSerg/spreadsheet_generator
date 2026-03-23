# First Deploy And Smoke Test

This runbook is for the first real end-to-end verification of the system against a deployed Google Apps Script Web App.

## Pre-Checks

1. Confirm `.clasp.json` exists locally in the repository root.
2. Confirm `.clasp.json` contains the correct Apps Script `scriptId`.
3. Confirm `clasp login` has already been completed for the target Google account.
4. Confirm the Apps Script API is enabled for the target Google account.
5. Confirm the target Google account can create and edit Google Forms.
6. Confirm the desktop app builds successfully with:

   ```powershell
   npm run build
   ```
7. Confirm your CSV file matches the required format described in `docs/integration/csv-format-specification.md`.

## Deploy The GAS Web App

1. Run:

   ```powershell
   npm run gas:push
   ```

2. Run:

   ```powershell
   npm run gas:deploy
   ```

3. In the Apps Script deployment flow, choose `Web app`.
4. Set `Execute as` to the Google account that will create and rebuild forms.
5. Set `Who has access` to a mode that permits the desktop app to call the endpoint.
6. Copy the resulting Web App URL ending in `/exec`.

## Verify The Deployment URL

1. Open the `.../exec` URL in a browser.
2. Confirm it returns a JSON success response from `doGet()`.
3. If it shows HTML or an authorization page, fix access settings before testing the desktop app.

## Start The Desktop App

1. Run:

   ```powershell
   npm run dev
   ```

2. Wait for the Electron window to open.
3. Paste the deployed Web App URL into `Google Apps Script Web App URL`.
4. Confirm the URL remains populated after a manual refresh or app restart.

## Smoke Test: Validate Only

1. Load `examples/smoke-test.csv` in the desktop UI.
2. Click `Validate`.
3. Confirm the validation panel reports zero blocking errors.
4. Confirm the operation log receives a `VALIDATE` entry.

## Smoke Test: Generate New Form

1. With `examples/smoke-test.csv` still loaded, click `Generate New Form`.
2. Confirm the generation panel shows `success` or `partial_success`.
3. Confirm `Form ID`, `Edit URL`, and `Responder URL` are visible.
4. Open the edit link and verify:
   - the form title is `El Forms Smoke Test`
   - there are two sections
   - `single` questions appear as single-choice items
   - `multi` questions appear as checkbox items
5. Confirm the operation log receives a `CREATE` entry.

## Smoke Test: Rebuild Existing Form

1. Copy the returned `Form ID` into `Existing form ID`.
2. Click `Rebuild Existing Form`.
3. Confirm the generation panel shows `success` or `partial_success` again.
4. Re-open the edit link and verify the structure still matches the CSV.
5. Confirm the operation log receives a `REBUILD` entry.

## Packaged App Check

1. Build the portable release:

   ```powershell
   npm run dist:win
   ```

2. Launch `release/El Forms-0.1.0-portable.exe`.
3. Repeat a short smoke test:
   - load `examples/smoke-test.csv`
   - paste the Web App URL
   - run `Validate`
   - run `Generate New Form`
4. Confirm the packaged app behaves the same as the dev build.

## Failure Checks

- If `Validate` fails, inspect the validation panel before touching GAS.
- If generation fails with an HTTP status, verify the Web App URL and deployment access settings.
- If the desktop app reports non-JSON content, the endpoint is returning HTML instead of the expected API response.
- If the Apps Script endpoint returns a runtime error, run `npm run gas:logs` or inspect execution logs in Apps Script.
- If the browser shows `Script function not found: doPost`, the deployed version is outdated.
- If rebuild fails, confirm the `Existing form ID` belongs to a form accessible by the deployment identity.

## Exit Criteria

The first deployment is considered successful when:

- the `/exec` URL returns JSON in the browser
- validation succeeds for `examples/smoke-test.csv`
- a new Google Form is created from the desktop UI
- the returned links open correctly
- rebuild succeeds against the created form
- operation log entries are persisted and visible in the desktop UI
- the packaged desktop app can repeat the core flow
