import type { QuestionType } from "../../shared/contracts/forms.js";
import type { NormalizedCsvRecord } from "../csv/types.js";
import {
  LONG_QUESTION_THRESHOLD,
  type ValidationIssue,
  type ValidationIssueCode,
  type ValidationReport,
  type ValidationResult,
  type ValidatedQuestionRecord,
} from "./types.js";

function makeIssue(
  severity: ValidationIssue["severity"],
  code: ValidationIssueCode,
  message: string,
  extras: Omit<ValidationIssue, "severity" | "code" | "message"> = {},
): ValidationIssue {
  return {
    severity,
    code,
    message,
    ...extras,
  };
}

function normalizeOptionForComparison(option: string): string {
  return option.trim().toLocaleLowerCase();
}

function buildSummary(rowCount: number, issues: ValidationIssue[]): ValidationReport["summary"] {
  const errorCount = issues.filter((issue) => issue.severity === "error").length;
  const warningCount = issues.filter((issue) => issue.severity === "warning").length;
  const message = `Validated ${rowCount} row(s): ${errorCount} error(s), ${warningCount} warning(s).`;

  return {
    rowCount,
    errorCount,
    warningCount,
    message,
  };
}

function toReport(rowCount: number, issues: ValidationIssue[]): ValidationReport {
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  return {
    isValid: errors.length === 0,
    issues,
    errors,
    warnings,
    summary: buildSummary(rowCount, issues),
  };
}

function validateRow(record: NormalizedCsvRecord, issues: ValidationIssue[]): void {
  if (record.formTitle.length === 0) {
    issues.push(
      makeIssue("error", "empty_form_title", "`form_title` must not be empty.", {
        rowNumber: record.rowNumber,
        field: "formTitle",
      }),
    );
  }

  if (record.sectionTitle.length === 0) {
    issues.push(
      makeIssue("error", "empty_section_title", "`section_title` must not be empty.", {
        rowNumber: record.rowNumber,
        field: "sectionTitle",
      }),
    );
  }

  if (record.questionText.length === 0) {
    issues.push(
      makeIssue("error", "empty_question_text", "`question_text` must not be empty.", {
        rowNumber: record.rowNumber,
        field: "questionText",
      }),
    );
  }

  if (record.questionType !== "single" && record.questionType !== "multi") {
    issues.push(
      makeIssue(
        "error",
        "invalid_question_type",
        "`question_type` must be either `single` or `multi`.",
        {
          rowNumber: record.rowNumber,
          field: "questionType",
        },
      ),
    );
  }

  if (record.options.length === 0) {
    issues.push(
      makeIssue("error", "empty_options", "`options` must contain at least one option.", {
        rowNumber: record.rowNumber,
        field: "options",
      }),
    );
  }

  if (record.required !== "true" && record.required !== "false") {
    issues.push(
      makeIssue("error", "invalid_required", "`required` must be either `true` or `false`.", {
        rowNumber: record.rowNumber,
        field: "required",
      }),
    );
  }

  const duplicateOptionSet = new Set<string>();
  const seenOptionSet = new Set<string>();
  let includesManualOther = false;

  for (const option of record.options) {
    const normalized = normalizeOptionForComparison(option);

    if (normalized === "other") {
      includesManualOther = true;
      continue;
    }

    if (seenOptionSet.has(normalized)) {
      duplicateOptionSet.add(normalized);
      continue;
    }

    seenOptionSet.add(normalized);
  }

  if (duplicateOptionSet.size > 0) {
    issues.push(
      makeIssue(
        "warning",
        "duplicate_options",
        "Answer options contain duplicates after normalization.",
        {
          rowNumber: record.rowNumber,
          field: "options",
        },
      ),
    );
  }

  if (includesManualOther) {
    issues.push(
      makeIssue(
        "warning",
        "manual_other_option",
        "`Other` was provided manually in `options` and will be removed during validation.",
        {
          rowNumber: record.rowNumber,
          field: "options",
        },
      ),
    );
  }

  if (record.questionText.length > LONG_QUESTION_THRESHOLD) {
    issues.push(
      makeIssue(
        "warning",
        "question_text_too_long",
        `Question text is longer than ${LONG_QUESTION_THRESHOLD} characters.`,
        {
          rowNumber: record.rowNumber,
          field: "questionText",
        },
      ),
    );
  }
}

function validateCrossRecordRules(records: NormalizedCsvRecord[], issues: ValidationIssue[]): void {
  const nonEmptyFormTitles = [...new Set(records.map((record) => record.formTitle).filter(Boolean))];

  if (nonEmptyFormTitles.length > 1) {
    issues.push(
      makeIssue(
        "error",
        "inconsistent_form_title",
        "All rows must use the same non-empty `form_title`.",
      ),
    );
  }

  const sectionDescriptions = new Map<string, Set<string>>();

  for (const record of records) {
    if (record.sectionTitle.length === 0 || record.sectionDescription.length === 0) {
      continue;
    }

    const descriptions = sectionDescriptions.get(record.sectionTitle) ?? new Set<string>();
    descriptions.add(record.sectionDescription);
    sectionDescriptions.set(record.sectionTitle, descriptions);
  }

  for (const [sectionTitle, descriptions] of sectionDescriptions.entries()) {
    if (descriptions.size > 1) {
      issues.push(
        makeIssue(
          "warning",
          "inconsistent_section_description",
          `Section \`${sectionTitle}\` has inconsistent non-empty descriptions across rows.`,
          {
            sectionTitle,
          },
        ),
      );
    }
  }
}

function sanitizeRecord(record: NormalizedCsvRecord): ValidatedQuestionRecord {
  const sanitizedOptions = record.options.filter(
    (option) => normalizeOptionForComparison(option) !== "other",
  );

  return {
    rowNumber: record.rowNumber,
    formTitle: record.formTitle,
    formDescription: record.formDescription,
    sectionTitle: record.sectionTitle,
    sectionDescription: record.sectionDescription,
    questionText: record.questionText,
    questionDescription: record.questionDescription,
    questionType: record.questionType as QuestionType,
    options: sanitizedOptions,
    required: record.required === "true",
  };
}

export function validateRecords(records: NormalizedCsvRecord[]): ValidationResult {
  const issues: ValidationIssue[] = [];

  for (const record of records) {
    validateRow(record, issues);
  }

  validateCrossRecordRules(records, issues);

  const report = toReport(records.length, issues);
  if (!report.isValid) {
    return {
      ok: false,
      report,
    };
  }

  return {
    ok: true,
    report,
    records: records.map(sanitizeRecord),
  };
}
