import { describe, expect, it, vi } from "vitest";

import type { GenerationTransport } from "../../src/domain/generation/service.js";
import {
  generateNewForm,
  isSuccessfulGeneration,
  rebuildExistingForm,
} from "../../src/domain/generation/service.js";
import type { GenerateFormRequest, GenerateFormResponse } from "../../src/shared/contracts/generation.js";
import type { FormSpec } from "../../src/shared/contracts/forms.js";

const formSpec: FormSpec = {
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
};

function makeTransport(): GenerationTransport {
  const execute = vi.fn<(request: GenerateFormRequest) => Promise<GenerateFormResponse>>(
    async (request) => ({
      ok: true,
      result: {
        status: "success",
        formId: request.existingFormId ?? "new-form-id",
        editUrl: "https://example.com/edit",
        responderUrl: "https://example.com/respond",
        warnings: [],
        summary: `Completed ${request.operation}.`,
      },
    }),
  );

  return { execute };
}

describe("generation service", () => {
  it("dispatches create requests through the transport", async () => {
    const transport = makeTransport();

    const result = await generateNewForm(formSpec, transport);

    expect(transport.execute).toHaveBeenCalledWith({
      operation: "create",
      formSpec,
    });
    expect(result.ok).toBe(true);
  });

  it("dispatches rebuild requests with a trimmed form ID", async () => {
    const transport = makeTransport();

    const result = await rebuildExistingForm(formSpec, "  form-123  ", transport);

    expect(transport.execute).toHaveBeenCalledWith({
      operation: "rebuild",
      formSpec,
      existingFormId: "form-123",
    });
    expect(result.ok).toBe(true);
  });

  it("fails rebuild requests when the form ID is empty", async () => {
    const transport = makeTransport();

    const result = await rebuildExistingForm(formSpec, "   ", transport);

    expect(transport.execute).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      result: {
        status: "failure",
        warnings: [],
        summary: "Existing form ID is required for rebuild operations.",
      },
    });
  });

  it("treats success and partial success as successful generation states", () => {
    expect(
      isSuccessfulGeneration({
        status: "success",
        warnings: [],
        summary: "done",
      }),
    ).toBe(true);

    expect(
      isSuccessfulGeneration({
        status: "partial_success",
        warnings: [],
        summary: "done",
      }),
    ).toBe(true);

    expect(
      isSuccessfulGeneration({
        status: "failure",
        warnings: [],
        summary: "failed",
      }),
    ).toBe(false);
  });
});
