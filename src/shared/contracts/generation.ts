import type { FormSpec, GenerationResult } from "./forms.js";

export type GenerationOperation = "create" | "rebuild";

export type GenerateFormRequest = {
  operation: GenerationOperation;
  formSpec: FormSpec;
  existingFormId?: string;
};

export type GenerateFormSuccess = {
  ok: true;
  result: GenerationResult;
};

export type GenerateFormFailure = {
  ok: false;
  result: GenerationResult;
};

export type GenerateFormResponse = GenerateFormSuccess | GenerateFormFailure;
