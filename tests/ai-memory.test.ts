import { describe, expect, it, vi } from "vitest";

import type { ChatConversation } from "../lib/chat-history";
import type { LocalModelSession, PromptMessage } from "../lib/llama-runtime";
import {
  addManualMemoryNote,
  AI_PERSONALITY_TRAITS,
  buildAIMemoryContext,
  createEmptyAIMemory,
  hasAtLeastTwoExchanges,
  isExplicitChatRecallRequest,
  MAX_USER_MEMORY_ITEMS,
  MAX_PERSONALITY_TRAITS,
  restoreAIMemory,
  setAIMemoryEnabled,
  summarizeConversationLocally,
  toggleAIPersonalityTrait,
  updateAIMemoryIdentity,
} from "../lib/ai-memory";

function chat(id = "chat-old"): ChatConversation {
  return {
    id,
    title: "Piano di lancio",
    updatedAt: Date.parse("2026-12-05T12:00:00Z"),
    summarizedMessageCount: 0,
    messages: [
      { id: "u1", role: "user", content: "Parliamo del piano di lancio a gennaio." },
      { id: "a1", role: "assistant", content: "Possiamo organizzarlo per fasi." },
      { id: "u2", role: "user", content: "Ricordati che preferisco risposte concise." },
      { id: "a2", role: "assistant", content: "Va bene, userò risposte concise." },
    ],
  };
}

function fakeSession(contents: string[]): LocalModelSession {
  let index = 0;
  return {
    tokenize: vi.fn(async (text: string) => text.trim() ? text.trim().split(/\s+/).map((_, i) => i) : []),
    detokenize: vi.fn(async () => ""),
    complete: vi.fn(async (_messages: PromptMessage[]) => ({ content: contents[index++] ?? "" })),
    stop: vi.fn(async () => undefined),
    release: vi.fn(async () => undefined),
  };
}

