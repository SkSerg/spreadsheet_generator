import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { OperationLogEntry } from "../../shared/contracts/operation-log.js";

const MAX_LOG_ENTRIES = 1;

async function ensureDirectoryExists(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}

export async function readOperationLog(filePath: string): Promise<OperationLogEntry[]> {
  try {
    const content = await readFile(filePath, "utf8");
    const parsed = JSON.parse(content) as OperationLogEntry[];
    if (!Array.isArray(parsed)) {
      return [];
    }

    const normalizedEntries = parsed.slice(0, MAX_LOG_ENTRIES);
    if (parsed.length !== normalizedEntries.length) {
      await ensureDirectoryExists(filePath);
      await writeFile(filePath, JSON.stringify(normalizedEntries, null, 2), "utf8");
    }

    return normalizedEntries;
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? (error as { code?: string }).code : undefined;
    if (code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

export async function appendOperationLog(
  filePath: string,
  entry: OperationLogEntry,
): Promise<OperationLogEntry[]> {
  const currentEntries = await readOperationLog(filePath);
  const nextEntries = [entry, ...currentEntries].slice(0, MAX_LOG_ENTRIES);

  await ensureDirectoryExists(filePath);
  await writeFile(filePath, JSON.stringify(nextEntries, null, 2), "utf8");

  return nextEntries;
}
