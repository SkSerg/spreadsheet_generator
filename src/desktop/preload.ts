import { contextBridge, ipcRenderer } from "electron";

import type { DesktopSettings } from "../shared/contracts/desktop-settings.js";
import type { OperationLogEntry } from "../shared/contracts/operation-log.js";

export type DesktopBridge = {
  getAppVersion(): Promise<string>;
  getDesktopSettings(): Promise<DesktopSettings>;
  setDesktopSettings(settings: DesktopSettings): Promise<DesktopSettings>;
  listOperationLog(): Promise<OperationLogEntry[]>;
  appendOperationLog(entry: OperationLogEntry): Promise<OperationLogEntry[]>;
};

const desktopBridge: DesktopBridge = {
  getAppVersion(): Promise<string> {
    return ipcRenderer.invoke("app:get-version");
  },
  getDesktopSettings(): Promise<DesktopSettings> {
    return ipcRenderer.invoke("desktop-settings:get");
  },
  setDesktopSettings(settings: DesktopSettings): Promise<DesktopSettings> {
    return ipcRenderer.invoke("desktop-settings:set", settings);
  },
  listOperationLog(): Promise<OperationLogEntry[]> {
    return ipcRenderer.invoke("operation-log:list");
  },
  appendOperationLog(entry: OperationLogEntry): Promise<OperationLogEntry[]> {
    return ipcRenderer.invoke("operation-log:append", entry);
  },
};

contextBridge.exposeInMainWorld("desktopBridge", desktopBridge);
