# Google Apps Script Area

This directory contains the Google Apps Script side of the integration.

## Responsibility

- receive validated form payloads from the desktop app;
- create new Google Forms;
- rebuild existing Google Forms;
- return identifiers, links, warnings, and summary status.

## Current Entry Point

- `Code.gs` exposes `doPost(e)` for generation requests and `doGet()` for a lightweight reachability check.
- The request payload must contain `operation` and `formSpec`.
- `operation` is either `create` or `rebuild`.
- Rebuild requests must also include `existingFormId`.
- The endpoint normalizes request content and returns typed `success`, `partial_success`, or `failure` results.

## Deployment Workflow

- Repository deployment instructions live in `docs/integration/google-apps-script-deployment.md`.
- Use `.clasp.json.example` as the repository template for local `clasp` setup.
- Keep `.clasp.json` local and untracked.

## Rules

- Keep Google-specific logic in this directory.
- Keep payload contracts aligned with `src/shared/contracts/`.
- Do not move CSV parsing or validation into GAS unless there is a strong operational reason.
- Keep rebuild behavior deterministic by clearing existing items before reconstruction.
- Preserve clear operator-facing error summaries so the desktop app can show actionable failures.
