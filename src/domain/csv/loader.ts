import { readFile } from "node:fs/promises";

import { parseCsvText } from "./parser.js";
import type { CsvFileLoadResult } from "./types.js";

export async function loadCsvFile(sourcePath: string): Promise<CsvFileLoadResult> {
  try {
    const text = await readFile(sourcePath, "utf8");
    const parsed = parseCsvText(text);

    return {
      sourcePath,
      ...parsed,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown file read error.";

    return {
      ok: false,
      sourcePath,
      issues: [
        {
          code: "file_read_error",
          message: `Failed to read CSV file: ${message}`,
        },
      ],
    };
  }
}
