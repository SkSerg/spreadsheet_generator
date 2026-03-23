import type { ValidationReport, ValidatedQuestionRecord } from "../../../domain/validation/index.js";
import type { BuildFormSpecResult } from "../../../domain/forms/index.js";
import type { GenerateFormResponse } from "../../../shared/contracts/generation.js";

export type UiIssue = {
  severity: "error" | "warning";
  code: string;
  message: string;
  rowNumber?: number;
  sectionTitle?: string;
};

export type UiValidationReport = {
  isValid: boolean;
  issues: UiIssue[];
  errors: UiIssue[];
  warnings: UiIssue[];
  summary: {
    rowCount: number;
    errorCount: number;
    warningCount: number;
    message: string;
  };
};

export type ValidationPipelineSuccess = {
  ok: true;
  report: UiValidationReport;
  validatedRecords: ValidatedQuestionRecord[];
  build: BuildFormSpecResult;
};

export type ValidationPipelineFailure = {
  ok: false;
  report: UiValidationReport;
};

export type ValidationPipelineResult = ValidationPipelineSuccess | ValidationPipelineFailure;

export type RunGenerationParams = {
  csvText: string;
  gasWebAppUrl: string;
  operation: "create" | "rebuild";
  existingFormId?: string;
};

export type RunGenerationSuccess = {
  ok: true;
  validation: UiValidationReport;
  generation: GenerateFormResponse;
};

export type RunGenerationFailure = {
  ok: false;
  validation?: UiValidationReport;
  generation?: GenerateFormResponse;
  issues: UiIssue[];
  summary: string;
};

export type RunGenerationResult = RunGenerationSuccess | RunGenerationFailure;

export function fromValidationReport(report: ValidationReport): UiValidationReport {
  return {
    isValid: report.isValid,
    issues: report.issues.map((issue) => ({
      severity: issue.severity,
      code: issue.code,
      message: issue.message,
      rowNumber: issue.rowNumber,
      sectionTitle: issue.sectionTitle,
    })),
    errors: report.errors.map((issue) => ({
      severity: issue.severity,
      code: issue.code,
      message: issue.message,
      rowNumber: issue.rowNumber,
      sectionTitle: issue.sectionTitle,
    })),
    warnings: report.warnings.map((issue) => ({
      severity: issue.severity,
      code: issue.code,
      message: issue.message,
      rowNumber: issue.rowNumber,
      sectionTitle: issue.sectionTitle,
    })),
    summary: report.summary,
  };
}
