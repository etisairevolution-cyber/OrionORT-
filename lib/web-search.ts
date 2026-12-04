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
