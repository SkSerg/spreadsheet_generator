import type { DesktopBridge } from "../../preload.js";

declare global {
  interface Window {
    desktopBridge: DesktopBridge;
  }
}

export {};
