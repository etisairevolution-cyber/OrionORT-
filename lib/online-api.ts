import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type APIProvider =
  | "openai"
  | "openrouter"
  | "deepseek"
  | "groq"
  | "mistral"
  | "custom"
  | "gemini"
  | "anthropic";

export interface OnlineProviderInfo {
  id: APIProvider;
  label: string;
  description: string;
  defaultBaseUrl?: string;
  pricingUrl: string;
  compatible?: boolean;
}

export interface APIConnection {
  id: string;
  provider: APIProvider;
  label: string;
  baseUrl?: string;
  modelId: string;
  createdAt: number;
}

export interface APIModel {
  id: string;
  label: string;
}

export interface OnlineChatMessage {
  role: "user" | "assistant";
  content: string;
}

const CONNECTIONS_KEY = "orionort.online-connections.v1";
const SECRET_PREFIX = "orionort.online-api-key.v1.";
const ONLINE_SYSTEM_PROMPT =
  "Sei OrionORT, un assistente utile e chiaro. Rispondi in italiano salvo diversa richiesta. Per qualsiasi codice Python inseriscilo in un blocco Markdown separato con etichetta ```python, così può essere copiato facilmente. Dichiara i limiti e non inventare informazioni. Le chiavi e i limiti dell’API appartengono al provider scelto.";

export const ONLINE_PROVIDERS: readonly OnlineProviderInfo[] = [
  {
    id: "openai",
    label: "OpenAI",
    description: "API OpenAI e modelli disponibili nel tuo account.",
    defaultBaseUrl: "https://api.openai.com/v1",
    pricingUrl: "https://openai.com/api/pricing/",
    compatible: true,
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    description: "Catalogo multi-provider tramite API compatibile OpenAI.",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    pricingUrl: "https://openrouter.ai/models",
    compatible: true,
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    description: "API chat DeepSeek compatibile OpenAI.",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    compatible: true,
  },
  {
    id: "groq",
    label: "Groq",
    description: "Modelli e quote disponibili nel tuo account Groq.",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    pricingUrl: "https://groq.com/pricing/",
    compatible: true,
  },
  {
    id: "mistral",
    label: "Mistral AI",
    description: "API Mistral compatibile con il formato chat OpenAI.",
    defaultBaseUrl: "https://api.mistral.ai/v1",
    pricingUrl: "https://mistral.ai/pricing",
    compatible: true,
  },
  {
    id: "custom",
    label: "OpenAI-compatible / personalizzata",
    description: "Endpoint compatibile con /models e /chat/completions.",
    defaultBaseUrl: "https://api.openai.com/v1",
    pricingUrl: "",
    compatible: true,
  },
  {
    id: "gemini",
    label: "Google Gemini",
    description: "API Gemini di Google AI Studio.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    description: "API Messages di Anthropic.",
    pricingUrl: "https://www.anthropic.com/pricing#api",
  },
];

function secretKey(id: string): string {
  return `${SECRET_PREFIX}${id}`;
}

function getProvider(provider: APIProvider): OnlineProviderInfo {
  return ONLINE_PROVIDERS.find((item) => item.id === provider) ?? ONLINE_PROVIDERS[0];
}

function normalizedBaseUrl(connection: APIConnection): string {
  const value = (connection.baseUrl || getProvider(connection.provider).defaultBaseUrl || "").trim();
  const cleaned = value.replace(/\/+$/, "");
  if (!cleaned || !/^https:\/\//i.test(cleaned)) {
    throw new Error("Inserisci un URL HTTPS valido per l’API.");
  }
  return cleaned;
}

async function readConnections(): Promise<APIConnection[]> {
  try {
    const raw = await AsyncStorage.getItem(CONNECTIONS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is APIConnection =>
      Boolean(item && typeof item.id === "string" && typeof item.provider === "string" && typeof item.modelId === "string"),
    );
  } catch {
    return [];
  }
}

export async function getOnlineConnections(): Promise<APIConnection[]> {
  return readConnections();
}

export async function getOnlineAPIKey(id: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return globalThis.localStorage?.getItem(secretKey(id)) ?? null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(secretKey(id));
}

async function saveOnlineAPIKey(id: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.setItem(secretKey(id), value);
    } catch {
      throw new Error("Il browser non permette di salvare la chiave API in questo profilo.");
    }
    return;
  }
  await SecureStore.setItemAsync(secretKey(id), value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

export async function saveOnlineConnection(
  connection: APIConnection,
  apiKey: string,
): Promise<void> {
  const normalized = {
    ...connection,
    label: connection.label.trim() || getProvider(connection.provider).label,
    baseUrl: connection.provider === "gemini" || connection.provider === "anthropic"
      ? undefined
      : normalizedBaseUrl(connection),
    modelId: connection.modelId.trim(),
  };
  if (!normalized.modelId) throw new Error("Seleziona un modello prima di salvare il collegamento.");
  if (!apiKey.trim()) throw new Error("Inserisci la chiave API del provider.");
  await saveOnlineAPIKey(connection.id, apiKey.trim());
  const current = await readConnections();
  const next = [normalized, ...current.filter((item) => item.id !== normalized.id)];
  await AsyncStorage.setItem(CONNECTIONS_KEY, JSON.stringify(next));
}

export async function deleteOnlineConnection(id: string): Promise<void> {
  const current = await readConnections();
  await AsyncStorage.setItem(
    CONNECTIONS_KEY,
    JSON.stringify(current.filter((item) => item.id !== id)),
  );
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.removeItem(secretKey(id));
    } catch {
      // The connection has already been removed from the app's list.
    }
  } else {
    await SecureStore.deleteItemAsync(secretKey(id)).catch(() => undefined);
  }
}

