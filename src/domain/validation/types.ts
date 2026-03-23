import type { QuestionType } from "../../shared/contracts/forms.js";
import type { NormalizedCsvRecord } from "../csv/types.js";

export const LONG_QUESTION_THRESHOLD = 160;

export type ValidationSeverity = "error" | "warning";

export type ValidationIssueCode =
  | "empty_form_title"
  | "inconsistent_form_title"
  | "empty_section_title"
  | "empty_question_text"
  | "invalid_question_type"
  | "empty_options"
  | "invalid_required"
  | "duplicate_options"
  | "manual_other_option"
  | "inconsistent_section_description"
  | "question_text_too_long";

export type ValidationIssue = {
  severity: ValidationSeverity;
  code: ValidationIssueCode;
  message: string;
  rowNumber?: number;
  field?: keyof NormalizedCsvRecord;
  sectionTitle?: string;
};

export type ValidationSummary = {
  rowCount: number;
  errorCount: number;
  warningCount: number;
  message: string;
};

export type ValidatedQuestionRecord = {
  rowNumber: number;
  formTitle: string;
  formDescription: string;
  sectionTitle: string;
  sectionDescription: string;
  questionText: string;
  questionDescription: string;
  questionType: QuestionType;
  options: string[];
  required: boolean;
};

export type ValidationReport = {
  isValid: boolean;
  issues: ValidationIssue[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: ValidationSummary;
};

export type ValidationSuccess = {
  ok: true;
  report: ValidationReport;
  records: ValidatedQuestionRecord[];
};

export type ValidationFailure = {
  ok: false;
  report: ValidationReport;
};

export type ValidationResult = ValidationSuccess | ValidationFailure;
