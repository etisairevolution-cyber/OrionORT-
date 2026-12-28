import { describe, expect, it } from "vitest";

import type { ChatConversation } from "../lib/chat-history";
import {
  addManualMemoryNote,
  AI_PERSONALITY_TRAITS,
  buildAIMemoryContext,
  createEmptyAIMemory,
  extractExplicitRememberNote,
  isExplicitChatRecallRequest,
  MAX_USER_MEMORY_ITEMS,
  MAX_PERSONALITY_TRAITS,
  restoreAIMemory,
  setApiMemoryEnabled,
  setLocalMemoryEnabled,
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

describe("Memoria AI locale v2 (due interruttori, solo note manuali)", () => {
  it("migra dalla v1: conserva identità/personalità/note manuali, elimina automatiche e riepiloghi, Memoria API spenta", () => {
    const legacy = JSON.stringify({
      enabled: true,
      identity: { name: "Fede", surname: "Mari", schoolOrWork: "Founder", birthOrAge: "", hobbiesAndInterests: "AI" },
      personalityTraits: ["Diretto e conciso"],
      userMemory: [
        { id: "m1", text: "Nota mia manuale", source: "manual", createdAt: 1 },
        { id: "a1", text: "Ricordo inventato dal modello", source: "automatic", createdAt: 2 },
      ],
      chatSummaries: [{ conversationId: "old", title: "AI", updatedAt: 123, text: "vecchio riepilogo" }],
      pendingConversationIds: ["old"],
    });
    const restored = restoreAIMemory(legacy);
    expect(restored.version).toBe(2);
    expect(restored.localEnabled).toBe(true);
    expect(restored.apiEnabled).toBe(false);
    expect(restored.identity.name).toBe("Fede");
    expect(restored.personalityTraits).toEqual(["Diretto e conciso"]);
    expect(restored.userMemory).toHaveLength(1);
    expect(restored.userMemory[0].text).toBe("Nota mia manuale");
    expect(restored.userMemory[0].source).toBe("manual");
    expect("chatSummaries" in restored).toBe(false);
    expect("pendingConversationIds" in restored).toBe(false);
  });

  it("resta spenta di default e separa i due interruttori", () => {
    const empty = restoreAIMemory(null);
    expect(empty.localEnabled).toBe(false);
    expect(empty.apiEnabled).toBe(false);
    expect(restoreAIMemory("non json").userMemory).toEqual([]);

    let state = setLocalMemoryEnabled(createEmptyAIMemory(), true);
    expect(state.localEnabled).toBe(true);
    expect(state.apiEnabled).toBe(false);
    state = setApiMemoryEnabled(state, true);
    expect(state.apiEnabled).toBe(true);
    state = setLocalMemoryEnabled(state, false);
    expect(state.localEnabled).toBe(false);
    expect(state.apiEnabled).toBe(true);
  });

  it("salva identità opzionale e consente al massimo cinque tratti validi", () => {
    let state = setLocalMemoryEnabled(createEmptyAIMemory(), true);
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
  });

  it("note solo manuali: massimo 15, niente aggiunte automatiche via API del modulo", () => {
    let state = createEmptyAIMemory();
    for (let i = 0; i < MAX_USER_MEMORY_ITEMS; i++) state = addManualMemoryNote(state, `Nota ${i}`);
    expect(addManualMemoryNote(state, "Nota ulteriore")).toBe(state);
    expect(state.userMemory).toHaveLength(15);
    expect(state.userMemory.every((item) => item.source === "manual")).toBe(true);
  });

  it("‘ricordati che…’ in chat diventa nota solo su richiesta esplicita dell'utente", () => {
    expect(extractExplicitRememberNote("Ricordati che preferisco risposte brevi")).toBe("preferisco risposte brevi");
    expect(extractExplicitRememberNote("ricordati: la riunione è alle 9.")).toBe("la riunione è alle 9");
    expect(extractExplicitRememberNote("Salva che mi chiamo Fede")).toBe("mi chiamo Fede");
    expect(extractExplicitRememberNote("Preferisco risposte brevi")).toBeNull();
    expect(extractExplicitRememberNote("Cosa ricordi di me?")).toBeNull();
    expect(extractExplicitRememberNote("ricordati")).toBeNull();
  });

  it("contesto a OGNI messaggio per lo scope attivo; mai quando il suo interruttore è spento", () => {
    const conversation = chat();
    let state = setLocalMemoryEnabled(createEmptyAIMemory(), true);
    state = updateAIMemoryIdentity(state, {
      name: "Fede", surname: "Camigliano", schoolOrWork: "Imprenditore", birthOrAge: "", hobbiesAndInterests: "AI",
    });
    state = toggleAIPersonalityTrait(state, "Diretto e conciso");
    state = addManualMemoryNote(state, "Preferisce esempi pratici");

    // Qualsiasi messaggio (non solo il primo) riceve la memoria locale.
    expect(buildAIMemoryContext(state, "ciao", [conversation], "new", "local")).toContain("Identità utente: Nome: Fede");
    expect(buildAIMemoryContext(state, "secondo messaggio qualunque", [conversation], "new", "local")).toContain("Preferisce esempi pratici");
    expect(buildAIMemoryContext(state, "altro messaggio", [conversation], "new", "local")).toContain("Diretto e conciso");
    // Scope API spento: niente memoria verso i provider online.
    expect(buildAIMemoryContext(state, "ciao", [conversation], "new", "api")).toBe("");
    // Con API attiva, stessa memoria ma solo nello scope api.
    const withApi = setApiMemoryEnabled(state, true);
    expect(buildAIMemoryContext(withApi, "ciao", [conversation], "new", "api")).toContain("Preferisce esempi pratici");
    // Entrambi spenti: niente iniezione in nessuno scope.
    const off = createEmptyAIMemory();
    const withNote = addManualMemoryNote(off, "Nota");
    expect(buildAIMemoryContext(withNote, "ti ricordi il piano?", [conversation], "new", "local")).toBe("");
    expect(buildAIMemoryContext(withNote, "ti ricordi il piano?", [conversation], "new", "api")).toBe("");
  });

  it("vecchie chat: solo su richiamo esplicito, solo estratti pertinenti dai messaggi originali (niente sintesi)", () => {
    const prior = chat();
    const other = {
      ...chat("chat-other"),
      title: "Ricetta pasta",
      messages: [
        { id: "u9", role: "user" as const, content: "Come si fa la pasta fresca?" },
        { id: "a9", role: "assistant" as const, content: "Impasta farina e uova." },
      ],
    };
    const state = setLocalMemoryEnabled(createEmptyAIMemory(), true);

    expect(isExplicitChatRecallRequest("Ti ricordi cosa ci siamo detti sul piano di lancio?")).toBe(true);
    // Senza richiesta esplicita: nessuna vecchia chat, anche se pertinente.
    expect(buildAIMemoryContext(state, "parliamo del piano di lancio", [prior, other], "new", "local")).toBe("");
    // Con richiesta esplicita: solo la chat pertinente, solo gli estratti che matchano.
    const context = buildAIMemoryContext(state, "Ti ricordi il piano di lancio?", [prior, other], "new", "local");
    expect(context).toContain("vecchie chat");
    expect(context).toContain("Parliamo del piano di lancio a gennaio.");
    expect(context).not.toContain("pasta fresca");
    // La chat attiva non viene mai richiamata come “vecchia chat”.
    const selfOnly = buildAIMemoryContext(state, "Ti ricordi il piano di lancio?", [prior], prior.id, "local");
    expect(selfOnly).toBe("");
  });
});
