import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  deletePersonalAssistant,
  getActivePersonalAssistant,
  getPersonalAssistants,
  importPersonalAssistant,
  setActivePersonalAssistant,
  type PersonalAssistant,
} from "@/lib/personal-assistants";
import { MODEL_SELECTION_STORAGE_KEY } from "@/lib/model-catalog";

function formatSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  return `${(bytes / 1_000_000).toFixed(bytes >= 100_000_000 ? 0 : 1)} MB`;
}

export default function PersonalAssistantsScreen() {
  const insets = useSafeAreaInsets();
  const [assistants, setAssistants] = useState<PersonalAssistant[]>([]);
  const [activeId, setActiveId] = useState("");
  const [loading, setLoading] = useState(Platform.OS !== "web");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    const [items, active] = await Promise.all([
      getPersonalAssistants(),
      getActivePersonalAssistant(),
    ]);
    setAssistants(items);
    setActiveId(active?.id ?? "");
    setLoading(false);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;
    void Promise.all([getPersonalAssistants(), getActivePersonalAssistant()])
      .then(([items, selected]) => {
        if (!active) return;
        setAssistants(items);
        setActiveId(selected?.id ?? "");
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Non riesco a leggere i GGUF salvati sul dispositivo.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pickModel = async () => {
    if (Platform.OS === "web") {
      setError("L’importazione GGUF è disponibile nell’app Android installata, non nella Preview Web.");
      return;
    }
    setError("");
    setNotice("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (!/\.gguf$/i.test(asset.name)) {
        throw new Error("Formato non supportato: seleziona esclusivamente un file .gguf.");
      }
      setBusy(true);
      const assistant = await importPersonalAssistant(asset.uri, asset.name, asset.size);
      await refresh();
      setNotice(`${assistant.name} è stato copiato nello spazio privato dell’app. Il file originale non è stato caricato online.`);
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Non riesco a importare il file GGUF selezionato.");
    } finally {
      setBusy(false);
    }
  };

  const selectAssistant = async (assistant: PersonalAssistant) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await setActivePersonalAssistant(assistant.id);
      await AsyncStorage.setItem(MODEL_SELECTION_STORAGE_KEY, "personal");
      router.back();
    } catch (selectionError) {
      setError(selectionError instanceof Error ? selectionError.message : "Non riesco a selezionare questo modello.");
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = (assistant: PersonalAssistant) => {
    const remove = async () => {
      setBusy(true);
      setError("");
      try {
        await deletePersonalAssistant(assistant.id);
        await refresh();
        setNotice(`${assistant.name} è stato eliminato dalla memoria privata dell’app.`);
      } catch {
        setError("Non riesco a eliminare il GGUF.");
      } finally {
        setBusy(false);
      }
    };
    const message = `Eliminare “${assistant.name}” e il relativo file locale? L’operazione non si può annullare.`;
    if (Platform.OS === "web") {
      if (window.confirm(message)) void remove();
      return;
    }
    Alert.alert("Elimina assistente", message, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: () => void remove() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MODELLI PRIVATI · GGUF</Text>
            <Text style={styles.title}>Assistenti personali</Text>
          </View>
          <View style={[styles.iconButton, styles.headerModelIcon]}><Ionicons name="hardware-chip-outline" size={19} color="#D0CBFF" /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 28, 32) }]}>
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}><Ionicons name="folder-open-outline" size={23} color="#D4CFFF" /></View>
            <Text style={styles.heroTitle}>Il tuo modello, dal tuo dispositivo.</Text>
            <Text style={styles.heroText}>Importa i pesi di un modello compatibile direttamente dai file del telefono e scegli quale usare nella chat locale.</Text>
            <View style={styles.formatPill}><Ionicons name="document-text-outline" size={14} color="#79E0BD" /><Text style={styles.formatText}>Formato accettato: solo .GGUF</Text></View>
          </View>

          <View style={styles.privacyCard}>
            <Ionicons name="lock-closed-outline" size={18} color="#68D8B0" />
            <Text style={styles.privacyText}>Il file viene copiato nella memoria privata dell’app e resta sul telefono. Non viene inviato a OrionORT, a un backend o a un link pubblico. Spazio richiesto e RAM durante l’inferenza dipendono dalla dimensione del modello.</Text>
          </View>

          {Platform.OS === "web" ? <View style={styles.infoCard}><Ionicons name="phone-portrait-outline" size={17} color="#F2C875" /><Text style={styles.infoText}>Per importare e usare un GGUF apri l’app Android installata; la Preview Web non può eseguire l’inferenza locale.</Text></View> : null}
          {error ? <Text style={styles.errorText} accessibilityRole="alert">{error}</Text> : null}
          {notice ? <Text style={styles.noticeText} accessibilityRole="status">{notice}</Text> : null}

          <Pressable onPress={() => void pickModel()} disabled={busy || Platform.OS === "web"} style={[styles.importButton, (busy || Platform.OS === "web") && styles.disabled]} accessibilityRole="button">
            {busy ? <ActivityIndicator color="#151728" /> : <Ionicons name="add" size={21} color="#151728" />}
            <Text style={styles.importButtonText}>{busy ? "Importazione…" : "Scegli un file GGUF"}</Text>
          </Pressable>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Modelli importati</Text>
            <Text style={styles.count}>{assistants.length}</Text>
          </View>
          {loading ? <ActivityIndicator color="#BDB8FF" style={{ marginVertical: 24 }} /> : null}
          {!loading && assistants.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Ionicons name="archive-outline" size={20} color="#AFA8FF" /></View>
              <Text style={styles.emptyTitle}>La libreria è vuota</Text>
              <Text style={styles.emptyText}>Scegli un GGUF per conservarne una copia privata e usarlo nella chat.</Text>
            </View>
          ) : null}
          {assistants.map((assistant) => {
            const selected = assistant.id === activeId;
            return (
              <View key={assistant.id} style={[styles.modelCard, selected && styles.modelCardSelected]}>
                <View style={styles.modelTop}>
                  <View style={[styles.modelIcon, selected && styles.modelIconSelected]}><Ionicons name="hardware-chip-outline" size={19} color={selected ? "#73DDB8" : "#C1BAFF"} /></View>
                  <View style={styles.modelCopy}>
                    <Text style={styles.modelTitle} numberOfLines={2}>{assistant.name}</Text>
                    <Text style={styles.fileName} numberOfLines={1}>{assistant.originalFileName}</Text>
                  </View>
                  {selected ? <View style={styles.activePill}><Ionicons name="checkmark-circle" size={13} color="#73DDB8" /><Text style={styles.activeText}>Attivo</Text></View> : null}
                </View>
                <View style={styles.metadata}><Text style={styles.metadataText}>{formatSize(assistant.bytes)}</Text><Text style={styles.metadataText}>{new Date(assistant.importedAt).toLocaleDateString("it-IT")}</Text></View>
                <View style={styles.actions}>
                  <Pressable onPress={() => void selectAssistant(assistant)} disabled={busy || selected || Platform.OS === "web"} style={[styles.useButton, (busy || selected || Platform.OS === "web") && styles.disabled]} accessibilityRole="button">
                    <Ionicons name={selected ? "checkmark" : "chatbubble-ellipses-outline"} size={15} color="#151728" />
                    <Text style={styles.useButtonText}>{selected ? "Selezionato per la chat" : "Usa per la chat"}</Text>
                  </Pressable>
                  <Pressable onPress={() => confirmRemove(assistant)} disabled={busy} style={styles.deleteButton} accessibilityRole="button" accessibilityLabel={`Elimina ${assistant.name}`}>
                    <Ionicons name="trash-outline" size={17} color="#F0A6AF" />
                  </Pressable>
                </View>
              </View>
            );
          })}
          <Text style={styles.footer}>Un GGUF è un file di pesi, non garantisce che il modello sia adatto alle risorse o al template di chat del telefono. La disponibilità di memoria e la velocità dipendono dal dispositivo.</Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14, gap: 11 },
  iconButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#182235", borderWidth: 1, borderColor: "#303B50", alignItems: "center" as const, justifyContent: "center" as const },
  headerModelIcon: { backgroundColor: "#24223E", borderColor: "#464276" },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8D97AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.3 },
  title: { color: "#F1F3F8", fontSize: 18, fontWeight: "700" as const, marginTop: 3 },
  content: { paddingHorizontal: 18, gap: 13 },
  heroCard: { alignItems: "center" as const, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: "#34314F", backgroundColor: "#15162A" },
  heroIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#282544", borderWidth: 1, borderColor: "#514A82", alignItems: "center" as const, justifyContent: "center" as const },
  heroTitle: { color: "#F0EFFA", fontSize: 17, fontWeight: "700" as const, textAlign: "center" as const, marginTop: 13 },
  heroText: { color: "#A5A8BD", fontSize: 11, lineHeight: 17, textAlign: "center" as const, marginTop: 6 },
  formatPill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, marginTop: 13, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 99, backgroundColor: "#172A25", borderWidth: 1, borderColor: "#2A4B3C" },
  formatText: { color: "#8DE3C4", fontSize: 10, fontWeight: "700" as const },
  privacyCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, padding: 13, borderRadius: 16, backgroundColor: "#14241F", borderWidth: 1, borderColor: "#2B4B3D" },
  privacyText: { flex: 1, color: "#B9D9CC", fontSize: 10, lineHeight: 16 },
  infoCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 14, backgroundColor: "#272316" },
  infoText: { flex: 1, color: "#E5D5A5", fontSize: 10, lineHeight: 15 },
  importButton: { minHeight: 48, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 99, backgroundColor: "#C7C0FF" },
  importButtonText: { color: "#151728", fontSize: 12, fontWeight: "800" as const },
  disabled: { opacity: 0.5 },
  errorText: { color: "#FF9BA6", fontSize: 11, lineHeight: 16, padding: 11, backgroundColor: "#321A24", borderRadius: 12 },
  noticeText: { color: "#79DEB9", fontSize: 10, lineHeight: 15, padding: 11, backgroundColor: "#142E29", borderRadius: 12 },
  sectionHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, marginTop: 3 },
  sectionTitle: { color: "#E7EAF4", fontSize: 14, fontWeight: "700" as const },
  count: { color: "#AAA3F8", fontSize: 10, fontWeight: "700" as const, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, backgroundColor: "#25233F" },
  emptyCard: { alignItems: "center" as const, padding: 21, borderRadius: 19, backgroundColor: "#101827", borderWidth: 1, borderColor: "#29354A" },
  emptyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#272440", alignItems: "center" as const, justifyContent: "center" as const },
  emptyTitle: { color: "#E9ECF5", fontSize: 13, fontWeight: "700" as const, marginTop: 10 },
  emptyText: { color: "#929DB1", fontSize: 10, lineHeight: 15, textAlign: "center" as const, marginTop: 5 },
  modelCard: { padding: 14, borderRadius: 19, borderWidth: 1, borderColor: "#2B3549", backgroundColor: "#111A29" },
  modelCardSelected: { borderColor: "#3A6A57", backgroundColor: "#121F1D" },
  modelTop: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  modelIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#25223F", alignItems: "center" as const, justifyContent: "center" as const },
  modelIconSelected: { backgroundColor: "#19372C" },
  modelCopy: { flex: 1 },
  modelTitle: { color: "#E9ECF5", fontSize: 12, fontWeight: "700" as const },
  fileName: { color: "#8792A6", fontSize: 9, marginTop: 3 },
  activePill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 99, backgroundColor: "#173129" },
  activeText: { color: "#82DFC0", fontSize: 9, fontWeight: "700" as const },
  metadata: { flexDirection: "row" as const, justifyContent: "space-between" as const, marginTop: 12 },
  metadataText: { color: "#7F8BA0", fontSize: 9 },
  actions: { flexDirection: "row" as const, gap: 8, marginTop: 13 },
  useButton: { minHeight: 40, flex: 1, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, paddingHorizontal: 10, borderRadius: 99, backgroundColor: "#C7C0FF" },
  useButtonText: { color: "#151728", fontSize: 10, fontWeight: "700" as const },
  deleteButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#52313A", backgroundColor: "#2B1D26", alignItems: "center" as const, justifyContent: "center" as const },
  footer: { color: "#737F93", fontSize: 9, lineHeight: 14, paddingHorizontal: 2, paddingTop: 3 },
};
