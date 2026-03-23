import type { CsvHeader } from "./types.js";

export const CSV_HEADERS: CsvHeader[] = [
  "form_title",
  "form_description",
  "section_title",
  "section_description",
  "question_text",
  "question_description",
  "question_type",
  "options",
  "required",
];

export const CSV_DELIMITER = ",";
export const OPTIONS_DELIMITER = ";";
