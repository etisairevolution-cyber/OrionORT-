import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AI_MEMORY_STORAGE_KEY,
  MAX_USER_MEMORY_ITEMS,
  addManualMemoryNote,
  AI_PERSONALITY_TRAITS,
  createEmptyAIMemory,
  createEmptyAIMemoryIdentity,
  loadAIMemory,
  removeUserMemoryItem,
  setApiMemoryEnabled,
  setLocalMemoryEnabled,
  toggleAIPersonalityTrait,
  updateAIMemoryIdentity,
  type AIMemoryIdentity,
  type AIMemoryState,
} from "@/lib/ai-memory";

export default function AIMemoryScreen() {
  const insets = useSafeAreaInsets();
  const [memory, setMemory] = useState<AIMemoryState>(createEmptyAIMemory());
  const [identityDraft, setIdentityDraft] = useState<AIMemoryIdentity>(createEmptyAIMemoryIdentity());
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [apiWarningsOpen, setApiWarningsOpen] = useState(false);
  const [localWarningsOpen, setLocalWarningsOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadAIMemory((key) => AsyncStorage.getItem(key))
      .then((restored) => {
        if (!mounted) return;
        setMemory(restored);
        setIdentityDraft(restored.identity);
        // Migrazione silenziosa v1 → v2: salva subito il nuovo formato
        // (note automatiche eliminate, riepiloghi scartati, Memoria API spenta).
        void AsyncStorage.setItem(AI_MEMORY_STORAGE_KEY, JSON.stringify(restored)).catch(() => undefined);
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
      setError(memory.userMemory.length >= MAX_USER_MEMORY_ITEMS
        ? `Hai già raggiunto il massimo di ${MAX_USER_MEMORY_ITEMS} note manuali. Elimina una voce per aggiungerne un’altra.`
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
      const cleared = {
        ...createEmptyAIMemory(),
        localEnabled: memory.localEnabled,
        apiEnabled: memory.apiEnabled,
      };
      await AsyncStorage.setItem(AI_MEMORY_STORAGE_KEY, JSON.stringify(cleared));
      setMemory(cleared);
      setIdentityDraft(createEmptyAIMemoryIdentity());
    } catch {
      setError("Non è stato possibile cancellare la Memoria AI.");
    }
  };

  const confirmClear = () => {
    const prompt = "Verranno cancellati identità, personalità AI e note manuali. Gli interruttori Memoria AI locale / Memoria API restano come sono. Le chat originali non verranno eliminate.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(prompt)) void clearEverything();
      return;
    }
    Alert.alert("Svuotare la Memoria AI?", prompt, [
      { text: "Annulla", style: "cancel" },
      { text: "Svuota memoria", style: "destructive", onPress: () => void clearEverything() },
    ]);
  };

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
            <Text style={styles.body}>Identità, tratti e note sono salvati localmente e non vengono sincronizzati sui server di OrionORT. Vengono aggiunti al contesto dei modelli solo quando il rispettivo interruttore è attivo: i modelli locali li vedono restando sul dispositivo; con “Memoria API” attiva li riceve anche il provider online che hai configurato. Le vecchie chat non vengono mai inserite in automatico: solo quando le chiedi tu (“ti ricordi…”) vengono cercati gli estratti pertinenti nei messaggi originali già salvati.</Text>
          </View>

          <View style={styles.toggleCard}>
            <View style={styles.toggleCopy}>
              <Text style={styles.cardTitle}>Memoria AI locale</Text>
              <Text style={styles.muted}>{memory.localEnabled ? "I modelli sul telefono ricevono identità, personalità e note a ogni messaggio." : "Disattivata: i modelli locali non ricevono la memoria."}</Text>
              <Pressable onPress={() => setLocalWarningsOpen((open) => !open)} style={styles.warningToggle} accessibilityRole="button" accessibilityState={{ expanded: localWarningsOpen }}>
                <Ionicons name={localWarningsOpen ? "chevron-down" : "chevron-forward"} size={15} color="#F1C978" />
                <Text style={styles.warningToggleText}>Avvertenze e come funziona</Text>
              </Pressable>
              {localWarningsOpen ? (
                <Text style={styles.warningBody}>
                  • I dati restano sul telefono: con i modelli locali il contesto non esce dal dispositivo.{"\n"}
                  • A ogni messaggio il modello locale riceve identità, tratti di personalità e le tue note manuali.{"\n"}
                  • Le vecchie chat entrano solo se le chiedi tu (“ti ricordi…”, “cosa ci siamo detti su…”): vengono inseriti solo gli estratti pertinenti, non tutti i messaggi.{"\n"}
                  • Le note sono solo manuali: il modello non le crea, non le modifica e non le cancella mai da solo. In chat, “ricordati che…” salva una nota solo perché lo hai chiesto tu.{"\n"}
                  • Quando una chat diventa lunghissima, le parti vecchie vengono compresse in background per farla stare nella finestra del modello: l’invio non aspetta mai.
                </Text>
              ) : null}
            </View>
            {loading ? <ActivityIndicator color="#A6A5F4" /> : <Switch value={memory.localEnabled} onValueChange={(value) => void save(setLocalMemoryEnabled(memory, value))} trackColor={{ false: "#384154", true: "#6259E8" }} thumbColor="#FFFFFF" accessibilityLabel="Attiva Memoria AI locale" />}
          </View>

          <View style={styles.toggleCard}>
            <View style={styles.toggleCopy}>
              <Text style={styles.cardTitle}>Memoria API</Text>
              <Text style={styles.muted}>{memory.apiEnabled ? "I modelli online ricevono identità, personalità e note a ogni messaggio." : "Spenta di partenza: i provider online non ricevono la memoria."}</Text>
              <Pressable onPress={() => setApiWarningsOpen((open) => !open)} style={styles.warningToggle} accessibilityRole="button" accessibilityState={{ expanded: apiWarningsOpen }}>
                <Ionicons name={apiWarningsOpen ? "chevron-down" : "chevron-forward"} size={15} color="#F1C978" />
                <Text style={styles.warningToggleText}>Avvertenze — leggi prima di attivare</Text>
              </Pressable>
              {apiWarningsOpen ? (
                <Text style={styles.warningBody}>
                  • ATTENZIONE: con “Memoria API” attiva, identità, tratti di personalità e note manuali escono dal telefono e vengono inviati al provider online che hai configurato (OpenAI, Gemini, Anthropic, OpenRouter, ecc.), insieme a ogni messaggio.{"\n"}
                  • Quei dati vengono trattati secondo la privacy policy, i termini e le eventuali policy di conservazione del provider: OrionORT non può cancellarli dai loro server né controllarne l’uso.{"\n"}
                  • Non inserire mai in identità o note password, codici, dati sanitari/finanziari o informazioni che non vuoi condividere con un servizio esterno.{"\n"}
                  • Più contesto invii, più token consumi: possono applicarsi costi e limiti del tuo piano API.{"\n"}
                  • Le vecchie chat entrano solo su tua richiesta (“ti ricordi…”): in quel caso anche gli estratti pertinenti vengono inviati al provider.{"\n"}
                  • Le note restano solo manuali: il modello non le crea né le modifica da solo.{"\n"}
                  • Per fermare subito l’invio, spegni questo interruttore: dal momento dello spegnimento nessun dato di memoria verrà più incluso nelle richieste online.
                </Text>
              ) : null}
            </View>
            {loading ? <ActivityIndicator color="#A6A5F4" /> : <Switch value={memory.apiEnabled} onValueChange={(value) => void save(setApiMemoryEnabled(memory, value))} trackColor={{ false: "#384154", true: "#6259E8" }} thumbColor="#FFFFFF" accessibilityLabel="Attiva Memoria API" />}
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
          <Text style={styles.muted}>Scegli fino a 5 tratti. Si applicano quando è attiva la Memoria AI locale e/o la Memoria API.</Text>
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

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Note e preferenze</Text><Text style={styles.counter}>{memory.userMemory.length}/{MAX_USER_MEMORY_ITEMS}</Text></View>
          <Text style={styles.muted}>Solo note manuali, scritte da te qui o salvate quando in chat chiedi esplicitamente “ricordati che…”. Il modello non le crea, non le modifica e non le cancella mai automaticamente. Puoi rimuovere ogni voce singolarmente.</Text>
          {loading ? <ActivityIndicator color="#A6A5F4" style={{ margin: 20 }} /> : memory.userMemory.length ? memory.userMemory.map((item) => (
            <View key={item.id} style={styles.itemCard}><View style={styles.itemText}><Text style={styles.body}>{item.text}</Text><Text style={styles.meta}>Nota manuale</Text></View><Pressable onPress={() => void save(removeUserMemoryItem(memory, item.id))} accessibilityLabel="Elimina nota"><Ionicons name="close-circle-outline" size={21} color="#A8B2C3" /></Pressable></View>
          )) : <Text style={styles.empty}>Nessuna nota salvata.</Text>}

          <Text style={styles.sectionTitle}>Aggiungi una nota</Text>
          <View style={styles.noteComposer}><TextInput value={note} onChangeText={setNote} placeholder="Es. Preferisco risposte sintetiche" placeholderTextColor="#77839A" style={styles.input} maxLength={500} multiline /><Pressable onPress={addNote} disabled={saving || !note.trim()} style={[styles.addButton, (!note.trim() || saving) && styles.disabled]} accessibilityLabel="Aggiungi nota"><Ionicons name="add" size={20} color="#FFFFFF" /></Pressable></View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable onPress={confirmClear} disabled={saving || loading} style={styles.clearButton}><Ionicons name="trash-outline" size={17} color="#FF9EA9" /><Text style={styles.clearText}>Svuota tutta la Memoria AI</Text></Pressable>
          <Text style={styles.footer}>La cancellazione non elimina i messaggi originali della cronologia. Le vecchie chat restano consultabili e vengono richiamate solo quando le chiedi tu in chat.</Text>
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
  warningToggle: { flexDirection: "row" as const, alignItems: "center" as const, gap: 4, marginTop: 4, alignSelf: "flex-start" as const }, warningToggleText: { color: "#F1C978", fontSize: 10, fontWeight: "700" as const }, warningBody: { color: "#D8C9A3", fontSize: 10, lineHeight: 15, marginTop: 6 },
  sectionHeading: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, marginTop: 8 }, sectionTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "700" as const }, counter: { color: "#C3C0FF", fontSize: 10, fontWeight: "700" as const },
  itemCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" }, itemText: { flex: 1, gap: 5 }, meta: { color: "#7F8BA0", fontSize: 9 }, empty: { color: "#8995AA", fontSize: 10, lineHeight: 16, padding: 11, borderRadius: 13, backgroundColor: "#111A29" },
  noteComposer: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingLeft: 12, paddingRight: 7, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#111A29" }, input: { flex: 1, minHeight: 42, maxHeight: 96, color: "#E7EAF4", fontSize: 11, paddingVertical: 8 }, addButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#6259E8", alignItems: "center" as const, justifyContent: "center" as const }, disabled: { opacity: 0.45 },
  error: { color: "#FF9EA9", fontSize: 10, lineHeight: 15 }, clearButton: { minHeight: 45, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 13, borderWidth: 1, borderColor: "#61343D", backgroundColor: "#27191F", marginTop: 5 }, clearText: { color: "#FF9EA9", fontSize: 11, fontWeight: "700" as const }, footer: { color: "#768198", fontSize: 9, lineHeight: 14, marginBottom: 12 },
};