function responseError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const error = (payload as { error?: unknown }).error;
    if (error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string") {
      return (error as { message: string }).message;
    }
    if (typeof error === "string") return error;
    if (typeof (payload as { message?: unknown }).message === "string") {
      return (payload as { message: string }).message;
    }
  }
  return fallback;
}

async function requestJSON(url: string, init: RequestInit, apiKey: string): Promise<any> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error("Connessione al provider non riuscita. Controlla Internet e riprova.");
  }
  const text = await response.text();
  let payload: any = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const safeError = responseError(payload, `Richiesta rifiutata (${response.status}).`)
      .replaceAll(apiKey, "[chiave nascosta]");
    throw new Error(safeError);
  }
  return payload;
}

export async function fetchProviderModels(
  provider: APIProvider,
  apiKeyValue: string,
  baseUrlValue?: string,
): Promise<APIModel[]> {
  const apiKey = apiKeyValue.trim();
  if (!apiKey) throw new Error("Inserisci la chiave API prima di caricare i modelli.");
  let payload: any;
  if (provider === "gemini") {
    payload = await requestJSON(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { method: "GET" },
      apiKey,
    );
    return (payload.models ?? [])
      .filter((model: any) => Array.isArray(model.supportedGenerationMethods) && model.supportedGenerationMethods.includes("generateContent"))
      .map((model: any) => ({
        id: String(model.name ?? "").replace(/^models\//, ""),
        label: String(model.displayName ?? model.name ?? "Modello Gemini"),
      }))
      .filter((model: APIModel) => model.id);
  }
  if (provider === "anthropic") {
    payload = await requestJSON(
      "https://api.anthropic.com/v1/models?limit=100",
      {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
      },
      apiKey,
    );
    return (payload.data ?? []).map((model: any) => ({
      id: String(model.id ?? ""),
      label: String(model.display_name ?? model.id ?? "Modello Claude"),
    })).filter((model: APIModel) => model.id);
  }
  const baseUrl = (baseUrlValue || getProvider(provider).defaultBaseUrl || "").trim().replace(/\/+$/, "");
  if (!/^https:\/\//i.test(baseUrl)) throw new Error("Inserisci un URL HTTPS valido per l’API.");
  payload = await requestJSON(`${baseUrl}/models`, {
    method: "GET",
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
  }, apiKey);
  return (payload.data ?? payload.models ?? []).map((model: any) => ({
    id: String(model.id ?? model.name ?? ""),
    label: String(model.name ?? model.id ?? "Modello API"),
  })).filter((model: APIModel) => model.id);
}

export async function generateOnlineReply(
  connection: APIConnection,
  history: OnlineChatMessage[],
): Promise<string> {
  const apiKey = await getOnlineAPIKey(connection.id);
  if (!apiKey) throw new Error("Chiave API non disponibile: riapri il collegamento e salvala di nuovo.");
  const model = connection.modelId;
  if (connection.provider === "gemini") {
    const contents = history.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));
    const payload = await requestJSON(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.replace(/^models\//, ""))}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: ONLINE_SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: 1200 },
        }),
      },
      apiKey,
    );
    const answer = payload.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? "").join("").trim();
    if (!answer) throw new Error("Il modello Gemini non ha restituito testo.");
    return answer;
  }
  if (connection.provider === "anthropic") {
    const payload = await requestJSON(
      "https://api.anthropic.com/v1/messages",
      {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: 1200,
          system: ONLINE_SYSTEM_PROMPT,
          messages: history.map((message) => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.content })),
        }),
      },
      apiKey,
    );
    const answer = payload.content?.map((part: any) => part.text ?? "").join("").trim();
    if (!answer) throw new Error("Il modello Anthropic non ha restituito testo.");
    return answer;
  }
  const baseUrl = normalizedBaseUrl(connection);
  const payload = await requestJSON(
    `${baseUrl}/chat/completions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: ONLINE_SYSTEM_PROMPT },
          ...history.map((message) => ({ role: message.role, content: message.content })),
        ],
        max_tokens: 1200,
        temperature: 0.5,
      }),
    },
    apiKey,
  );
  const answer = payload.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Il provider non ha restituito una risposta testuale.");
  }
  return answer.trim();
}
