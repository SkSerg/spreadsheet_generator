# El Forms

El Forms is a desktop utility that validates a fixed-format CSV file and then creates a new Google Form or rebuilds an existing Google Form through a deployed Google Apps Script Web App.

This README is the main user guide for the application. A user should be able to open this file and understand how to prepare the CSV, start the app, connect it to Google Apps Script, and use the main workflow.

## What The App Does

The application takes one CSV file and runs this flow:

1. parse the CSV
2. validate the structure and values
3. build an internal form specification
4. send that specification to a Google Apps Script Web App
5. create a new Google Form or rebuild an existing one

The desktop UI has three main actions:

- `Validate`
- `Generate New Form`
- `Rebuild Existing Form`

## What You Need Before Using It

You need:

- a Google account that can create and edit Google Forms
- a deployed Google Apps Script Web App URL ending in `/exec`
- a CSV file that matches the exact required format

If the Google Apps Script side is not deployed yet, see the advanced deployment guide:

- [google-apps-script-deployment.md](E:\Work\El_Forms\docs\integration\google-apps-script-deployment.md)

## Quick Start

If the Google Apps Script Web App is already deployed, the shortest path is:

1. install dependencies
2. start the desktop app
3. load a valid CSV file
4. paste the Google Apps Script Web App URL
5. click `Validate`
6. click `Generate New Form`
7. if needed, copy the returned `Form ID` and use `Rebuild Existing Form`

Commands:

```powershell
npm install
npm run dev
```

If you want a packaged desktop executable instead of `npm run dev`, build and run:

```powershell
npm run dist:win
```

The packaged application will be created here:

- [El Forms-0.1.0-portable.exe](E:\Work\El_Forms\release\El%20Forms-0.1.0-portable.exe)

## CSV File Format

The application accepts only a plain `.csv` file with the exact header row below.

### Exact Header Row

```text
form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
```

### Meaning Of The Columns

| Column | Required | Meaning |
| --- | --- | --- |
| `form_title` | yes | Title of the Google Form. All rows in one file must use the same title. |
| `form_description` | no | Description shown at the form level. |
| `section_title` | yes | Section name. Rows with the same section title are grouped together. |
| `section_description` | no | Section description. |
| `question_text` | yes | Visible question text. |
| `question_description` | no | Help text shown under the question. |
| `question_type` | yes | Must be `single` or `multi`. |
| `options` | yes | Answer choices separated by semicolons `;`. |
| `required` | yes | Must be `true` or `false`. |

### Allowed Values

`question_type`:

- `single` = one choice
- `multi` = multiple choice

`required`:

- `true`
- `false`

`options`:

- must not be empty
- use semicolons, not commas
- example: `Yes;No;Not sure`

### Minimal Valid Example

```csv
form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
El Forms Smoke Test,Generated during integration smoke test,Respondent Profile,Basic respondent metadata,What is your role?,Select the closest option,single,Manager;Developer;Designer,true
El Forms Smoke Test,Generated during integration smoke test,Respondent Profile,Basic respondent metadata,Which tools do you use most often?,Select all that apply,multi,Google Forms;Sheets;Docs,false
El Forms Smoke Test,Generated during integration smoke test,Workflow Feedback,Questions about the current process,How clear was the CSV workflow?,Choose one,single,Very clear;Acceptable;Confusing,true
```

You can start from the sample file here:

- [smoke-test.csv](E:\Work\El_Forms\examples\smoke-test.csv)

For the full CSV contract, examples, and common mistakes, see:

- [csv-format-specification.md](E:\Work\El_Forms\docs\integration\csv-format-specification.md)

## First-Time Setup For Google Apps Script

If you do not yet have a working Web App URL, do this once:

1. install `clasp`

   ```powershell
   npm install -g @google/clasp
   ```

2. log in

   ```powershell
   clasp login
   ```

3. create an Apps Script project or open an existing one
4. copy `.clasp.json.example` to `.clasp.json`
5. replace the placeholder `scriptId` with the real Apps Script `Script ID`
6. enable the Apps Script API in the Google account settings
7. push the GAS files

   ```powershell
   npm run gas:push
   ```

8. create a Web App deployment

   ```powershell
   npm run gas:deploy
   ```

9. in Apps Script, deploy as `Web app`
10. copy the `/exec` URL and use it in the desktop app

