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
import { useLanguage } from "@/lib/i18n";

export default function AIMemoryScreen() {
  const { t } = useLanguage();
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
      .catch(() => setError(t("memory.readError")))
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
      setError(t("memory.saveError"));
    } finally {
      setSaving(false);
    }
  }, []);

  const addNote = () => {
    const next = addManualMemoryNote(memory, note);
    if (next === memory) {
      setError(memory.userMemory.length >= MAX_USER_MEMORY_ITEMS
        ? t("memory.maxNotes", { max: MAX_USER_MEMORY_ITEMS })
        : t("memory.emptyNote"));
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
      setError(t("memory.maxTraits"));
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
      setError(t("memory.clearError"));
    }
  };

  const confirmClear = () => {
    const prompt = t("memory.clearPrompt");
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(prompt)) void clearEverything();
      return;
    }
    Alert.alert(t("memory.clearTitle"), prompt, [
      { text: t("chat.cancel"), style: "cancel" },
      { text: t("memory.clearAction"), style: "destructive", onPress: () => void clearEverything() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel={t("profile.back")}><Ionicons name="arrow-back" size={20} color="#E7EAF4" /></Pressable>
          <View style={styles.headerCopy}><Text style={styles.eyebrow}>{t("memory.eyebrow")}</Text><Text style={styles.title}>{t("memory.title")}</Text></View>
          <Ionicons name="bulb-outline" size={22} color="#C3C0FF" />
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}>
          <View style={styles.privacyCard}>
            <View style={styles.privacyIcon}><Ionicons name="phone-portrait-outline" size={20} color="#78DFC0" /></View>
            <Text style={styles.cardTitle}>{t("memory.onlyPhone")}</Text>
            <Text style={styles.body}>{t("memory.privacyBody")}</Text>
          </View>

          <View style={styles.toggleCard}>
            <View style={styles.toggleCopy}>
              <Text style={styles.cardTitle}>{t("memory.localTitle")}</Text>
              <Text style={styles.muted}>{memory.localEnabled ? t("memory.localOn") : t("memory.localOff")}</Text>
              <Pressable onPress={() => setLocalWarningsOpen((open) => !open)} style={styles.warningToggle} accessibilityRole="button" accessibilityState={{ expanded: localWarningsOpen }}>
                <Ionicons name={localWarningsOpen ? "chevron-down" : "chevron-forward"} size={15} color="#F1C978" />
                <Text style={styles.warningToggleText}>{t("memory.warningsHow")}</Text>
              </Pressable>
              {localWarningsOpen ? (
                <Text style={styles.warningBody}>{t("memory.localWarnings")}</Text>
              ) : null}
            </View>
            {loading ? <ActivityIndicator color="#A6A5F4" /> : <Switch value={memory.localEnabled} onValueChange={(value) => void save(setLocalMemoryEnabled(memory, value))} trackColor={{ false: "#384154", true: "#6259E8" }} thumbColor="#FFFFFF" accessibilityLabel={t("memory.localSwitch")} />}
          </View>

          <View style={styles.toggleCard}>
            <View style={styles.toggleCopy}>
              <Text style={styles.cardTitle}>{t("memory.apiTitle")}</Text>
              <Text style={styles.muted}>{memory.apiEnabled ? t("memory.apiOn") : t("memory.apiOff")}</Text>
              <Pressable onPress={() => setApiWarningsOpen((open) => !open)} style={styles.warningToggle} accessibilityRole="button" accessibilityState={{ expanded: apiWarningsOpen }}>
                <Ionicons name={apiWarningsOpen ? "chevron-down" : "chevron-forward"} size={15} color="#F1C978" />
                <Text style={styles.warningToggleText}>{t("memory.warningsRead")}</Text>
              </Pressable>
              {apiWarningsOpen ? (
                <Text style={styles.warningBody}>{t("memory.apiWarnings")}</Text>
              ) : null}
            </View>
            {loading ? <ActivityIndicator color="#A6A5F4" /> : <Switch value={memory.apiEnabled} onValueChange={(value) => void save(setApiMemoryEnabled(memory, value))} trackColor={{ false: "#384154", true: "#6259E8" }} thumbColor="#FFFFFF" accessibilityLabel={t("memory.apiSwitch")} />}
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{t("memory.identity")}</Text><Text style={styles.localBadge}>{t("memory.onlyDevice")}</Text></View>
          <View style={styles.identityCard}>
            <IdentityField label={t("memory.name")} value={identityDraft.name} placeholder={t("memory.namePh")} onChangeText={(name) => setIdentityDraft((current) => ({ ...current, name }))} maxLength={100} />
            <IdentityField label={t("memory.surname")} value={identityDraft.surname} placeholder={t("memory.surnamePh")} onChangeText={(surname) => setIdentityDraft((current) => ({ ...current, surname }))} maxLength={100} />
            <IdentityField label={t("memory.schoolWork")} value={identityDraft.schoolOrWork} placeholder={t("memory.schoolWorkPh")} onChangeText={(schoolOrWork) => setIdentityDraft((current) => ({ ...current, schoolOrWork }))} maxLength={160} />
            <IdentityField label={t("memory.birthAge")} value={identityDraft.birthOrAge} placeholder={t("memory.optional")} onChangeText={(birthOrAge) => setIdentityDraft((current) => ({ ...current, birthOrAge }))} maxLength={80} />
            <IdentityField label={t("memory.hobbies")} value={identityDraft.hobbiesAndInterests} placeholder={t("memory.hobbiesPh")} onChangeText={(hobbiesAndInterests) => setIdentityDraft((current) => ({ ...current, hobbiesAndInterests }))} maxLength={300} multiline />
            <Pressable onPress={saveIdentity} disabled={saving || loading} style={[styles.saveIdentityButton, (saving || loading) && styles.disabled]}>
              <Ionicons name="save-outline" size={16} color="#FFFFFF" />
              <Text style={styles.saveIdentityText}>{saving ? t("memory.saving") : t("memory.saveIdentity")}</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{t("memory.personality")}</Text><Text style={styles.counter}>{t("memory.selectedTraits", { count: memory.personalityTraits.length })}</Text></View>
          <Text style={styles.muted}>{t("memory.traitsHelp")}</Text>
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

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{t("memory.notesPrefs")}</Text><Text style={styles.counter}>{memory.userMemory.length}/{MAX_USER_MEMORY_ITEMS}</Text></View>
          <Text style={styles.muted}>{t("memory.notesHelp")}</Text>
          {loading ? <ActivityIndicator color="#A6A5F4" style={{ margin: 20 }} /> : memory.userMemory.length ? memory.userMemory.map((item) => (
            <View key={item.id} style={styles.itemCard}><View style={styles.itemText}><Text style={styles.body}>{item.text}</Text><Text style={styles.meta}>{t("memory.manualNote")}</Text></View><Pressable onPress={() => void save(removeUserMemoryItem(memory, item.id))} accessibilityLabel={t("memory.deleteNote")}><Ionicons name="close-circle-outline" size={21} color="#A8B2C3" /></Pressable></View>
          )) : <Text style={styles.empty}>{t("memory.noNotes")}</Text>}

          <Text style={styles.sectionTitle}>{t("memory.addNote")}</Text>
          <View style={styles.noteComposer}><TextInput value={note} onChangeText={setNote} placeholder={t("memory.notePh")} placeholderTextColor="#77839A" style={styles.input} maxLength={500} multiline /><Pressable onPress={addNote} disabled={saving || !note.trim()} style={[styles.addButton, (!note.trim() || saving) && styles.disabled]} accessibilityLabel={t("memory.addNoteLabel")}><Ionicons name="add" size={20} color="#FFFFFF" /></Pressable></View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable onPress={confirmClear} disabled={saving || loading} style={styles.clearButton}><Ionicons name="trash-outline" size={17} color="#FF9EA9" /><Text style={styles.clearText}>{t("memory.clearAll")}</Text></Pressable>
          <Text style={styles.footer}>{t("memory.footer")}</Text>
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
