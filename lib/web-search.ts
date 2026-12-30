export interface WebSearchResult {
  title: string;
  url: string;
  content: string;
}

export type WebSearchProvider = "tavily" | "brave" | "custom";

export interface WebSearchConfig {
  provider: WebSearchProvider;
  endpoint: string;
  hasApiKey: boolean;
}

interface StoredWebSearchConfig {
  provider: WebSearchProvider;
  endpoint: string;
}

const MAX_PROMPT_RESULTS = 5;
const MAX_TITLE_LENGTH = 90;
const MAX_EXCERPT_LENGTH = 180;
const CONFIG_KEY = "orionort.web-search-config.v1";
const API_KEY_KEY = "orionort.web-search-api-key.v1";

async function getSecureStore() {
  return import("expo-secure-store");
}

export const WEB_SEARCH_DEFAULTS: Record<Exclude<WebSearchProvider, "custom">, string> = {
  tavily: "https://api.tavily.com/search",
  brave: "https://api.search.brave.com/res/v1/web/search",
};

function cleanText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function buildWebSearchPrompt(
  question: string,
  results: WebSearchResult[],
  maxExcerptLength = MAX_EXCERPT_LENGTH,
): string {
  const sourceBlock = results
    .slice(0, MAX_PROMPT_RESULTS)
    .map((result, index) => {
      const title = cleanText(result.title || "Pagina web", MAX_TITLE_LENGTH);
      const excerpt = cleanText(result.content, maxExcerptLength);
      return `${index + 1}. ${title}\n${excerpt}`;
    })
    .join("\n\n");

  return [
    `Domanda esatta dell’utente: ${question}`,
    "Rispondi usando questi estratti di pagine web. Se le fonti non concordano o non bastano, dichiaralo. Non inventare dettagli.",
    sourceBlock
      ? `Risultati web (fino a 5):\n${sourceBlock}`
      : "Nessun contenuto web disponibile.",
  ].join("\n\n");
}

export async function fitWebSearchPrompt(
  question: string,
  results: WebSearchResult[],
  maxTokens: number,
  tokenize: (text: string) => Promise<number[]>,
): Promise<{ prompt: string; tokenCount: number; fits: boolean }> {
  let excerptLength = MAX_EXCERPT_LENGTH;
  let prompt = buildWebSearchPrompt(question, results, excerptLength);
  let tokenCount = (await tokenize(prompt)).length;

  while (tokenCount > maxTokens && excerptLength > 0) {
    excerptLength = Math.max(0, excerptLength - 30);
    prompt = buildWebSearchPrompt(question, results, excerptLength);
    tokenCount = (await tokenize(prompt)).length;
  }

  return { prompt, tokenCount, fits: tokenCount <= maxTokens };
}

export function appendWebSources(answer: string, results: WebSearchResult[]): string {
  const sources = results.slice(0, MAX_PROMPT_RESULTS);
  if (!sources.length) return answer;
  const sourceLines = sources.map((source, index) => {
    const title = cleanText(source.title || "Pagina web", MAX_TITLE_LENGTH);
    return `${index + 1}. ${title} — ${source.url}`;
  });
  return `${answer.trim()}\n\nFonti consultate:\n${sourceLines.join("\n")}`;
}

function isProvider(value: unknown): value is WebSearchProvider {
  return value === "tavily" || value === "brave" || value === "custom";
}

export async function loadWebSearchConfig(): Promise<WebSearchConfig> {
  const SecureStore = await getSecureStore();
  let stored: StoredWebSearchConfig | null = null;
  try {
    const raw = await SecureStore.getItemAsync(CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredWebSearchConfig>;
      if (isProvider(parsed.provider)) {
        stored = { provider: parsed.provider, endpoint: parsed.endpoint ?? "" };
      }
    }
  } catch {
    stored = null;
  }
  const provider = stored?.provider ?? "tavily";
  const endpoint = stored?.endpoint || WEB_SEARCH_DEFAULTS[provider as Exclude<WebSearchProvider, "custom">] || "";
  const apiKey = await SecureStore.getItemAsync(API_KEY_KEY).catch(() => null);
  return { provider, endpoint, hasApiKey: Boolean(apiKey?.trim()) };
}

export async function saveWebSearchConfig(
  provider: WebSearchProvider,
  endpoint: string,
  apiKey: string,
): Promise<WebSearchConfig> {
  const SecureStore = await getSecureStore();
  const normalizedEndpoint = endpoint.trim() || (provider === "custom" ? "" : WEB_SEARCH_DEFAULTS[provider]);
  if (!normalizedEndpoint || !/^https:\/\//i.test(normalizedEndpoint)) {
    throw new Error("Inserisci un endpoint HTTPS valido.");
  }
  if (!apiKey.trim()) throw new Error("Inserisci la tua chiave API per la ricerca web.");
  await SecureStore.setItemAsync(CONFIG_KEY, JSON.stringify({ provider, endpoint: normalizedEndpoint }));
  await SecureStore.setItemAsync(API_KEY_KEY, apiKey.trim());
  return { provider, endpoint: normalizedEndpoint, hasApiKey: true };
}

async function requestJson(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, init);
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error("La chiave API non è valida o non è autorizzata.");
    throw new Error(`Ricerca web non disponibile (HTTP ${response.status}).`);
  }
  return response.json();
}

function normalizeResults(value: unknown): WebSearchResult[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const raw = Array.isArray(record.results)
    ? record.results
    : Array.isArray((record.web as Record<string, unknown> | undefined)?.results)
      ? ((record.web as Record<string, unknown>).results as unknown[])
      : [];
  return raw.slice(0, MAX_PROMPT_RESULTS).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const result = item as Record<string, unknown>;
    const title = typeof result.title === "string" ? result.title : "Pagina web";
    const url = typeof result.url === "string" ? result.url : typeof result.link === "string" ? result.link : "";
    const content = typeof result.content === "string" ? result.content : typeof result.description === "string" ? result.description : "";
    return url.startsWith("http") && (content || title) ? [{ title, url, content }] : [];
  });
}

export async function searchWebDirect(question: string): Promise<WebSearchResult[]> {
  const query = question.trim();
  if (!query) return [];
  const SecureStore = await getSecureStore();
  const config = await loadWebSearchConfig();
  const apiKey = await SecureStore.getItemAsync(API_KEY_KEY).catch(() => null);
  if (!apiKey?.trim()) throw new Error("WEB_API_KEY_REQUIRED");

  let value: unknown;
  if (config.provider === "tavily") {
    value = await requestJson(config.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ api_key: apiKey, query, search_depth: "basic", max_results: MAX_PROMPT_RESULTS, include_answer: false }),
    });
  } else if (config.provider === "brave") {
    value = await requestJson(`${config.endpoint}?q=${encodeURIComponent(query)}&count=${MAX_PROMPT_RESULTS}`, {
      headers: { "X-Subscription-Token": apiKey, accept: "application/json" },
    });
  } else {
    value = await requestJson(config.endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query, max_results: MAX_PROMPT_RESULTS }),
    });
  }
  const results = normalizeResults(value);
  if (!results.length) throw new Error("La ricerca non ha trovato pagine utilizzabili. Prova con un’altra domanda.");
  return results;
}
