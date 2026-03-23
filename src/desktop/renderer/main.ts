import "./styles/app.css";

import type { DesktopSettings } from "../../shared/contracts/desktop-settings.js";
import type { GenerateFormResponse } from "../../shared/contracts/generation.js";
import type { OperationLogAction, OperationLogEntry, OperationLogStatus } from "../../shared/contracts/operation-log.js";
import type { UiIssue, UiValidationReport } from "./lib/types.js";
import {
  runGenerationPipeline,
  runValidationPipeline,
} from "./lib/pipeline.js";

type AppState = {
  appVersion: string;
  csvText: string;
  fileName: string;
  fileSizeBytes?: number;
  gasWebAppUrl: string;
  existingFormId: string;
  validationReport?: UiValidationReport;
  generationResponse?: GenerateFormResponse;
  operationLog: OperationLogEntry[];
  infoMessage?: string;
  errorMessage?: string;
  busy: boolean;
};

const OPERATION_LOG_STORAGE_KEY = "el-forms-operation-log";
const MAX_RENDERER_LOG_ENTRIES = 1;

const state: AppState = {
  appVersion: "loading...",
  csvText: "",
  fileName: "No CSV selected.",
  gasWebAppUrl: "",
  existingFormId: "",
  operationLog: [],
  busy: false,
};

const appNode = document.querySelector<HTMLDivElement>("#app");
if (appNode === null) {
  throw new Error("#app root not found.");
}
const appRoot = appNode;

function currentSettings(): DesktopSettings {
  return {
    gasWebAppUrl: state.gasWebAppUrl,
    existingFormId: state.existingFormId,
  };
}

