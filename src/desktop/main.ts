import { app, BrowserWindow, ipcMain } from "electron";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { appendOperationLog, readOperationLog } from "./logging/operation-log.js";
import { readDesktopSettings, writeDesktopSettings } from "./settings/store.js";
import type { DesktopSettings } from "../shared/contracts/desktop-settings.js";
import type { OperationLogEntry } from "../shared/contracts/operation-log.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));

function getOperationLogPath(): string {
  return join(app.getPath("userData"), "operation-log.json");
}

function getDesktopSettingsPath(): string {
  return join(app.getPath("userData"), "desktop-settings.json");
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1180,
    height: 840,
    minWidth: 980,
    minHeight: 720,
    webPreferences: {
      preload: join(currentDirectory, "..", "preload", "index.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  void window.loadFile(join(currentDirectory, "..", "renderer", "index.html"));
}

export function bootstrapDesktopApp(): void {
  app.whenReady().then(() => {
    ipcMain.handle("app:get-version", () => app.getVersion());
    ipcMain.handle("operation-log:list", () => readOperationLog(getOperationLogPath()));
    ipcMain.handle("operation-log:append", (_event, entry: OperationLogEntry) =>
      appendOperationLog(getOperationLogPath(), entry),
    );
    ipcMain.handle("desktop-settings:get", () => readDesktopSettings(getDesktopSettingsPath()));
    ipcMain.handle("desktop-settings:set", (_event, settings: DesktopSettings) =>
      writeDesktopSettings(getDesktopSettingsPath(), settings),
    );

    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}

bootstrapDesktopApp();
