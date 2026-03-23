export type CsvHeader =
  | "form_title"
  | "form_description"
  | "section_title"
  | "section_description"
  | "question_text"
  | "question_description"
  | "question_type"
  | "options"
  | "required";

export type RawCsvRow = {
  form_title: string;
  form_description: string;
  section_title: string;
  section_description: string;
  question_text: string;
  question_description: string;
  question_type: string;
  options: string;
  required: string;
};

export type NormalizedCsvRecord = {
  rowNumber: number;
  formTitle: string;
  formDescription: string;
  sectionTitle: string;
  sectionDescription: string;
  questionText: string;
  questionDescription: string;
  questionType: string;
  options: string[];
  required: string;
};

export type CsvParseIssue = {
  code:
    | "empty_input"
    | "file_read_error"
    | "header_mismatch"
    | "column_count_mismatch"
    | "unterminated_quote";
  message: string;
  rowNumber?: number;
};

export type CsvParseSuccess = {
  ok: true;
  headers: CsvHeader[];
  records: NormalizedCsvRecord[];
};

export type CsvParseFailure = {
  ok: false;
  issues: CsvParseIssue[];
};

export type CsvParseResult = CsvParseSuccess | CsvParseFailure;

export type CsvFileLoadResult =
  | ({
      ok: true;
      sourcePath: string;
    } & CsvParseSuccess)
  | ({
      ok: false;
      sourcePath: string;
    } & CsvParseFailure);

export type CsvRecordFieldMap = {
  [Key in CsvHeader]: string;
};
