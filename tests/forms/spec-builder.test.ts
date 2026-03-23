import { describe, expect, it } from "vitest";

import { buildFormSpec } from "../../src/domain/forms/spec-builder.js";
import type { ValidatedQuestionRecord } from "../../src/domain/validation/types.js";

function makeRecord(overrides: Partial<ValidatedQuestionRecord> = {}): ValidatedQuestionRecord {
  return {
    rowNumber: 2,
    formTitle: "Customer Survey",
    formDescription: "Quarterly feedback",
    sectionTitle: "Profile",
    sectionDescription: "About the respondent",
    questionText: "What is your role?",
    questionDescription: "Pick the closest option",
    questionType: "single",
    options: ["Manager", "Developer"],
    required: true,
    ...overrides,
  };
}

describe("buildFormSpec", () => {
  it("builds an empty form spec for empty input", () => {
    const result = buildFormSpec([]);

    expect(result.formSpec).toEqual({
      title: "",
      description: "",
      sections: [],
    });
  });

  it("builds a form spec from validated records", () => {
    const result = buildFormSpec([makeRecord()]);

    expect(result.formSpec).toEqual({
      title: "Customer Survey",
      description: "Quarterly feedback",
      sections: [
        {
          title: "Profile",
          description: "About the respondent",
          questions: [
            {
              text: "What is your role?",
              description: "Pick the closest option",
              type: "single",
              options: ["Manager", "Developer"],
              required: true,
            },
          ],
        },
      ],
    });
  });

  it("groups identical section titles into one section", () => {
    const result = buildFormSpec([
      makeRecord({ rowNumber: 2, questionText: "Question A" }),
      makeRecord({ rowNumber: 3, questionText: "Question B" }),
    ]);

    expect(result.formSpec.sections).toHaveLength(1);
    expect(result.formSpec.sections[0]?.questions.map((question) => question.text)).toEqual([
      "Question A",
      "Question B",
    ]);
  });

  it("preserves section discovery order from CSV rows", () => {
    const result = buildFormSpec([
      makeRecord({ rowNumber: 2, sectionTitle: "Section B", sectionDescription: "Desc B" }),
      makeRecord({ rowNumber: 3, sectionTitle: "Section A", sectionDescription: "Desc A" }),
      makeRecord({ rowNumber: 4, sectionTitle: "Section B", sectionDescription: "Desc B", questionText: "Later" }),
    ]);

    expect(result.formSpec.sections.map((section) => section.title)).toEqual([
      "Section B",
      "Section A",
    ]);
    expect(result.formSpec.sections[0]?.questions.map((question) => question.text)).toEqual([
      "What is your role?",
      "Later",
    ]);
  });

  it("preserves question order within each section", () => {
    const result = buildFormSpec([
      makeRecord({ rowNumber: 2, questionText: "Q1" }),
      makeRecord({ rowNumber: 3, questionText: "Q2" }),
      makeRecord({ rowNumber: 4, sectionTitle: "Other", sectionDescription: "Other desc", questionText: "Q3" }),
      makeRecord({ rowNumber: 5, questionText: "Q4" }),
    ]);

    expect(result.formSpec.sections[0]?.questions.map((question) => question.text)).toEqual([
      "Q1",
      "Q2",
      "Q4",
    ]);
    expect(result.formSpec.sections[1]?.questions.map((question) => question.text)).toEqual([
      "Q3",
    ]);
  });
});
