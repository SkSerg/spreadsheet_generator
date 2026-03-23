import { describe, expect, it, vi } from "vitest";

import type { GenerationTransport } from "../../src/domain/generation/index.js";
import {
  createHttpGenerationTransport,
  runGenerationPipeline,
  runValidationPipeline,
} from "../../src/desktop/renderer/lib/pipeline.js";

const validCsv = `form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
Survey,Desc,Profile,About,Question,Help,single,One;Two,true
`;

describe("renderer pipeline", () => {
  it("returns parse errors as a UI validation report", () => {
    const result = runValidationPipeline("bad csv");

    expect(result.ok).toBe(false);
    expect(result.report.summary.message).toContain("Parsing failed");
  });

  it("returns validation errors as a UI validation report", () => {
    const result = runValidationPipeline(`form_title,form_description,section_title,section_description,question_text,question_description,question_type,options,required
,Desc,Profile,About,Question,Help,single,One;Two,true
`);

    expect(result.ok).toBe(false);
    expect(result.report.errors.map((issue) => issue.code)).toContain("empty_form_title");
  });

  it("builds a form spec on successful validation", () => {
    const result = runValidationPipeline(validCsv);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.build.formSpec.title).toBe("Survey");
    expect(result.build.formSpec.sections).toHaveLength(1);
  });

  it("fails generation when GAS URL is missing", async () => {
    const result = await runGenerationPipeline({
      csvText: validCsv,
      gasWebAppUrl: "   ",
      operation: "create",
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.summary).toBe("Google Apps Script Web App URL is required.");
  });

  it("uses the injected transport factory for successful generation", async () => {
    const execute = vi.fn<GenerationTransport["execute"]>(async () => ({
      ok: true,
      result: {
        status: "success",
        formId: "form-1",
        editUrl: "https://example.com/edit",
        responderUrl: "https://example.com/respond",
        warnings: [],
        summary: "Created form.",
      },
    }));

    const result = await runGenerationPipeline(
      {
        csvText: validCsv,
        gasWebAppUrl: "https://example.com/exec",
        operation: "create",
      },
      () => ({ execute }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(execute).toHaveBeenCalledOnce();
    expect(result.generation.result.formId).toBe("form-1");
  });

  it("maps HTTP failure into a typed generation failure", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 503,
      text: async () => "Service unavailable",
    }));

    vi.stubGlobal("fetch", fetchMock);

    const transport = createHttpGenerationTransport("https://example.com/exec");
    const result = await transport.execute({
      operation: "create",
      formSpec: {
        title: "Survey",
        description: "Desc",
        sections: [],
      },
    });

    expect(result).toEqual({
      ok: false,
      result: {
        status: "failure",
        warnings: ["Endpoint response preview: Service unavailable"],
        summary: "Generation request failed with HTTP 503.",
      },
    });

    vi.unstubAllGlobals();
  });

  it("maps non-JSON success responses into a typed generation failure", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => "<!DOCTYPE html><html><body>Authorization required</body></html>",
    }));

    vi.stubGlobal("fetch", fetchMock);

    const transport = createHttpGenerationTransport("https://example.com/exec");
    const result = await transport.execute({
      operation: "create",
      formSpec: {
        title: "Survey",
        description: "Desc",
        sections: [],
      },
    });

    expect(result.ok).toBe(false);
    expect(result.result.summary).toContain("Generation endpoint returned non-JSON content");
    expect(result.result.warnings).toEqual([
      "Endpoint response preview: Authorization required",
    ]);

    vi.unstubAllGlobals();
  });

  it("maps network errors into a typed generation failure", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("connect ECONNREFUSED");
    });

    vi.stubGlobal("fetch", fetchMock);

    const transport = createHttpGenerationTransport("https://example.com/exec");
    const result = await transport.execute({
      operation: "create",
      formSpec: {
        title: "Survey",
        description: "Desc",
        sections: [],
      },
    });

    expect(result).toEqual({
      ok: false,
      result: {
        status: "failure",
        warnings: [],
        summary: "Generation request could not reach Google Apps Script: connect ECONNREFUSED",
      },
    });

    vi.unstubAllGlobals();
  });
});
