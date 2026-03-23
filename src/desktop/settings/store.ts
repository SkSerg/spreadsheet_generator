import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import {
  DEFAULT_DESKTOP_SETTINGS,
  type DesktopSettings,
} from "../../shared/contracts/desktop-settings.js";

async function ensureDirectoryExists(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}

export async function readDesktopSettings(filePath: string): Promise<DesktopSettings> {
  try {
    const content = await readFile(filePath, "utf8");
    const parsed = JSON.parse(content) as Partial<DesktopSettings>;

    return {
      gasWebAppUrl: typeof parsed.gasWebAppUrl === "string" ? parsed.gasWebAppUrl : DEFAULT_DESKTOP_SETTINGS.gasWebAppUrl,
      existingFormId: typeof parsed.existingFormId === "string" ? parsed.existingFormId : DEFAULT_DESKTOP_SETTINGS.existingFormId,
    };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? (error as { code?: string }).code : undefined;
    if (code === "ENOENT") {
      return { ...DEFAULT_DESKTOP_SETTINGS };
    }

    throw error;
  }
}

export async function writeDesktopSettings(
  filePath: string,
  settings: DesktopSettings,
): Promise<DesktopSettings> {
  await ensureDirectoryExists(filePath);
  await writeFile(filePath, JSON.stringify(settings, null, 2), "utf8");
  return settings;
}
