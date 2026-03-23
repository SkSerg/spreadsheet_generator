import { CSV_DELIMITER, CSV_HEADERS, OPTIONS_DELIMITER } from "./schema.js";
import type {
  CsvHeader,
  CsvParseFailure,
  CsvParseIssue,
  CsvParseResult,
  CsvParseSuccess,
  CsvRecordFieldMap,
  NormalizedCsvRecord,
  RawCsvRow,
} from "./types.js";

function makeFailure(...issues: CsvParseIssue[]): CsvParseFailure {
  return {
    ok: false,
    issues,
  };
}

function makeSuccess(records: NormalizedCsvRecord[]): CsvParseSuccess {
  return {
    ok: true,
    headers: CSV_HEADERS,
    records,
  };
}

function normalizeCell(value: string): string {
  return value.trim();
}

function normalizeQuestionType(value: string): string {
  return normalizeCell(value).toLowerCase();
}

function normalizeRequired(value: string): string {
  return normalizeCell(value).toLowerCase();
}

function normalizeOptions(value: string): string[] {
  return normalizeCell(value)
    .split(OPTIONS_DELIMITER)
    .map((option) => option.trim())
    .filter((option) => option.length > 0);
}

function mapRowToRecord(rawRow: RawCsvRow, rowNumber: number): NormalizedCsvRecord {
  return {
    rowNumber,
    formTitle: normalizeCell(rawRow.form_title),
    formDescription: normalizeCell(rawRow.form_description),
    sectionTitle: normalizeCell(rawRow.section_title),
    sectionDescription: normalizeCell(rawRow.section_description),
    questionText: normalizeCell(rawRow.question_text),
    questionDescription: normalizeCell(rawRow.question_description),
    questionType: normalizeQuestionType(rawRow.question_type),
    options: normalizeOptions(rawRow.options),
    required: normalizeRequired(rawRow.required),
  };
}

function mapFieldsToRawRow(fields: string[]): RawCsvRow {
  const mapped = CSV_HEADERS.reduce<CsvRecordFieldMap>((record, header, index) => {
    record[header] = fields[index] ?? "";
    return record;
  }, {} as CsvRecordFieldMap);

  return mapped as RawCsvRow;
}

function hasExpectedHeaders(headers: string[]): headers is CsvHeader[] {
  return (
    headers.length === CSV_HEADERS.length &&
    headers.every((header, index) => header === CSV_HEADERS[index])
  );
}

type TokenizedCsv =
  | {
      ok: true;
      rows: string[][];
    }
  | CsvParseFailure;

function tokenizeCsv(text: string): TokenizedCsv {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const nextChar = text[index + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        index += 1;
        continue;
      }

      insideQuotes = !insideQuotes;
      continue;
    }

    if (!insideQuotes && char === CSV_DELIMITER) {
      currentRow.push(currentField);
      currentField = "";
      continue;
    }

    if (!insideQuotes && char === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      continue;
    }

    if (!insideQuotes && char === "\r") {
      continue;
    }

    currentField += char;
  }

  if (insideQuotes) {
    return makeFailure({
      code: "unterminated_quote",
      message: "CSV parsing failed because a quoted field is not closed.",
    });
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return {
    ok: true,
    rows,
  };
}

export function parseCsvText(text: string): CsvParseResult {
  const trimmedText = text.trim();

  if (trimmedText.length === 0) {
    return makeFailure({
      code: "empty_input",
      message: "CSV input is empty.",
    });
  }

  const tokenized = tokenizeCsv(text);
  if (!tokenized.ok) {
    return tokenized;
  }

  const [rawHeaderRow, ...rawDataRows] = tokenized.rows;
  const normalizedHeaderRow = rawHeaderRow.map((cell) => normalizeCell(cell));

  if (!hasExpectedHeaders(normalizedHeaderRow)) {
    return makeFailure({
      code: "header_mismatch",
      message: `CSV header must exactly match: ${CSV_HEADERS.join(", ")}`,
      rowNumber: 1,
    });
  }

  const records: NormalizedCsvRecord[] = [];

  for (let index = 0; index < rawDataRows.length; index += 1) {
    const rawDataRow = rawDataRows[index];
    const rowNumber = index + 2;

    if (rawDataRow.length === 1 && normalizeCell(rawDataRow[0] ?? "") === "") {
      continue;
    }

    if (rawDataRow.length !== CSV_HEADERS.length) {
      return makeFailure({
        code: "column_count_mismatch",
        message: `CSV row ${rowNumber} must have exactly ${CSV_HEADERS.length} columns, received ${rawDataRow.length}.`,
        rowNumber,
      });
    }

    records.push(mapRowToRecord(mapFieldsToRawRow(rawDataRow), rowNumber));
  }

  return makeSuccess(records);
}
