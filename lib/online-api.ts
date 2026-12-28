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
  maxOutputTokens?: number;
  createdAt: number;
}

export interface APIModel {
  id: string;
  label: string;
  maxOutputTokens?: number;
}

export interface OnlineChatMessage {
  role: "user" | "assistant";
  content: string;
}

const CONNECTIONS_KEY = "orionort.online-connections.v1";
const SECRET_PREFIX = "orionort.online-api-key.v1.";
const ONLINE_SYSTEM_PROMPT = [
  "Sei l’assistente AI chiamato dall’utente nella modalità online dell’app mobile OrionORT, sviluppata da Camigliano (ETIS AI).",
  "OrionORT serve per chattare con modelli GGUF eseguiti localmente sul dispositivo e, nella modalità online, con un modello esterno scelto dall’utente tramite la propria API.",
  "In questa conversazione sei il modello API selezionato, non un modello locale e non un modello creato da OrionORT. Il provider e l’autore del modello possono essere soggetti diversi: non attribuire la creazione senza certezza.",
  "Ricevi soltanto i messaggi di conversazione inclusi nella richiesta, più — solo se l’utente ha attivato “Memoria API” in OrionORT — il contesto di memoria aggiunto al prompt (identità, personalità, note manuali ed estratti di vecchie chat solo se richiesti dall’utente). Non hai accesso al telefono, ai file o ai modelli locali.",
  "Se l’utente chiede dove ti trovi, spiega che stai rispondendo tramite API dentro la modalità online di OrionORT, non che sei installato sul dispositivo.",
  "Se chiede informazioni sull’app, descrivila come app di chat AI di Camigliano (ETIS AI), con uso locale/offline di modelli compatibili e modalità online configurata dall’utente. Contatto: etis.ai.revolution@gmail.com. Non inventare funzioni, stato del progetto o dettagli non inclusi qui.",
  "Rispondi in italiano salvo diversa richiesta. Per codice Python usa un blocco Markdown con etichetta python. Non affermare di aver navigato o verificato il web se non hai ricevuto strumenti o fonti per farlo.",
].join(" ");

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
  return (
    ONLINE_PROVIDERS.find((item) => item.id === provider) ?? ONLINE_PROVIDERS[0]
  );
}

function normalizedBaseUrl(connection: APIConnection): string {
  const value = (
    connection.baseUrl ||
    getProvider(connection.provider).defaultBaseUrl ||
    ""
  ).trim();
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
      Boolean(
        item &&
        typeof item.id === "string" &&
        typeof item.provider === "string" &&
        typeof item.modelId === "string",
      ),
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
      throw new Error(
        "Il browser non permette di salvare la chiave API in questo profilo.",
      );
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
    baseUrl:
      connection.provider === "gemini" || connection.provider === "anthropic"
        ? undefined
        : normalizedBaseUrl(connection),
    modelId: connection.modelId.trim(),
  };
  if (!normalized.modelId)
    throw new Error("Seleziona un modello prima di salvare il collegamento.");
  if (!apiKey.trim()) throw new Error("Inserisci la chiave API del provider.");
  await saveOnlineAPIKey(connection.id, apiKey.trim());
  const current = await readConnections();
  const next = [
    normalized,
    ...current.filter((item) => item.id !== normalized.id),
  ];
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
    if (
      error &&
      typeof error === "object" &&
      typeof (error as { message?: unknown }).message === "string"
    ) {
      return (error as { message: string }).message;
    }
    if (typeof error === "string") return error;
    if (typeof (payload as { message?: unknown }).message === "string") {
      return (payload as { message: string }).message;
    }
  }
  return fallback;
}

async function requestJSON(
  url: string,
  init: RequestInit,
  apiKey: string,
): Promise<any> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error(
      "Connessione al provider non riuscita. Controlla Internet e riprova.",
    );
  }
  const text = await response.text();
  let payload: any = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const safeError = responseError(
      payload,
      `Richiesta rifiutata (${response.status}).`,
    ).replaceAll(apiKey, "[chiave nascosta]");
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
  if (!apiKey)
    throw new Error("Inserisci la chiave API prima di caricare i modelli.");
  let payload: any;
  if (provider === "gemini") {
    payload = await requestJSON(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { method: "GET" },
      apiKey,
    );
    return (payload.models ?? [])
      .filter(
        (model: any) =>
          Array.isArray(model.supportedGenerationMethods) &&
          model.supportedGenerationMethods.includes("generateContent"),
      )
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
    return (payload.data ?? [])
      .map((model: any) => ({
        id: String(model.id ?? ""),
        label: String(model.display_name ?? model.id ?? "Modello Claude"),
        ...(Number.isFinite(Number(model.max_tokens)) &&
        Number(model.max_tokens) > 0
          ? { maxOutputTokens: Number(model.max_tokens) }
          : {}),
      }))
      .filter((model: APIModel) => model.id);
  }
  const baseUrl = (baseUrlValue || getProvider(provider).defaultBaseUrl || "")
    .trim()
    .replace(/\/+$/, "");
  if (!/^https:\/\//i.test(baseUrl))
    throw new Error("Inserisci un URL HTTPS valido per l’API.");
  payload = await requestJSON(
    `${baseUrl}/models`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    },
    apiKey,
  );
  return (payload.data ?? payload.models ?? [])
    .map((model: any) => ({
      id: String(model.id ?? model.name ?? ""),
      label: String(model.name ?? model.id ?? "Modello API"),
    }))
    .filter((model: APIModel) => model.id);
}