describe("Memoria AI locale", () => {
  it("ripristina in modo fail-safe e resta disattivata se la memoria non è attivata dall’utente", () => {
    expect(restoreAIMemory(null).enabled).toBe(false);
    expect(restoreAIMemory("non json").userMemory).toEqual([]);
    const restored = restoreAIMemory(JSON.stringify({ enabled: true, userMemory: [{ id: "n1", text: "Risposte brevi", source: "manual", createdAt: 1 }], chatSummaries: [] }));
    expect(restored.enabled).toBe(true);
    expect(restored.userMemory[0].text).toBe("Risposte brevi");
    expect(restored.identity.name).toBe("");
    expect(restored.personalityTraits).toEqual([]);
  });

  it("salva identità opzionale e consente al massimo cinque tratti validi", () => {
    let state = setAIMemoryEnabled(createEmptyAIMemory(), true);
    state = updateAIMemoryIdentity(state, {
      name: "  Fede  Mari ",
      surname: "Camigliano",
      schoolOrWork: "Founder",
      birthOrAge: "",
      hobbiesAndInterests: "AI, musica",
    });
    expect(state.identity.name).toBe("Fede Mari");
    for (const trait of AI_PERSONALITY_TRAITS.slice(0, MAX_PERSONALITY_TRAITS)) {
      state = toggleAIPersonalityTrait(state, trait);
    }
    expect(state.personalityTraits).toHaveLength(5);
    expect(toggleAIPersonalityTrait(state, AI_PERSONALITY_TRAITS[5])).toBe(state);
    const restored = restoreAIMemory(JSON.stringify(state));
    expect(restored.identity.surname).toBe("Camigliano");
    expect(restored.personalityTraits).toHaveLength(5);
  });

  it("limita il profilo a 15 voci e preserva le note manuali eliminabili", () => {
    let state = createEmptyAIMemory();
    for (let i = 0; i < MAX_USER_MEMORY_ITEMS; i++) state = addManualMemoryNote(state, `Nota ${i}`);
    const unchanged = addManualMemoryNote(state, "Nota ulteriore");
    expect(unchanged).toBe(state);
    expect(state.userMemory).toHaveLength(15);
  });

  it("non inietta né aggiorna nulla quando la memoria è OFF; contesto ON solo all’avvio o su richiamo", () => {
    const conversation = chat();
    const enabled = setAIMemoryEnabled(createEmptyAIMemory(), true);
    const recent = { ...enabled, chatSummaries: [{ conversationId: conversation.id, title: conversation.title, updatedAt: conversation.updatedAt, text: "Piano di lancio a gennaio." }] };
    const withProfile = addManualMemoryNote(enabled, "Preferisce risposte sintetiche");
    expect(buildAIMemoryContext(recent, "ciao", [conversation], "new", true)).toContain("ultime chat");
    expect(buildAIMemoryContext(withProfile, "ciao", [conversation], "new", true)).toContain("Note e preferenze");
    expect(buildAIMemoryContext(enabled, "ciao", [conversation], "new", false)).toBe("");
    expect(buildAIMemoryContext(setAIMemoryEnabled(withProfile, false), "ti ricordi il piano?", [conversation], "new", false)).toBe("");
  });

  it("combina identità, personalità, note e riepiloghi solo all’inizio di una nuova chat", () => {
    const conversation = chat();
    let state = setAIMemoryEnabled(createEmptyAIMemory(), true);
    state = updateAIMemoryIdentity(state, {
      name: "Fede", surname: "Camigliano", schoolOrWork: "Imprenditore", birthOrAge: "", hobbiesAndInterests: "AI",
    });
    state = toggleAIPersonalityTrait(state, "Diretto e conciso");
    state = addManualMemoryNote(state, "Preferisce esempi pratici");
    state = {
      ...state,
      chatSummaries: [{ conversationId: "old", title: "AI", updatedAt: conversation.updatedAt, text: "**Discussione** precedente" }],
    };
    const context = buildAIMemoryContext(state, "ciao", [], "new", true);
    expect(context).toContain("Identità utente: Nome: Fede; Cognome: Camigliano");
    expect(context).toContain("Personalità richiesta per l’AI: Diretto e conciso");
    expect(context).toContain("Note e preferenze: Preferisce esempi pratici");
    expect(context).toContain("Riepilogo ultime chat");
    expect(context).not.toContain("**Discussione**");
    expect(buildAIMemoryContext(state, "ciao", [], "new", false)).toBe("");
  });

  it("riconosce il richiamo esplicito e cerca estratti solo nell’archivio locale", () => {
    const prior = chat();
    const state = setAIMemoryEnabled(createEmptyAIMemory(), true);
    expect(isExplicitChatRecallRequest("Ti ricordi cosa ci siamo detti sul piano di lancio?" )).toBe(true);
    const context = buildAIMemoryContext(state, "Ti ricordi il piano di lancio?", [prior], "new", false);
    expect(context).toContain("archivio locale");
    expect(context).toContain("Parliamo del piano di lancio");
  });

  it("richiede due scambi e usa solo complete del modello locale per riepilogo e profilo", async () => {
    const conversation = chat();
    expect(hasAtLeastTwoExchanges(conversation)).toBe(true);
    expect(hasAtLeastTwoExchanges({ ...conversation, messages: conversation.messages.slice(0, 2) })).toBe(false);
    const state = setAIMemoryEnabled(createEmptyAIMemory(), true);
    const session = fakeSession(["Discussione sul piano di lancio a gennaio e preferenza per risposte concise.", "- Preferisce risposte concise\n- Sta pianificando il lancio a gennaio"]);
    const updated = await summarizeConversationLocally(session, conversation, state, 512);
    expect(session.complete).toHaveBeenCalledTimes(2);
    expect(updated.chatSummaries[0].text).toContain("piano di lancio");
    expect(updated.userMemory).toHaveLength(2);
    expect(updated.pendingConversationIds).toEqual([]);
  });
});
