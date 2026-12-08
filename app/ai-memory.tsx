import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AI_MEMORY_STORAGE_KEY,
  AI_MEMORY_CLEARED_CHAT_SUMMARIES_KEY,
  CHAT_HISTORY_STORAGE_KEY,
  addManualMemoryNote,
  AI_PERSONALITY_TRAITS,
  createEmptyAIMemory,
  createEmptyAIMemoryIdentity,
  removeChatMemorySummary,
  removeUserMemoryItem,
  restoreAIMemory,
  setAIMemoryEnabled,
  toggleAIPersonalityTrait,
  updateAIMemoryIdentity,
  type AIMemoryIdentity,
  type AIMemoryState,
} from "@/lib/ai-memory";
import { markdownToPlainText } from "@/lib/chat-markdown";

export default function AIMemoryScreen() {
  const insets = useSafeAreaInsets();
  const [memory, setMemory] = useState<AIMemoryState>(createEmptyAIMemory());
  const [identityDraft, setIdentityDraft] = useState<AIMemoryIdentity>(createEmptyAIMemoryIdentity());
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(AI_MEMORY_STORAGE_KEY)
      .then((raw) => {
        if (mounted) {
          const restored = restoreAIMemory(raw);
          setMemory(restored);
          setIdentityDraft(restored.identity);
        }
      })
      .catch(() => setError("Non riesco a leggere la memoria locale."))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  const save = useCallback(async (next: AIMemoryState) => {
    setSaving(true);
    setError("");
    try {
      await AsyncStorage.setItem(AI_MEMORY_STORAGE_KEY, JSON.stringify(next));
      setMemory(next);
    } catch {
      setError("Salvataggio sul dispositivo non riuscito. Controlla lo spazio disponibile.");
    } finally {
      setSaving(false);
    }
  }, []);

  const addNote = () => {
    const next = addManualMemoryNote(memory, note);
    if (next === memory) {
      setError(memory.userMemory.length >= 15 && !memory.userMemory.some((item) => item.source === "automatic")
        ? "Hai già raggiunto il massimo di 15 ricordi manuali. Elimina una voce per aggiungerne un’altra."
        : "Inserisci una nota nuova e non vuota.");
      return;
    }
    setNote("");
    void save(next);
  };

  const saveIdentity = () => {
    void save(updateAIMemoryIdentity(memory, identityDraft));
  };

  const toggleTrait = (trait: (typeof AI_PERSONALITY_TRAITS)[number]) => {
    const next = toggleAIPersonalityTrait(memory, trait);
    if (next === memory) {
      setError("Puoi selezionare al massimo 5 tratti. Deselezionane uno per aggiungerne un altro.");
      return;
    }
    void save(next);
  };

  const clearEverything = async () => {
    setError("");
    try {
      const cleared = { ...createEmptyAIMemory(), enabled: memory.enabled };
      await AsyncStorage.setItem(AI_MEMORY_STORAGE_KEY, JSON.stringify(cleared));
      const rawHistory = await AsyncStorage.getItem(CHAT_HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsed: unknown = JSON.parse(rawHistory);
        if (parsed && typeof parsed === "object" && Array.isArray((parsed as { conversations?: unknown }).conversations)) {
          const stored = parsed as { conversations: Record<string, unknown>[]; [key: string]: unknown };
          const conversations = stored.conversations.map((conversation) => {
            const clearedConversation = { ...conversation };
            delete clearedConversation.summary;
            return { ...clearedConversation, summarizedMessageCount: 0 };
          });
          await AsyncStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify({ ...stored, conversations }));
          await AsyncStorage.setItem(AI_MEMORY_CLEARED_CHAT_SUMMARIES_KEY, "true");
        }
      }
      setMemory(cleared);
    } catch {
      setError("Non è stato possibile cancellare tutti i riepiloghi locali.");
    }
  };

  const confirmClear = () => {
    const prompt = "Verranno cancellati identità, personalità AI, note, ricordi e riepiloghi, inclusi quelli interni usati per comprimere il contesto. Le chat originali non verranno eliminate.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(prompt)) void clearEverything();
      return;
    }
    Alert.alert("Svuotare la Memoria AI?", prompt, [
      { text: "Annulla", style: "cancel" },
      { text: "Svuota memoria", style: "destructive", onPress: () => void clearEverything() },
    ]);
  };

  const formatDate = (time: number) => new Date(time).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Indietro"><Ionicons name="arrow-back" size={20} color="#E7EAF4" /></Pressable>
          <View style={styles.headerCopy}><Text style={styles.eyebrow}>PRIVACY SUL DISPOSITIVO</Text><Text style={styles.title}>Memoria AI</Text></View>
          <Ionicons name="bulb-outline" size={22} color="#C3C0FF" />
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}>
          <View style={styles.privacyCard}>
            <View style={styles.privacyIcon}><Ionicons name="phone-portrait-outline" size={20} color="#78DFC0" /></View>
            <Text style={styles.cardTitle}>Solo su questo telefono</Text>
            <Text style={styles.body}>Identità, tratti, note, ricordi e riepiloghi sono salvati localmente e non vengono sincronizzati sui server di OrionORT. Non sono inviati a Ricerca sul web: Jina riceve soltanto la domanda digitata. Il contesto viene aggiunto solo al prompt del modello locale. Backup automatici Android disattivati; AsyncStorage è escluso dai backup iCloud per impostazione predefinita.</Text>
          </View>
          <View style={styles.toggleCard}>
            <View style={styles.toggleCopy}><Text style={styles.cardTitle}>Usa la Memoria AI</Text><Text style={styles.muted}>{memory.enabled ? "I ricordi pertinenti vengono usati nei prompt locali." : "Disattivata: non viene inserita né aggiornata."}</Text></View>
            {loading ? <ActivityIndicator color="#A6A5F4" /> : <Switch value={memory.enabled} onValueChange={(value) => void save(setAIMemoryEnabled(memory, value))} trackColor={{ false: "#384154", true: "#6259E8" }} thumbColor="#FFFFFF" accessibilityLabel="Attiva Memoria AI" />}
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Identità</Text><Text style={styles.localBadge}>Solo sul dispositivo</Text></View>
          <View style={styles.identityCard}>
            <IdentityField label="Nome" value={identityDraft.name} placeholder="Il tuo nome" onChangeText={(name) => setIdentityDraft((current) => ({ ...current, name }))} maxLength={100} />
            <IdentityField label="Cognome" value={identityDraft.surname} placeholder="Il tuo cognome" onChangeText={(surname) => setIdentityDraft((current) => ({ ...current, surname }))} maxLength={100} />
            <IdentityField label="Scuola / Lavoro" value={identityDraft.schoolOrWork} placeholder="Es. studente, professione" onChangeText={(schoolOrWork) => setIdentityDraft((current) => ({ ...current, schoolOrWork }))} maxLength={160} />
            <IdentityField label="Data di nascita / Età" value={identityDraft.birthOrAge} placeholder="Facoltativo" onChangeText={(birthOrAge) => setIdentityDraft((current) => ({ ...current, birthOrAge }))} maxLength={80} />
            <IdentityField label="Hobby e interessi" value={identityDraft.hobbiesAndInterests} placeholder="Cosa ti piace fare o seguire?" onChangeText={(hobbiesAndInterests) => setIdentityDraft((current) => ({ ...current, hobbiesAndInterests }))} maxLength={300} multiline />
            <Pressable onPress={saveIdentity} disabled={saving || loading} style={[styles.saveIdentityButton, (saving || loading) && styles.disabled]}>
              <Ionicons name="save-outline" size={16} color="#FFFFFF" />
              <Text style={styles.saveIdentityText}>{saving ? "Salvataggio…" : "Salva identità"}</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Personalità AI</Text><Text style={styles.counter}>{memory.personalityTraits.length}/5 selezionati</Text></View>
          <Text style={styles.muted}>Scegli fino a 5 tratti. Le preferenze si applicano quando la Memoria AI è attiva.</Text>
          <View style={styles.traitGrid}>
            {AI_PERSONALITY_TRAITS.map((trait) => {
              const selected = memory.personalityTraits.includes(trait);
              const disabled = !selected && memory.personalityTraits.length >= 5;
              return (
                <Pressable key={trait} onPress={() => toggleTrait(trait)} disabled={disabled || saving || loading} accessibilityRole="button" accessibilityState={{ selected, disabled: disabled || saving || loading }} style={[styles.traitChip, selected && styles.traitChipSelected, disabled && styles.traitChipDisabled]}>
                  {selected ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                  <Text style={[styles.traitText, selected && styles.traitTextSelected]}>{trait}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Note e preferenze</Text><Text style={styles.counter}>{memory.userMemory.length}/15</Text></View>
          <Text style={styles.muted}>Note manuali e ricordi sintetici. Puoi rimuovere ogni voce singolarmente.</Text>
          {loading ? <ActivityIndicator color="#A6A5F4" style={{ margin: 20 }} /> : memory.userMemory.length ? memory.userMemory.map((item) => (
            <View key={item.id} style={styles.itemCard}><View style={styles.itemText}><Text style={styles.body}>{item.text}</Text><Text style={styles.meta}>{item.source === "manual" ? "Nota manuale" : "Ricordo automatico"}</Text></View><Pressable onPress={() => void save(removeUserMemoryItem(memory, item.id))} accessibilityLabel="Elimina ricordo"><Ionicons name="close-circle-outline" size={21} color="#A8B2C3" /></Pressable></View>
          )) : <Text style={styles.empty}>Nessun ricordo salvato.</Text>}

          <Text style={styles.sectionTitle}>Aggiungi una nota</Text>
          <View style={styles.noteComposer}><TextInput value={note} onChangeText={setNote} placeholder="Es. Preferisco risposte sintetiche" placeholderTextColor="#77839A" style={styles.input} maxLength={500} multiline /><Pressable onPress={addNote} disabled={saving || !note.trim()} style={[styles.addButton, (!note.trim() || saving) && styles.disabled]} accessibilityLabel="Aggiungi nota"><Ionicons name="add" size={20} color="#FFFFFF" /></Pressable></View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Riepiloghi delle chat</Text><Text style={styles.counter}>{memory.chatSummaries.length}</Text></View>
          <Text style={styles.muted}>Sintesi brevi delle conversazioni con almeno due scambi. Le chat originali restano nell’archivio locale.</Text>
          {memory.chatSummaries.length ? memory.chatSummaries.map((item) => (
            <View key={item.conversationId} style={styles.summaryCard}><View style={styles.summaryTop}><Text style={styles.summaryTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.meta}>{formatDate(item.updatedAt)}</Text></View><Text style={styles.body}>{markdownToPlainText(item.text)}</Text><Pressable onPress={() => void save(removeChatMemorySummary(memory, item.conversationId))} style={styles.deleteSummary}><Ionicons name="trash-outline" size={15} color="#FF9EA9" /><Text style={styles.deleteText}>Elimina riepilogo</Text></Pressable></View>
          )) : <Text style={styles.empty}>Nessun riepilogo ancora. Verrà creato localmente quando chiudi o cambi una chat con almeno due scambi e la memoria è attiva.</Text>}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable onPress={confirmClear} disabled={saving || loading} style={styles.clearButton}><Ionicons name="trash-outline" size={17} color="#FF9EA9" /><Text style={styles.clearText}>Svuota tutta la Memoria AI</Text></Pressable>
          <Text style={styles.footer}>La cancellazione dei riepiloghi non elimina i messaggi originali della cronologia. Modulo “Configurazione automatica” invariato.</Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function IdentityField({
  label,
  value,
  placeholder,
  onChangeText,
  maxLength,
  multiline = false,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  multiline?: boolean;
}) {
  return (
    <View style={styles.identityField}>
      <Text style={styles.identityLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#77839A"
        maxLength={maxLength}
        multiline={multiline}
        style={[styles.identityInput, multiline && styles.identityInputMultiline]}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = {
  safe: { flex: 1 as const, backgroundColor: "#090F1B" }, screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 12 },
  back: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const }, headerCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 }, title: { color: "#F1F3F8", fontSize: 23, fontWeight: "700" as const, marginTop: 3 }, content: { paddingHorizontal: 18, gap: 11 },
  localBadge: { color: "#78DFC0", fontSize: 9, fontWeight: "700" as const, borderWidth: 1, borderColor: "#28564B", backgroundColor: "#132D29", borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  identityCard: { padding: 13, borderRadius: 16, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", gap: 10 },
  identityField: { gap: 5 },
  identityLabel: { color: "#A9B3C5", fontSize: 10, fontWeight: "600" as const },
  identityInput: { minHeight: 42, borderWidth: 1, borderColor: "#30394D", borderRadius: 11, color: "#E7EAF4", backgroundColor: "#0D1421", fontSize: 12, paddingHorizontal: 11, paddingVertical: 8 },
  identityInputMultiline: { minHeight: 68, textAlignVertical: "top" as const },
  saveIdentityButton: { minHeight: 42, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, borderRadius: 12, backgroundColor: "#6259E8", marginTop: 2 },
  saveIdentityText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" as const },
  traitGrid: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 7 },
  traitChip: { minHeight: 34, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 4, borderRadius: 18, borderWidth: 1, borderColor: "#333D53", backgroundColor: "#111A29", paddingHorizontal: 10, paddingVertical: 6 },
  traitChipSelected: { borderColor: "#7169ED", backgroundColor: "#302C63" },
  traitChipDisabled: { opacity: 0.38 },
  traitText: { color: "#B5BED0", fontSize: 10, fontWeight: "500" as const },
  traitTextSelected: { color: "#FFFFFF", fontWeight: "700" as const },
  privacyCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#2D4650", backgroundColor: "#111C27", gap: 8 }, privacyIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#18312E", alignItems: "center" as const, justifyContent: "center" as const },
  cardTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "700" as const }, body: { color: "#B7C0D0", fontSize: 11, lineHeight: 17 }, muted: { color: "#8995AA", fontSize: 10, lineHeight: 15 }, toggleCard: { minHeight: 68, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629", gap: 12 }, toggleCopy: { flex: 1, gap: 4 },
  sectionHeading: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, marginTop: 8 }, sectionTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "700" as const }, counter: { color: "#C3C0FF", fontSize: 10, fontWeight: "700" as const },
  itemCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" }, itemText: { flex: 1, gap: 5 }, meta: { color: "#7F8BA0", fontSize: 9 }, empty: { color: "#8995AA", fontSize: 10, lineHeight: 16, padding: 11, borderRadius: 13, backgroundColor: "#111A29" },
  noteComposer: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingLeft: 12, paddingRight: 7, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#111A29" }, input: { flex: 1, minHeight: 42, maxHeight: 96, color: "#E7EAF4", fontSize: 11, paddingVertical: 8 }, addButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#6259E8", alignItems: "center" as const, justifyContent: "center" as const }, disabled: { opacity: 0.45 },
  summaryCard: { padding: 13, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", gap: 8 }, summaryTop: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 8 }, summaryTitle: { flex: 1, color: "#E4E9F3", fontSize: 11, fontWeight: "700" as const }, deleteSummary: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5, alignSelf: "flex-start" as const }, deleteText: { color: "#FF9EA9", fontSize: 9, fontWeight: "600" as const },
  error: { color: "#FF9EA9", fontSize: 10, lineHeight: 15 }, clearButton: { minHeight: 45, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 13, borderWidth: 1, borderColor: "#61343D", backgroundColor: "#27191F", marginTop: 5 }, clearText: { color: "#FF9EA9", fontSize: 11, fontWeight: "700" as const }, footer: { color: "#768198", fontSize: 9, lineHeight: 14, marginBottom: 12 },
};
