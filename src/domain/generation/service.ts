import type { GenerationResult } from "../../shared/contracts/forms.js";
import type { GenerateFormRequest, GenerateFormResponse } from "../../shared/contracts/generation.js";

export type GenerationTransport = {
  execute(request: GenerateFormRequest): Promise<GenerateFormResponse>;
};

function makeFailure(summary: string): GenerateFormResponse {
  return {
    ok: false,
    result: {
      status: "failure",
      warnings: [],
      summary,
    },
  };
}

export async function generateNewForm(
  formSpec: GenerateFormRequest["formSpec"],
  transport: GenerationTransport,
): Promise<GenerateFormResponse> {
  return transport.execute({
    operation: "create",
    formSpec,
  });
}

export async function rebuildExistingForm(
  formSpec: GenerateFormRequest["formSpec"],
  existingFormId: string,
  transport: GenerationTransport,
): Promise<GenerateFormResponse> {
  const normalizedFormId = existingFormId.trim();

  if (normalizedFormId.length === 0) {
    return makeFailure("Existing form ID is required for rebuild operations.");
  }

  return transport.execute({
    operation: "rebuild",
    formSpec,
    existingFormId: normalizedFormId,
  });
}

export function isSuccessfulGeneration(result: GenerationResult): boolean {
  return result.status === "success" || result.status === "partial_success";
}