If the deployment flow is new to you, use the detailed guide:

- [google-apps-script-deployment.md](E:\Work\El_Forms\docs\integration\google-apps-script-deployment.md)

## How To Use The Application

### 1. Start The App

For development mode:

```powershell
npm run dev
```

For packaged mode:

- build with `npm run dist:win`
- run [El Forms-0.1.0-portable.exe](E:\Work\El_Forms\release\El%20Forms-0.1.0-portable.exe)

### 2. Load A CSV File

In the UI:

1. click `Choose CSV File`
2. select your `.csv` file
3. confirm the CSV text appears in the editor

You can also paste CSV text directly into the editor area.

### 3. Paste The Google Apps Script Web App URL

Paste the deployed `/exec` URL into:

- `Google Apps Script Web App URL`

The app stores this URL locally and restores it on the next start.

### 4. Validate The CSV

Click:

- `Validate`

Expected result:

- the validation panel shows whether the file is valid
- the operation log gets a `VALIDATE` entry
- if validation passes, the file is ready for generation

Use `Validate` first every time you change the CSV.

### 5. Create A New Google Form

If you want a completely new form, click:

- `Generate New Form`

Expected result:

- the generation panel shows `success` or `partial_success`
- the app returns:
  - `Form ID`
  - `Edit URL`
  - `Responder URL`
- the operation log gets a `CREATE` entry

### 6. Rebuild An Existing Google Form

If you already have a form and want to replace its structure with the current CSV:

1. paste the target `Form ID` into `Existing form ID`
2. click `Rebuild Existing Form`

Expected result:

- the existing form is cleared and rebuilt from the current CSV
- the generation panel shows `success` or `partial_success`
- the operation log gets a `REBUILD` entry

Use `Rebuild Existing Form` only when you intentionally want to overwrite the current form structure.

## Understanding The Main Buttons

### `Validate`

Use this when:

- you want to check the CSV before touching Google Forms
- you changed the file and want to confirm it is still valid

### `Generate New Form`

Use this when:

- you want a new separate Google Form
- you do not want to modify an existing form

### `Rebuild Existing Form`

Use this when:

- you already have a Google Form
- you want to replace its structure using the current CSV
- you are intentionally updating the same form instead of creating a new one

## Typical Daily Workflow

1. open the app
2. load the CSV file
3. confirm the Web App URL is present
4. click `Validate`
5. if validation passes, click `Generate New Form`
6. copy the returned links or form ID
7. if you later update the CSV and want to keep the same form, use `Rebuild Existing Form`

## Troubleshooting

### Validation fails

Check:

- the header row order
- `question_type` values
- `required` values
- semicolon-separated `options`
- that the file is really `.csv`, not `.xlsx`

### Generation returns HTTP 401 or HTML instead of JSON

Usually this means:

- the Web App URL is wrong
- the deployment is outdated
- the Apps Script deployment access settings are not correct

### Browser shows `Script function not found: doPost`

This means the deployed Apps Script version does not include the current `gas/Code.gs`.

Fix:

```powershell
npm run gas:push
npm run gas:deploy
```

Then use the new `/exec` URL.

### Rebuild fails

Check:

- the `Existing form ID` is correct
- the deployment identity has access to that form

## Built-In Persistence

The app stores locally:

- the last used Google Apps Script Web App URL
- the last used `Existing form ID`
- recent operation log entries

This means the operator does not need to re-enter them every time.

## Recommended Files To Know

If you only want the most important user-facing files, these are enough:

- [README.md](E:\Work\El_Forms\README.md)
- [smoke-test.csv](E:\Work\El_Forms\examples\smoke-test.csv)
- [csv-format-specification.md](E:\Work\El_Forms\docs\integration\csv-format-specification.md)
- [google-apps-script-deployment.md](E:\Work\El_Forms\docs\integration\google-apps-script-deployment.md)
- [first-deploy-and-smoke-test.md](E:\Work\El_Forms\docs\integration\first-deploy-and-smoke-test.md)
- [desktop-packaging.md](E:\Work\El_Forms\docs\integration\desktop-packaging.md)

## Repository Structure

For deeper technical navigation:

- [project_file_map.md](E:\Work\El_Forms\docs\project_file_map.md)
- [TASKS.md](E:\Work\El_Forms\tasks\TASKS.md)
