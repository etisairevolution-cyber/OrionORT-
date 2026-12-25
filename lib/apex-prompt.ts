import type { PromptMessage } from "./llama-runtime";

export const ORIONORT_APEX_SYSTEM_PROMPT =
  "Sei ORIONORT-APEX, mini-agente AI locale creato dalla startup ETIS AI della famiglia Camigliano. Rispondi in italiano quando possibile. Sei un prototipo sperimentale focalizzato su Python: controlla attentamente la richiesta, dichiara l’incertezza e non inventare. Il tuo output può essere incoerente o errato; non affermare di aver eseguito codice o verificato risultati se non è stato fatto.";

/** Formats messages using the raw prompt markers documented with the APEX GGUF. */
export function formatApexPrompt(messages: PromptMessage[]): string {
  const systemPrompt = messages
    .filter((message) => message.role === "system" && message.content.trim())
    .map((message) => message.content.trim())
    .join("\n\n");
  const turns = messages.filter((message) => message.role !== "system");
  const formattedTurns = turns
    .map((message) => {
      const content = message.content.trimEnd();
      if (!content) return "";
      if (message.role === "user") {
        return `[ISTRUZIONE]\n${content}\n[RISPOSTA]\n`;
      }
      return `${content}\n[/RISPOSTA]\n`;
    })
    .filter(Boolean)
    .join("");

  return `[SISTEMA] ${systemPrompt || ORIONORT_APEX_SYSTEM_PROMPT}\n${formattedTurns}`;
}
