import { buildFormSpec } from "../../../domain/forms/index.js";
import { parseCsvText } from "../../../domain/csv/parser.js";
import { validateRecords } from "../../../domain/validation/index.js";
import {
  generateNewForm,
  rebuildExistingForm,
  type GenerationTransport,
} from "../../../domain/generation/index.js";
import type { GenerateFormRequest, GenerateFormResponse } from "../../../shared/contracts/generation.js";
import {
  fromValidationReport,
  type RunGenerationParams,
  type RunGenerationResult,
  type UiIssue,
  type UiValidationReport,
  type ValidationPipelineResult,
} from "./types.js";

function parseFailureToReport(issues: UiIssue[]): UiValidationReport {
  return {
    isValid: false,
    issues,
    errors: issues,
    warnings: [],
    summary: {
      rowCount: 0,
      errorCount: issues.length,
      warningCount: 0,
      message: `Parsing failed with ${issues.length} error(s).`,
    },
  };
}

function makeGenerationFailure(summary: string, warnings: string[] = []): GenerateFormResponse {
  return {
    ok: false,
    result: {
      status: "failure",
      warnings,
      summary,
    },
  };
}

function normalizeResponsePreview(rawText: string): string | undefined {
  const preview = rawText
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 180);

  return preview.length > 0 ? preview : undefined;
}

function isGenerationResponse(value: unknown): value is GenerateFormResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<GenerateFormResponse> & { result?: { summary?: unknown; warnings?: unknown } };
  return typeof candidate.ok === "boolean"
    && typeof candidate.result === "object"
    && candidate.result !== null
    && typeof candidate.result.summary === "string"
    && Array.isArray(candidate.result.warnings);
}

export function runValidationPipeline(csvText: string): ValidationPipelineResult {
  const parsed = parseCsvText(csvText);
  if (!parsed.ok) {
    const issues: UiIssue[] = parsed.issues.map((issue) => ({
      severity: "error",
      code: issue.code,
      message: issue.message,
      rowNumber: issue.rowNumber,
    }));

    return {
      ok: false,
      report: parseFailureToReport(issues),
    };
  }

  const validated = validateRecords(parsed.records);
  const uiReport = fromValidationReport(validated.report);
  if (!validated.ok) {
    return {
      ok: false,
      report: uiReport,
    };
  }

  return {
    ok: true,
    report: uiReport,
    validatedRecords: validated.records,
    build: buildFormSpec(validated.records),
  };
}

export function createHttpGenerationTransport(gasWebAppUrl: string): GenerationTransport {
  const normalizedUrl = gasWebAppUrl.trim();

  return {
    async execute(request: GenerateFormRequest): Promise<GenerateFormResponse> {
      let response: Response;

      try {
        response = await fetch(normalizedUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
        });
      } catch (error) {
        const summary = error instanceof Error
          ? `Generation request could not reach Google Apps Script: ${error.message}`
          : "Generation request could not reach Google Apps Script.";
        return makeGenerationFailure(summary);
      }

      const rawText = await response.text();
      const preview = normalizeResponsePreview(rawText);

      if (!response.ok) {
        return makeGenerationFailure(
          `Generation request failed with HTTP ${response.status}.`,
          preview ? [`Endpoint response preview: ${preview}`] : [],
        );
      }

      if (rawText.trim().length === 0) {
        return makeGenerationFailure("Generation endpoint returned an empty response.");
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return makeGenerationFailure(
          "Generation endpoint returned non-JSON content. Confirm that the Web App URL points to the current /exec deployment and that the deployment access settings allow the desktop client.",
          preview ? [`Endpoint response preview: ${preview}`] : [],
        );
      }

      if (!isGenerationResponse(parsed)) {
        return makeGenerationFailure("Generation endpoint returned an unexpected payload shape.");
      }

      return parsed;
    },
  };
}

export async function runGenerationPipeline(
  params: RunGenerationParams,
  transportFactory: (gasWebAppUrl: string) => GenerationTransport = createHttpGenerationTransport,
): Promise<RunGenerationResult> {
  const validation = runValidationPipeline(params.csvText);
  if (!validation.ok) {
    return {
      ok: false,
      validation: validation.report,
      issues: validation.report.errors,
      summary: validation.report.summary.message,
    };
  }

  const normalizedUrl = params.gasWebAppUrl.trim();
  if (normalizedUrl.length === 0) {
    return {
      ok: false,
      validation: validation.report,
      issues: validation.report.errors,
      summary: "Google Apps Script Web App URL is required.",
    };
  }

  const transport = transportFactory(normalizedUrl);
  const formSpec = validation.build.formSpec;

  const generation =
    params.operation === "create"
      ? await generateNewForm(formSpec, transport)
      : await rebuildExistingForm(formSpec, params.existingFormId ?? "", transport);

  if (!generation.ok) {
    return {
      ok: false,
      validation: validation.report,
      generation,
      issues: validation.report.issues,
      summary: generation.result.summary,
    };
  }

  return {
    ok: true,
    validation: validation.report,
    generation,
  };
}
