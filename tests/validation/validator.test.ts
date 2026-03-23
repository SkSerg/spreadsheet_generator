import { describe, expect, it } from "vitest";

import type { NormalizedCsvRecord } from "../../src/domain/csv/types.js";
import { LONG_QUESTION_THRESHOLD } from "../../src/domain/validation/types.js";
import { validateRecords } from "../../src/domain/validation/validator.js";

function makeRecord(overrides: Partial<NormalizedCsvRecord> = {}): NormalizedCsvRecord {
  return {
    rowNumber: 2,
    formTitle: "Demo Form",
    formDescription: "Demo Description",
    sectionTitle: "Section A",
    sectionDescription: "Section Description",
    questionText: "Favorite color?",
    questionDescription: "Help text",
    questionType: "single",
    options: ["Red", "Blue"],
    required: "true",
    ...overrides,
  };
}

describe("validateRecords", () => {
  it("returns validated records for valid input", () => {
    const result = validateRecords([makeRecord()]);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.report.isValid).toBe(true);
    expect(result.report.summary.message).toBe("Validated 1 row(s): 0 error(s), 0 warning(s).");
    expect(result.records).toEqual([
      {
        rowNumber: 2,
        formTitle: "Demo Form",
        formDescription: "Demo Description",
        sectionTitle: "Section A",
        sectionDescription: "Section Description",
        questionText: "Favorite color?",
        questionDescription: "Help text",
        questionType: "single",
        options: ["Red", "Blue"],
        required: true,
      },
    ]);
  });

  it("blocks invalid required fields and unsupported question types", () => {
    const result = validateRecords([
      makeRecord({ questionType: "dropdown", required: "yes" }),
    ]);

    expect(result.ok).toBe(false);
    expect(result.report.errors.map((issue) => issue.code)).toEqual([
      "invalid_question_type",
      "invalid_required",
    ]);
  });

  it("blocks empty required fields", () => {
    const result = validateRecords([
      makeRecord({ formTitle: "", sectionTitle: "", questionText: "", options: [] }),
    ]);

    expect(result.ok).toBe(false);
    expect(result.report.errors.map((issue) => issue.code)).toEqual([
      "empty_form_title",
      "empty_section_title",
      "empty_question_text",
      "empty_options",
    ]);
  });

  it("blocks inconsistent form titles across rows", () => {
    const result = validateRecords([
      makeRecord({ rowNumber: 2, formTitle: "Form A" }),
      makeRecord({ rowNumber: 3, formTitle: "Form B" }),
    ]);

    expect(result.ok).toBe(false);
    expect(result.report.errors.map((issue) => issue.code)).toContain("inconsistent_form_title");
  });

  it("warns on duplicate options and long question text", () => {
    const result = validateRecords([
      makeRecord({
        options: ["Red", "Blue", "red"],
        questionText: "Q".repeat(LONG_QUESTION_THRESHOLD + 1),
      }),
    ]);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.report.warnings.map((issue) => issue.code)).toEqual([
      "duplicate_options",
      "question_text_too_long",
    ]);
  });

  it("warns on manual Other and removes it from validated records", () => {
    const result = validateRecords([
      makeRecord({ options: ["Red", "Other", "Blue"] }),
    ]);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.report.warnings.map((issue) => issue.code)).toEqual(["manual_other_option"]);
    expect(result.records[0]?.options).toEqual(["Red", "Blue"]);
  });

  it("warns on inconsistent section descriptions within the same section", () => {
    const result = validateRecords([
      makeRecord({ rowNumber: 2, sectionTitle: "Section A", sectionDescription: "Desc A" }),
      makeRecord({ rowNumber: 3, sectionTitle: "Section A", sectionDescription: "Desc B" }),
    ]);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.report.warnings.map((issue) => issue.code)).toContain(
      "inconsistent_section_description",
    );
  });
});
