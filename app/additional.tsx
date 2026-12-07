import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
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
  DEFAULT_LOCAL_MODEL_ID,
  getLocalModelOption,
  LOCAL_MODELS,
  MODEL_SELECTION_STORAGE_KEY,
  restoreLocalModelId,
  type LocalModelId,
} from "@/lib/model-catalog";
import {
  cancelLocalModelDownload,
  downloadLocalModel,
  getInstalledLocalModels,
  type ModelDownloadProgress,
  removeLocalModel,
} from "@/lib/model-download";

const initialInstalled: Record<LocalModelId, boolean> = {
  llama: false,
  "orionort-lite": false,
  "orionort-nova": false,
  "qwen35-9b": false,
  "eurollm-9b": false,
};

type DownloadState = {
  modelId: LocalModelId;
  progress: ModelDownloadProgress | null;
} | null;

function formatModelSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  return `${(bytes / 1_000_000).toFixed(bytes >= 100_000_000 ? 0 : 1)} MB`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Operazione non riuscita. Riprova.";
}

export default function AdditionalScreen() {
  const insets = useSafeAreaInsets();
  const [installed, setInstalled] = useState<Record<LocalModelId, boolean>>(initialInstalled);
  const [selectedModel, setSelectedModel] = useState<LocalModelId>(DEFAULT_LOCAL_MODEL_ID);
  const [download, setDownload] = useState<DownloadState>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(Platform.OS !== "web");

  const refresh = useCallback(async () => {
    try {
      const [available, savedModel] = await Promise.all([
        getInstalledLocalModels(),
        AsyncStorage.getItem(MODEL_SELECTION_STORAGE_KEY),
      ]);
      setInstalled(available);
      setSelectedModel(restoreLocalModelId(savedModel));
      setError("");
    } catch {
      setError("Non riesco a verificare i modelli presenti sul dispositivo.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  const startDownload = async (modelId: LocalModelId) => {
    if (busy || Platform.OS === "web") return;
    setBusy(true);
    setError("");
    setNotice("");
    setDownload({ modelId, progress: null });
    try {
      await downloadLocalModel(modelId, (progress) => {
        setDownload({ modelId, progress });
      });
      await refresh();
      setNotice(`${getLocalModelOption(modelId).label} è pronto e utilizzabile offline.`);
    } catch (downloadError) {
      setError(errorText(downloadError));
      await refresh();
    } finally {
      setDownload(null);
      setBusy(false);
    }
  };

  const performRemoval = async (modelId: LocalModelId) => {
    setError("");
    setNotice("");
    try {
      await removeLocalModel(modelId);
      const nextInstalled = await getInstalledLocalModels();
      setInstalled(nextInstalled);
      if (selectedModel === modelId) {
        const replacement = LOCAL_MODELS.find(
          (item) => item.id !== modelId && nextInstalled[item.id],
        );
        if (replacement) {
          await AsyncStorage.setItem(MODEL_SELECTION_STORAGE_KEY, replacement.id);
          setSelectedModel(replacement.id);
        }
      }
      setNotice(`${getLocalModelOption(modelId).label} è stato rimosso dal dispositivo.`);
    } catch (removeError) {
      setError(errorText(removeError));
    }
  };

  const requestRemoval = (modelId: LocalModelId) => {
    const modelName = getLocalModelOption(modelId).label;
    const message = `Rimuovere ${modelName} dalla memoria privata di questo dispositivo? Potrai scaricarlo di nuovo in seguito.`;
    if (Platform.OS === "web") {
      if (window.confirm(message)) void performRemoval(modelId);
      return;
    }
    Alert.alert("Rimuovi modello", message, [
      { text: "Annulla", style: "cancel" },
      { text: "Rimuovi", style: "destructive", onPress: () => void performRemoval(modelId) },
    ]);
  };

  const selectModelForChat = async (modelId: LocalModelId) => {
    if (!installed[modelId]) return;
    await AsyncStorage.setItem(MODEL_SELECTION_STORAGE_KEY, modelId);
    setSelectedModel(modelId);
    setNotice(`${getLocalModelOption(modelId).label} selezionato per la chat.`);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MODELLI SUL DISPOSITIVO</Text>
            <Text style={styles.title}>Aggiuntive</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="download-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 30) }]}>
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Ionicons name="phone-portrait-outline" size={20} color="#55D6AC" />
            </View>
            <Text style={styles.introTitle}>Scarica una volta, usa anche offline.</Text>
            <Text style={styles.introText}>
              I pesi dei modelli non sono inclusi nell’APK. Ogni modello si scarica, si verifica e si gestisce separatamente nella memoria privata del telefono.
            </Text>
          </View>

          {Platform.OS === "web" ? (
            <View style={styles.infoBanner}>
              <Ionicons name="information-circle-outline" size={17} color="#F2C875" />
              <Text style={styles.infoText}>Download e gestione dei GGUF sono disponibili nell’app Android, non nella Preview Web.</Text>
            </View>
          ) : null}

          {error ? <Text style={styles.errorBanner}>{error}</Text> : null}
          {notice ? <Text style={styles.successBanner}>{notice}</Text> : null}
          {checking ? (
            <View style={styles.checkingRow}>
              <ActivityIndicator color="#A6A5F4" />
              <Text style={styles.checkingText}>Verifica dimensioni e integrità…</Text>
            </View>
          ) : null}

          {LOCAL_MODELS.map((model) => {
            const isInstalled = installed[model.id];
            const isDownloading = download?.modelId === model.id;
            const progress = download?.progress;
            const percent = progress
              ? progress.percent ?? Math.min(100, (progress.bytesWritten / model.bytes) * 100)
              : 0;
            return (
              <View key={model.id} style={styles.modelCard}>
                <View style={styles.modelTopRow}>
                  <View style={[styles.modelIcon, isInstalled && styles.modelIconReady]}>
                    <Ionicons name="hardware-chip-outline" size={20} color={isInstalled ? "#55D6AC" : "#C3C0FF"} />
                  </View>
                  <View style={styles.modelCopy}>
                    <Text style={styles.modelTitle}>{model.label}</Text>
                    <Text style={styles.modelDetail}>{model.detail}</Text>
                  </View>
                </View>
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataText}>{formatModelSize(model.bytes)}</Text>
                  {isInstalled ? (
                    <View style={styles.installedPill}>
                      <View style={styles.installedDot} />
                      <Text style={styles.installedText}>Installato · SHA-256 verificato</Text>
                    </View>
                  ) : (
                    <Text style={styles.metadataText}>Richiede Internet per il primo download</Text>
                  )}
                </View>

                {model.id === "qwen35-9b" || model.id === "eurollm-9b" ? (
                  <View style={[styles.infoBanner, styles.largeModelWarning]}>
                    <Ionicons
                      name="warning-outline"
                      size={17}
                      color="#F2C875"
                    />
                    <Text style={styles.infoText}>
                      Il file occupa circa {model.id === "eurollm-9b" ? "4,58" : "4,35"} GiB. L’esecuzione può richiedere molta memoria libera e risultare lenta: prestazioni e compatibilità non sono state testate sui telefoni. La chat dell’app è solo testuale.
                    </Text>
                  </View>
                ) : null}

                {isDownloading ? (
                  <View style={styles.progressBlock}>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${percent}%` }]} />
                    </View>
                    <View style={styles.progressLabels}>
                      <Text style={styles.progressText}>
                        {progress
                          ? `${formatModelSize(progress.bytesWritten)} di ${formatModelSize(model.bytes)}`
                          : "Connessione…"}
                      </Text>
                      <Text style={styles.progressText}>{Math.round(percent)}%</Text>
                    </View>
                  </View>
                ) : null}

                <View style={styles.actions}>
                  {isDownloading ? (
                    <Pressable
                      onPress={() => cancelLocalModelDownload(model.id)}
                      style={[styles.secondaryAction, styles.cancelAction]}
                      accessibilityRole="button"
                    >
                      <Ionicons name="close-circle-outline" size={16} color="#FF9AA5" />
                      <Text style={styles.cancelActionText}>Annulla download</Text>
                    </Pressable>
                  ) : isInstalled ? (
                    <>
                      <Pressable
                        onPress={() => void selectModelForChat(model.id)}
                        disabled={selectedModel === model.id}
                        style={[styles.primaryAction, selectedModel === model.id && styles.selectedAction]}
                        accessibilityRole="button"
                      >
                        <Ionicons name={selectedModel === model.id ? "checkmark-circle" : "chatbubble-ellipses-outline"} size={16} color="#FFFFFF" />
                        <Text style={styles.primaryActionText}>{selectedModel === model.id ? "In uso per la chat" : "Usa per la chat"}</Text>
                      </Pressable>
                      <Pressable onPress={() => requestRemoval(model.id)} style={styles.removeAction} accessibilityRole="button" accessibilityLabel={`Rimuovi ${model.label}`}>
                        <Ionicons name="trash-outline" size={17} color="#A8B1C1" />
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      onPress={() => void startDownload(model.id)}
                      disabled={busy || Platform.OS === "web"}
                      style={[styles.primaryAction, (busy || Platform.OS === "web") && styles.disabledAction]}
                      accessibilityRole="button"
                    >
                      {busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="download-outline" size={17} color="#FFFFFF" />}
                      <Text style={styles.primaryActionText}>Scarica modello</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}

          <View style={styles.privacyNote}>
            <Ionicons name="lock-closed-outline" size={14} color="#8D98AD" />
            <Text style={styles.privacyText}>I modelli scaricati restano nella memoria privata dell’app e non vengono caricati dal telefono.</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 12 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 },
  title: { color: "#F1F3F8", fontSize: 23, fontWeight: "700" as const, marginTop: 3 },
  headerIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  introCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#121B2A" },
  introIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#173129", alignItems: "center" as const, justifyContent: "center" as const },
  introTitle: { color: "#E8ECF5", fontSize: 15, fontWeight: "700" as const, marginTop: 11 },
  introText: { color: "#9BA6B8", fontSize: 12, lineHeight: 18, marginTop: 6 },
  infoBanner: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 13, backgroundColor: "#272315" },
  infoText: { flex: 1, color: "#E8D5A2", fontSize: 11, lineHeight: 16 },
  largeModelWarning: { marginTop: 12 },
  errorBanner: { color: "#FFADB5", fontSize: 12, lineHeight: 17, padding: 12, borderRadius: 12, backgroundColor: "#321A24" },
  successBanner: { color: "#76E1BB", fontSize: 12, lineHeight: 17, padding: 12, borderRadius: 12, backgroundColor: "#142E29" },
  checkingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9, paddingVertical: 6 },
  checkingText: { color: "#A6A5F4", fontSize: 11 },
  modelCard: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  modelTopRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 11 },
  modelIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  modelIconReady: { backgroundColor: "#173129" },
  modelCopy: { flex: 1 },
  modelTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "700" as const },
  modelDetail: { color: "#8D98AB", fontSize: 10, lineHeight: 15, marginTop: 3 },
  metadataRow: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, flexWrap: "wrap" as const, gap: 7, marginTop: 12 },
  metadataText: { color: "#8792A7", fontSize: 10 },
  installedPill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5 },
  installedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#55D6AC" },
  installedText: { color: "#76DDB9", fontSize: 9, fontWeight: "600" as const },
  progressBlock: { marginTop: 13 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: "#293449", overflow: "hidden" as const },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: "#8B83FF" },
  progressLabels: { flexDirection: "row" as const, justifyContent: "space-between" as const, marginTop: 7 },
  progressText: { color: "#A6AFC1", fontSize: 10 },
  actions: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, marginTop: 14 },
  primaryAction: { minHeight: 42, flex: 1, borderRadius: 13, backgroundColor: "#6259E8", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, paddingHorizontal: 10 },
  selectedAction: { backgroundColor: "#316853" },
  disabledAction: { opacity: 0.5 },
  primaryActionText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" as const },
  secondaryAction: { minHeight: 42, flex: 1, borderRadius: 13, borderWidth: 1, borderColor: "#58313B", backgroundColor: "#2C1B25", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  cancelAction: { borderColor: "#58313B" },
  cancelActionText: { color: "#FFADB5", fontSize: 11, fontWeight: "600" as const },
  removeAction: { width: 42, height: 42, borderRadius: 13, borderWidth: 1, borderColor: "#374255", backgroundColor: "#172130", alignItems: "center" as const, justifyContent: "center" as const },
  privacyNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7, paddingHorizontal: 3, paddingTop: 2 },
  privacyText: { flex: 1, color: "#7F8BA0", fontSize: 10, lineHeight: 15 },
};
