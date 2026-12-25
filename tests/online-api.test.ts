import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({ Platform: { OS: "android" } }));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async () => null),
    setItem: vi.fn(async () => undefined),
  },
}));

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => "test-api-key"),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined),
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: "device-only",
}));

import { generateOnlineReply } from "../lib/online-api";

const baseConnection = {
  id: "test-connection",
  label: "Test API",
  modelId: "test-model",
  createdAt: 1,
};

function installResponses(responses: unknown[]) {
  const pending = [...responses];
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
    const next = pending.shift();
    if (next === undefined) throw new Error("Unexpected extra provider request");
    return new Response(JSON.stringify(next), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function requestBody(fetchMock: any, index = 0) {
  const init = fetchMock.mock.calls[index]?.[1] as RequestInit | undefined;
  return JSON.parse(String(init?.body ?? "{}")) as Record<string, any>;
}

describe("online API generation", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("omits a fixed OpenAI-compatible token cap and continues after finish_reason length", async () => {
    const fetchMock = installResponses([
      {
        choices: [
          { message: { content: "Risposta parziale" }, finish_reason: "length" },
        ],
      },
      {
        choices: [{ message: { content: " completata." }, finish_reason: "stop" }],
      },
    ]);

    const answer = await generateOnlineReply(
      {
        ...baseConnection,
        provider: "openai",
        baseUrl: "https://api.example.com/v1",
      },
      [{ role: "user", content: "Spiegami il progetto." }],
    );

    expect(answer).toBe("Risposta parziale completata.");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstBody = requestBody(fetchMock, 0);
    expect(firstBody).not.toHaveProperty("max_tokens");
    expect(firstBody).not.toHaveProperty("max_completion_tokens");
    expect(firstBody.messages[0].content).toContain("OrionORT");
    expect(firstBody.messages[0].content).toContain("Camigliano");
    expect(firstBody.messages[0].content).toContain("Memoria AI locale");
    const secondBody = requestBody(fetchMock, 1);
    expect(secondBody.messages.at(-2)).toEqual({
      role: "assistant",
      content: "Risposta parziale",
    });
    expect(secondBody.messages.at(-1).content).toContain("Non ripetere");
  });

  it("omits maxOutputTokens in Gemini requests and resumes only with a continuation token when supplied", async () => {
    const fetchMock = installResponses([
      {
        candidates: [
          {
            content: { parts: [{ text: "Gemini parziale" }] },
            finishReason: "CONTINUATION",
            continuationToken: "resume-token",
          },
        ],
      },
      {
        candidates: [
          {
            content: { parts: [{ text: " completata." }] },
            finishReason: "STOP",
          },
        ],
      },
    ]);

    const answer = await generateOnlineReply(
      { ...baseConnection, provider: "gemini" },
      [{ role: "user", content: "Che cos’è OrionORT?" }],
    );

    expect(answer).toBe("Gemini parziale completata.");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstBody = requestBody(fetchMock, 0);
    expect(firstBody).not.toHaveProperty("maxOutputTokens");
    expect(firstBody.systemInstruction.parts[0].text).toContain("OrionORT");
    expect(firstBody.systemInstruction.parts[0].text).toContain("ETIS AI");
    const secondBody = requestBody(fetchMock, 1);
    expect(secondBody).toEqual({ continuationToken: "resume-token" });
  });

  it("uses only the selected Anthropic model output limit and includes OrionORT context", async () => {
    const fetchMock = installResponses([
      {
        content: [{ type: "text", text: "Risposta Claude." }],
        stop_reason: "end_turn",
      },
    ]);

    const answer = await generateOnlineReply(
      {
        ...baseConnection,
        provider: "anthropic",
        maxOutputTokens: 8192,
      },
      [{ role: "user", content: "Dove stai rispondendo?" }],
    );

    expect(answer).toBe("Risposta Claude.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = requestBody(fetchMock);
    expect(body.max_tokens).toBe(8192);
    expect(body.system).toContain("modalità online dell’app mobile OrionORT");
    expect(body.system).toContain("non viene inviata");
    expect(body).not.toHaveProperty("maxOutputTokens");
  });

  it("looks up the model-specific Anthropic output limit for an older saved connection", async () => {
    const fetchMock = installResponses([
      { data: [{ id: "test-model", max_tokens: 4096 }] },
      {
        content: [{ type: "text", text: "Risposta dalla connessione esistente." }],
        stop_reason: "end_turn",
      },
    ]);

    const answer = await generateOnlineReply(
      { ...baseConnection, provider: "anthropic" },
      [{ role: "user", content: "Continua la conversazione." }],
    );

    expect(answer).toBe("Risposta dalla connessione esistente.");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/v1/models?limit=100");
    expect(requestBody(fetchMock, 1).max_tokens).toBe(4096);
  });
});