async function persistDesktopSettings(): Promise<void> {
  await window.desktopBridge.setDesktopSettings(currentSettings());
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function issueMeta(issue: UiIssue): string {
  const parts = [issue.code];
  if (typeof issue.rowNumber === "number") {
    parts.push(`row ${issue.rowNumber}`);
  }
  if (issue.sectionTitle) {
    parts.push(`section ${issue.sectionTitle}`);
  }
  return parts.join(" • ");
}

function loadRendererOperationLog(): OperationLogEntry[] {
  try {
    const raw = window.localStorage.getItem(OPERATION_LOG_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as OperationLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistRendererOperationLog(entries: OperationLogEntry[]): void {
  try {
    window.localStorage.setItem(OPERATION_LOG_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Keep the in-memory log even if localStorage is unavailable.
  }
}

function applyOperationLog(entries: OperationLogEntry[]): void {
  state.operationLog = entries.slice(0, MAX_RENDERER_LOG_ENTRIES);
  persistRendererOperationLog(state.operationLog);
}

function prependOperationLogEntry(entry: OperationLogEntry): void {
  applyOperationLog([entry, ...state.operationLog]);
}

function formatFileStatus(): string {
  if (typeof state.fileSizeBytes !== "number" || state.fileName === "No CSV selected.") {
    return state.fileName;
  }

  return `${state.fileName} (${state.fileSizeBytes} bytes)`;
}

function generationStatusLabel(result: GenerateFormResponse["result"]): string {
  if (result.status === "success") {
    return "Completed";
  }

  if (result.status === "partial_success") {
    return "Completed with warnings";
  }

  return "Failed";
}

function renderValidationPanel(): string {
  const report = state.validationReport;
  if (!report) {
    return '<div class="empty">Run validation or generation to see errors, warnings, and record summary.</div>';
  }

  const statusClass = report.isValid
    ? report.warnings.length > 0
      ? "warning"
      : "success"
    : "error";

  const issuesMarkup = report.issues.length
    ? report.issues
        .map(
          (issue) => `
            <div class="issue-item">
              <strong>${escapeHtml(issue.message)}</strong>
              <div class="issue-meta">${escapeHtml(issueMeta(issue))}</div>
            </div>
          `,
        )
        .join("")
    : '<div class="empty">No validation issues.</div>';

  return `
    <div class="status-card ${statusClass}">
      <strong>${escapeHtml(report.summary.message)}</strong>
    </div>
    <div class="summary-list summary-grid-two">
      <div class="summary-item">Rows: ${report.summary.rowCount}</div>
      <div class="summary-item">Errors: ${report.summary.errorCount}</div>
      <div class="summary-item">Warnings: ${report.summary.warningCount}</div>
      <div class="summary-item">Status: ${report.isValid ? "Ready for generation" : "Blocked"}</div>
    </div>
    <h3>Issues</h3>
    <div class="issue-list">${issuesMarkup}</div>
  `;
}

function renderGenerationPanel(): string {
  const generation = state.generationResponse;
  if (!generation) {
    return '<div class="empty">Run create or rebuild to see generation status and links.</div>';
  }

  const result = generation.result;
  const statusClass =
    result.status === "success"
      ? "success"
      : result.status === "partial_success"
        ? "warning"
        : "error";

  const linkItems = [
    result.formId ? `<div class="link-item"><strong>Form ID</strong><div>${escapeHtml(result.formId)}</div></div>` : "",
    result.editUrl
      ? `<div class="link-item"><strong>Edit URL</strong><div><a href="${escapeHtml(result.editUrl)}" target="_blank" rel="noreferrer">${escapeHtml(result.editUrl)}</a></div></div>`
      : "",
    result.responderUrl
      ? `<div class="link-item"><strong>Responder URL</strong><div><a href="${escapeHtml(result.responderUrl)}" target="_blank" rel="noreferrer">${escapeHtml(result.responderUrl)}</a></div></div>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const warningsMarkup = result.warnings.length
    ? result.warnings
        .map((warning) => `<div class="issue-item">${escapeHtml(warning)}</div>`)
        .join("")
    : '<div class="empty">No generation warnings.</div>';

  return `
    <div class="status-card ${statusClass}">
      <strong>${escapeHtml(result.summary)}</strong>
    </div>
    <div class="summary-list summary-grid-two">
      <div class="summary-item">Status: ${escapeHtml(generationStatusLabel(result))}</div>
      <div class="summary-item">Warnings: ${result.warnings.length}</div>
    </div>
    <div class="link-list">${linkItems || '<div class="empty">No links returned yet.</div>'}</div>
    <h3>Warnings</h3>
    <div class="issue-list">${warningsMarkup}</div>
  `;
}

function renderOperationLogPanel(): string {
  if (state.operationLog.length === 0) {
    return '<div class="empty">No operations have been recorded yet.</div>';
  }

  return state.operationLog
    .map(
      (entry) => `
        <div class="issue-item">
          <strong>${escapeHtml(entry.action.toUpperCase())} · ${escapeHtml(entry.status.toUpperCase())}</strong>
          <div>${escapeHtml(entry.summary)}</div>
          <div class="issue-meta">${escapeHtml(new Date(entry.timestamp).toLocaleString())}${entry.fileName ? ` • ${escapeHtml(entry.fileName)}` : ""}${entry.formId ? ` • ${escapeHtml(entry.formId)}` : ""}</div>
        </div>
      `,
    )
    .join("");
}

function renderApp(): void {
  appRoot.innerHTML = `
    <div class="shell">
      <section class="hero">
        <h1>CSV to Google Forms</h1>
        <p>Validate a fixed-schema CSV, inspect warnings, then create a new Google Form or rebuild an existing one through a deployed Google Apps Script Web App.</p>
        <div class="hero-meta">
          <span class="badge">Desktop v${escapeHtml(state.appVersion)}</span>
          <span class="badge">Validation runs only on explicit action</span>
          <span class="badge">Google Apps Script boundary</span>
        </div>
      </section>
      <div class="grid">
        <section class="panel">
          <h2>Workflow</h2>
          <div class="field">
            <label for="csv-file">CSV file</label>
            <input id="csv-file" class="visually-hidden-file-input" type="file" accept=".csv,text/csv" />
            <div class="file-picker">
              <button id="csv-file-button" type="button" class="button-secondary">Choose CSV File</button>
              <div class="file-status">${escapeHtml(formatFileStatus())}</div>
            </div>
          </div>
          <div class="field">
            <label for="csv-text">CSV preview / content</label>
            <textarea id="csv-text" placeholder="Select a CSV file or paste CSV text here.">${escapeHtml(state.csvText)}</textarea>
          </div>
          <div class="field">
            <label for="gas-url">Google Apps Script Web App URL</label>
            <input id="gas-url" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(state.gasWebAppUrl)}" />
          </div>
          <div class="field">
            <label for="existing-form-id">Existing form ID</label>
            <input id="existing-form-id" type="text" placeholder="Required for rebuild only" value="${escapeHtml(state.existingFormId)}" />
          </div>
          <div class="actions">
            <button id="validate-button" class="button-secondary" ${state.busy ? "disabled" : ""}>Validate</button>
            <button id="create-button" class="button-primary" ${state.busy ? "disabled" : ""}>Generate New Form</button>
            <button id="rebuild-button" class="button-danger" ${state.busy ? "disabled" : ""}>Rebuild Existing Form</button>
          </div>
          <div class="workflow-note">
            <strong>Recommended flow:</strong> Validate first, create a new form when you need a fresh artifact, and use rebuild only when you intentionally want to replace the structure of an existing Google Form.
          </div>
          ${state.infoMessage ? `<div class="status-card success"><strong>${escapeHtml(state.infoMessage)}</strong></div>` : ""}
          ${state.errorMessage ? `<div class="status-card error"><strong>${escapeHtml(state.errorMessage)}</strong></div>` : ""}
        </section>
        <section class="panel">
          <h2>Validation</h2>
          ${renderValidationPanel()}
        </section>
        <section class="panel">
          <h2>Generation</h2>
          ${renderGenerationPanel()}
        </section>
        <section class="panel">
          <h2>Operation Log</h2>
          <div class="issue-list">${renderOperationLogPanel()}</div>
        </section>
      </div>
    </div>
  `;

  const fileInput = document.querySelector<HTMLInputElement>("#csv-file");
  const fileButton = document.querySelector<HTMLButtonElement>("#csv-file-button");
  const csvText = document.querySelector<HTMLTextAreaElement>("#csv-text");
  const gasUrl = document.querySelector<HTMLInputElement>("#gas-url");
  const existingFormId = document.querySelector<HTMLInputElement>("#existing-form-id");
  const validateButton = document.querySelector<HTMLButtonElement>("#validate-button");
  const createButton = document.querySelector<HTMLButtonElement>("#create-button");
  const rebuildButton = document.querySelector<HTMLButtonElement>("#rebuild-button");

  fileButton?.addEventListener("click", () => {
    fileInput?.click();
  });

  fileInput?.addEventListener("change", async (event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    state.fileName = file.name;
    state.fileSizeBytes = file.size;
    state.csvText = await file.text();
    state.infoMessage = "CSV file loaded into the editor.";
    state.errorMessage = undefined;
    state.validationReport = undefined;
    state.generationResponse = undefined;
    renderApp();
  });

  csvText?.addEventListener("input", (event) => {
    state.csvText = (event.currentTarget as HTMLTextAreaElement).value;
  });

  gasUrl?.addEventListener("input", async (event) => {
    state.gasWebAppUrl = (event.currentTarget as HTMLInputElement).value;
    try {
      await persistDesktopSettings();
    } catch {
      // Keep UI responsive even if settings persistence fails.
    }
  });

  existingFormId?.addEventListener("input", async (event) => {
    state.existingFormId = (event.currentTarget as HTMLInputElement).value;
    try {
      await persistDesktopSettings();
    } catch {
      // Keep UI responsive even if settings persistence fails.
    }
  });

  validateButton?.addEventListener("click", async () => {
    state.infoMessage = undefined;
    state.errorMessage = undefined;
    state.generationResponse = undefined;

    const result = runValidationPipeline(state.csvText);
    state.validationReport = result.report;
    state.infoMessage = result.ok
      ? "Validation passed. The form specification can be generated."
      : undefined;
    state.errorMessage = result.ok ? undefined : result.report.summary.message;
    renderApp();

    await appendOperationLogEntry(
      "validate",
      result.ok ? (result.report.summary.warningCount > 0 ? "warning" : "success") : "error",
      result.report.summary.message,
    );
    renderApp();
  });

  createButton?.addEventListener("click", async () => {
    await handleGeneration("create");
  });

  rebuildButton?.addEventListener("click", async () => {
    await handleGeneration("rebuild");
  });
}

async function appendOperationLogEntry(
  action: OperationLogAction,
  status: OperationLogStatus,
  summary: string,
  formId?: string,
): Promise<void> {
  const entry: OperationLogEntry = {
    id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: new Date().toISOString(),
    action,
    status,
    summary,
    fileName: state.fileName !== "No CSV selected." ? formatFileStatus() : undefined,
    formId,
  };

  prependOperationLogEntry(entry);

  try {
    const persistedEntries = await window.desktopBridge.appendOperationLog(entry);
    applyOperationLog(persistedEntries);
  } catch {
    // Keep the UI/localStorage log even if Electron persistence is unavailable.
  }
}

async function handleGeneration(operation: "create" | "rebuild"): Promise<void> {
  state.busy = true;
  state.infoMessage = undefined;
  state.errorMessage = undefined;
  renderApp();

  try {
    const result = await runGenerationPipeline({
      csvText: state.csvText,
      gasWebAppUrl: state.gasWebAppUrl,
      existingFormId: state.existingFormId,
      operation,
    });

    state.validationReport = result.validation ?? state.validationReport;
    state.generationResponse = result.generation;
    state.infoMessage = result.ok ? result.generation.result.summary : undefined;
    state.errorMessage = result.ok ? undefined : result.summary;
    renderApp();

    await appendOperationLogEntry(
      operation,
      result.ok
        ? result.generation.result.status === "partial_success"
          ? "warning"
          : "success"
        : "error",
      result.ok ? result.generation.result.summary : result.summary,
      result.generation?.result.formId,
    );
    renderApp();
  } catch (error) {
    state.errorMessage = error instanceof Error ? error.message : "Unknown UI pipeline error.";
    renderApp();

    await appendOperationLogEntry(operation, "error", state.errorMessage);
    renderApp();
  } finally {
    state.busy = false;
    renderApp();
  }
}

async function initializeApp(): Promise<void> {
  state.operationLog = loadRendererOperationLog();

  try {
    state.appVersion = await window.desktopBridge.getAppVersion();
  } catch {
    state.appVersion = "unknown";
  }

  try {
    const settings = await window.desktopBridge.getDesktopSettings();
    state.gasWebAppUrl = settings.gasWebAppUrl;
    state.existingFormId = settings.existingFormId;
  } catch {
    state.gasWebAppUrl = "";
    state.existingFormId = "";
  }

  try {
    const persistedEntries = await window.desktopBridge.listOperationLog();
    if (persistedEntries.length > 0) {
      applyOperationLog(persistedEntries);
    }
  } catch {
    // Keep the localStorage-backed log if Electron persistence is unavailable.
  }

  renderApp();
}

void initializeApp();
