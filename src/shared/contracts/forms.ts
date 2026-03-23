export type QuestionType = "single" | "multi";

export type QuestionSpec = {
  text: string;
  description: string;
  type: QuestionType;
  options: string[];
  required: boolean;
};

export type SectionSpec = {
  title: string;
  description: string;
  questions: QuestionSpec[];
};

export type FormSpec = {
  title: string;
  description: string;
  sections: SectionSpec[];
};

export type GenerationStatus = "success" | "partial_success" | "failure";

export type GenerationResult = {
  status: GenerationStatus;
  formId?: string;
  editUrl?: string;
  responderUrl?: string;
  warnings: string[];
  summary: string;
};
