import { afterEach, describe, expect, it } from "vitest";

import { appendOperationLog, readOperationLog } from "../../src/desktop/logging/operation-log.js";
import type { OperationLogEntry } from "../../src/shared/contracts/operation-log.js";

const tempPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import("node:fs/promises");
  await Promise.all(tempPaths.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

function makeEntry(overrides: Partial<OperationLogEntry> = {}): OperationLogEntry {
  return {
    id: "entry-1",
    timestamp: "2026-03-21T12:00:00.000Z",
    action: "validate",
    status: "success",
    summary: "Validated 1 row(s): 0 error(s), 0 warning(s).",
    ...overrides,
  };
}

describe("operation log persistence", () => {
  it("returns an empty list when the log file does not exist", async () => {
    const entries = await readOperationLog("missing-operation-log.json");
    expect(entries).toEqual([]);
  });

  it("keeps only the latest entry", async () => {
    const { mkdtemp } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const dir = await mkdtemp(join(tmpdir(), "el-forms-log-"));
    const filePath = join(dir, "operation-log.json");
    tempPaths.push(dir);

    await appendOperationLog(filePath, makeEntry({ id: "entry-1" }));
    const entries = await appendOperationLog(filePath, makeEntry({ id: "entry-2", action: "create" }));

    expect(entries.map((entry) => entry.id)).toEqual(["entry-2"]);
  });
});
