import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { loadCsvFile } from "../../src/domain/csv/loader.js";
import { parseCsvText } from "../../src/domain/csv/parser.js";

const tempPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import("node:fs/promises");

  await Promise.all(
    tempPaths.splice(0).map(async (path) => {
      await rm(path, { force: true, recursive: true });
    }),
  );
});

describe("parseCsvText", () => {
  it("parses valid CSV rows and normalizes values", () => {
    const result = parseCsvText(`form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
  Demo Form , Demo Description , Section A , Section Desc , Favorite color? , Help text , SINGLE , red ; blue ;  ; green , TRUE
`);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.records).toEqual([
      {
        rowNumber: 2,
        formTitle: "Demo Form",
        formDescription: "Demo Description",
        sectionTitle: "Section A",
        sectionDescription: "Section Desc",
        questionText: "Favorite color?",
        questionDescription: "Help text",
        questionType: "single",
        options: ["red", "blue", "green"],
        required: "true",
      },
    ]);
  });

  it("fails when the header order does not match the contract", () => {
    const result = parseCsvText(`form_description,form_title,section_title,section_description,question_text,question_description,question_type,options,required
Demo,Title,Section,Desc,Question,Help,single,a;b,true
`);

    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "header_mismatch",
          message:
            "CSV header must exactly match: form_title, form_description, section_title, section_description, question_text, question_description, question_type, options, required",
          rowNumber: 1,
        },
      ],
    });
  });

  it("supports quoted fields with commas and line breaks", () => {
    const result = parseCsvText(`form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
"Demo, Form","Line 1
Line 2",Section A,Desc,"Question, with comma",Help,multi,"One;Two;Three",false
`);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.records[0]).toMatchObject({
      formTitle: "Demo, Form",
      formDescription: "Line 1\nLine 2",
      questionText: "Question, with comma",
      questionType: "multi",
      options: ["One", "Two", "Three"],
      required: "false",
    });
  });

  it("fails on malformed row column count", () => {
    const result = parseCsvText(`form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
Demo,Desc,Section,Section Desc,Question,Help,single,One;Two
`);

    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "column_count_mismatch",
          message: "CSV row 2 must have exactly 9 columns, received 8.",
          rowNumber: 2,
        },
      ],
    });
  });

  it("fails on unterminated quoted fields", () => {
    const result = parseCsvText(`form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
"Demo, Form,Desc,Section,Section Desc,Question,Help,single,One;Two,true
`);

    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "unterminated_quote",
          message: "CSV parsing failed because a quoted field is not closed.",
        },
      ],
    });
  });
});

describe("loadCsvFile", () => {
  it("returns a typed issue when the source file cannot be read", async () => {
    const result = await loadCsvFile("missing-file.csv");

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }

    expect(result.issues[0]?.code).toBe("file_read_error");
  });

  it("loads and parses a CSV file from disk", async () => {
    const directory = await mkdtemp(join(tmpdir(), "el-forms-"));
    tempPaths.push(directory);
    const filePath = join(directory, "questions.csv");

    await writeFile(
      filePath,
      `form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
Demo,Desc,Section,Section Desc,Question,Help,single,One;Two,true
`,
      "utf8",
    );

    const result = await loadCsvFile(filePath);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.sourcePath).toBe(filePath);
    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.questionType).toBe("single");
  });
});
