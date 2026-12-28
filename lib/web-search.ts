export interface WebSearchResult {
  title: string;
  url: string;
  content: string;
}

const MAX_PROMPT_RESULTS = 5;
const MAX_TITLE_LENGTH = 90;
const MAX_EXCERPT_LENGTH = 180;

function cleanText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/** Keeps the exact question first and supplies short excerpts for small local contexts. */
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

export function appendWebSources(
  answer: string,
  results: WebSearchResult[],
): string {
  const sources = results.slice(0, MAX_PROMPT_RESULTS);
  if (!sources.length) return answer;
  const sourceLines = sources.map((source, index) => {
    const title = cleanText(source.title || "Pagina web", MAX_TITLE_LENGTH);
    return `${index + 1}. ${title} — ${source.url}`;
  });
  return `${answer.trim()}\n\nFonti consultate:\n${sourceLines.join("\n")}`;
}

/**
 * Ricerca web diretta dall'app, senza account e senza chiave nell'APK:
 * usa l'endpoint HTML pubblico di DuckDuckGo e ne estrae i primi risultati.
 * Niente login, niente quota legata a un profilo.
 */
export async function searchWebDirect(question: string): Promise<WebSearchResult[]> {
  const query = question.trim();
  if (!query) return [];
  let html: string;
  try {
    const response = await fetch(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
      {
        headers: {
          "user-agent":
            "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
          accept: "text/html",
        },
      },
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    html = await response.text();
  } catch {
    throw new Error(
      "Nessuna connessione Internet raggiungibile per la ricerca. Attiva Wi-Fi o rete dati e riprova.",
    );
  }
  const results: WebSearchResult[] = [];
  const anchorPattern = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  const snippetPattern = /<a[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  const decode = (value: string) =>
    value
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  const snippets: string[] = [];
  let snippetMatch: RegExpExecArray | null;
  while ((snippetMatch = snippetPattern.exec(html)) !== null) {
    snippets.push(decode(snippetMatch[1]));
  }
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = anchorPattern.exec(html)) !== null && results.length < MAX_PROMPT_RESULTS) {
    const rawHref = match[1];
    let url = rawHref;
    try {
      const parsed = new URL(rawHref, "https://html.duckduckgo.com");
      const uddg = parsed.searchParams.get("uddg");
      url = uddg ?? parsed.toString();
    } catch {
      continue;
    }
    const title = decode(match[2]);
    const content = snippets[index] ?? "";
    index += 1;
    if (title && content && /^https?:\/\//i.test(url)) {
      results.push({ title, url, content });
    }
  }
  if (!results.length) {
    throw new Error("La ricerca non ha trovato pagine utilizzabili. Prova con un’altra domanda.");
  }
  return results;
}
