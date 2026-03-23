# CSV Format Specification

This document describes the exact CSV format accepted by the desktop application.

## Required File Shape

- The file must be a plain `.csv` file.
- The first row must be the header row.
- The header names and their order must match exactly.
- The parser rejects incorrect column order immediately.

## Exact Header Row

Use this header row exactly:

```text
form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
```

## Column Meaning

| Column | Required | Meaning |
| --- | --- | --- |
| `form_title` | yes | Google Form title. All rows in one file must use the same value. |
| `form_description` | no | Description shown at the form level. |
| `section_title` | yes | Logical section title. Rows with the same section title are grouped together. |
| `section_description` | no | Description for the section. |
| `question_text` | yes | Visible question text. |
| `question_description` | no | Help text shown under the question. |
| `question_type` | yes | Must be either `single` or `multi`. |
| `options` | yes | Answer options separated with semicolons `;`. |
| `required` | yes | Must be `true` or `false`. |

## Allowed Values

### `question_type`

Allowed values:

- `single` for one choice
- `multi` for multiple choice

Any other value is invalid.

### `required`

Allowed values:

- `true`
- `false`

Any other value is invalid.

### `options`

- Separate options with semicolons.
- Example: `Yes;No;Not sure`
- Do not leave the field empty.
- Duplicate options are allowed at parse time but will produce a validation warning later.
- Manual `Other` values should not be included in the CSV. They are removed during validation by the current project rules.

## Row Rules

- One CSV row represents one question.
- Row order is preserved.
- Question order inside each section follows the row order in the file.
- All rows that belong to the same form must share the same `form_title`.
- Empty required fields will fail validation.

## Quoting Rules

Standard CSV quoting is supported.

Use quotes when a field contains:

- commas
- line breaks
- double quotes

Example:

```text
"Question with, comma","Description with ""quotes"""
```

## Minimal Valid Example

```csv
form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
El Forms Smoke Test,Generated during integration smoke test,Respondent Profile,Basic respondent metadata,What is your role?,Select the closest option,single,Manager;Developer;Designer,true
El Forms Smoke Test,Generated during integration smoke test,Respondent Profile,Basic respondent metadata,Which tools do you use most often?,Select all that apply,multi,Google Forms;Sheets;Docs,false
El Forms Smoke Test,Generated during integration smoke test,Workflow Feedback,Questions about the current process,How clear was the CSV workflow?,Choose one,single,Very clear;Acceptable;Confusing,true
```

The same example is also available as:

- `examples/smoke-test.csv`

## Common Mistakes

- using `.xlsx` instead of `.csv`
- changing the header order
- using `yes/no` instead of `true/false`
- using `radio`, `checkbox`, or other values instead of `single/multi`
- separating options with commas instead of semicolons
- mixing different `form_title` values in one file
- leaving `options` empty

## Recommended Workflow

1. Start from `examples/smoke-test.csv`.
2. Replace the sample values with your real form content.
3. Keep the header row unchanged.
4. Save the file as UTF-8 CSV.
5. Load it into the desktop app and run `Validate` before generation.