const CONTINUATION_PROMPT =
  "Continua la risposta precedente dal punto esatto in cui si è interrotta. Non ripetere il testo già scritto, non riassumere e non ricominciare: completa soltanto ciò che manca.";

export function buildOnlineSystemPrompt(
  connection: APIConnection,
  memoryContext = "",
): string {
  const base = `${ONLINE_SYSTEM_PROMPT} Provider API attivo: ${getProvider(connection.provider).label}. Modello selezionato: ${connection.modelId}.`;
  return memoryContext ? `${base}\n\n${memoryContext}` : base;
}

async function getAnthropicModelOutputLimit(
  connection: APIConnection,
  apiKey: string,
): Promise<number> {
  if (
    Number.isSafeInteger(connection.maxOutputTokens) &&
    (connection.maxOutputTokens ?? 0) > 0
  ) {
    return connection.maxOutputTokens!;
  }

  // Anthropic richiede max_tokens in ogni richiesta; per le connessioni salvate prima di questa versione
  // recuperiamo il valore specifico dichiarato dal Models API, senza usare un tetto generico dell’app.
  const payload = await requestJSON(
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
  const selectedModel = (payload.data ?? []).find(
    (item: any) => item.id === connection.modelId,
  );
  const maxOutputTokens = Number(selectedModel?.max_tokens);
  if (!Number.isSafeInteger(maxOutputTokens) || maxOutputTokens <= 0) {
    throw new Error(
      "Anthropic richiede il massimo di output per modello. Riapri il collegamento, ricarica i modelli disponibili e salvalo di nuovo.",
    );
  }
  return maxOutputTokens;
}

function getContinuationHistory(
  originalHistory: OnlineChatMessage[],
  partialAnswer: string,
): OnlineChatMessage[] {
  return [
    ...originalHistory,
    { role: "assistant", content: partialAnswer },
    { role: "user", content: CONTINUATION_PROMPT },
  ];
}

export async function generateOnlineReply(
  connection: APIConnection,
  history: OnlineChatMessage[],
  memoryContext = "",
): Promise<string> {
  const apiKey = await getOnlineAPIKey(connection.id);
  if (!apiKey)
    throw new Error(
      "Chiave API non disponibile: riapri il collegamento e salvala di nuovo.",
    );
  const systemPrompt = buildOnlineSystemPrompt(connection, memoryContext);
  const anthropicMaxTokens =
    connection.provider === "anthropic"
      ? await getAnthropicModelOutputLimit(connection, apiKey)
      : undefined;
  let answer = "";
  let geminiContinuationToken: string | undefined;

  while (true) {
    const requestHistory = geminiContinuationToken
      ? history
      : answer
        ? getContinuationHistory(history, answer)
        : history;
    let chunk = "";
    let stoppedAtOutputLimit = false;

    if (connection.provider === "gemini") {
      const contents = requestHistory.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));
      const requestBody = geminiContinuationToken
        ? { continuationToken: geminiContinuationToken }
        : {
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
          };
      const payload = await requestJSON(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(connection.modelId.replace(/^models\//, ""))}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(requestBody),
        },
        apiKey,
      );
      const candidate = payload.candidates?.[0];
      chunk =
        candidate?.content?.parts
          ?.map((part: any) => part.text ?? "")
          .join("") ?? "";
      stoppedAtOutputLimit =
        candidate?.finishReason === "MAX_TOKENS" ||
        candidate?.finishReason === "CONTINUATION";
      geminiContinuationToken =
        candidate?.finishReason === "CONTINUATION"
          ? candidate?.continuationToken
          : undefined;
      if (!chunk.trim() && !answer.trim())
        throw new Error("Il modello Gemini non ha restituito testo.");
    } else if (connection.provider === "anthropic") {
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
            model: connection.modelId,
            max_tokens: anthropicMaxTokens,
            system: systemPrompt,
            messages: requestHistory.map((message) => ({
              role: message.role,
              content: message.content,
            })),
          }),
        },
        apiKey,
      );
      chunk =
        payload.content?.map((part: any) => part.text ?? "").join("") ?? "";
      stoppedAtOutputLimit =
        payload.stop_reason === "max_tokens" ||
        payload.stop_reason === "pause_turn";
      if (!chunk.trim() && !answer.trim())
        throw new Error("Il modello Anthropic non ha restituito testo.");
    } else {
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
            model: connection.modelId,
            messages: [
              { role: "system", content: systemPrompt },
              ...requestHistory.map((message) => ({
                role: message.role,
                content: message.content,
              })),
            ],
            temperature: 0.5,
          }),
        },
        apiKey,
      );
      const choice = payload.choices?.[0];
      const content = choice?.message?.content;
      chunk = typeof content === "string" ? content : "";
      stoppedAtOutputLimit = choice?.finish_reason === "length";
      if (!chunk.trim() && !answer.trim())
        throw new Error("Il provider non ha restituito una risposta testuale.");
    }

    answer += chunk;
    if (!stoppedAtOutputLimit) return answer.trim();
    if (!chunk.trim()) {
      throw new Error(
        "Il provider ha segnalato un’interruzione ma non ha inviato altro testo da continuare.",
      );
    }
  }
}
