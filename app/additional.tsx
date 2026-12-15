import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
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

import { GENERATOR_CATEGORY_CARDS } from "@/lib/generator-catalog";
import {
  DEFAULT_LOCAL_MODEL_ID,
  getLocalModelOption,
  LOCAL_MODELS,
  MODEL_GROUPS,
  MODEL_SELECTION_STORAGE_KEY,
  restoreLocalModelId,
  type LocalModelId,
  type LocalModelGroupId,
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
  "orionort-lite-v2": false,
  "orionort-lite-v2-sft-updated": false,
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

const VERSION_COMPARISON_ROWS = [
  {
    topic: "Parametri",
    v1: "29.994.281",
    v2: "97.737.216 · circa 3,26×",
    updated: "97.737.216 · stessa architettura GPT-2",
  },
  {
    topic: "Architettura",
    v1: "GPT-2; layer e dimensioni non documentati nella scheda v1",
    v2: "GPT-2 decoder-only · 12 layer · hidden 768 · 12 teste",
    updated: "GPT-2 decoder-only · 12 layer · hidden 768 · 12 teste",
  },
  {
    topic: "Tokenizzazione",
    v1: "Dizionario di 65.798 lemmi; tokenizer non specificato",
    v2: "Byte-level BPE · vocabolario 16.000",
    updated: "Byte-level BPE · vocabolario 16.000",
  },
  {
    topic: "Dati e training",
    v1: "Esempi di definizione · 3.000 passi di fine-tuning · lr 5e-5 · batch 2",
    v2: "Pesi casuali · 4 testi Gutenberg · 200 passi · blocco 128 · circa 102.400 token · CPU senza GPU",
    updated: "1.000 documenti FineWeb-2 per continued pretraining; poi OASST1/2 · 494 esempi training + 38 validazione · SFT 4 epoche · CPU Neoverse-N1",
  },
  {
    topic: "Loss e valutazione",
    v1: "Errore di training in miglioramento; nessuna valutazione indipendente completata",
    v2: "Loss di validazione 9,8285 → 7,5490 nel training v2",
    updated: "FineWeb-2: 7,8098 → 7,2677; SFT: 7,2092 → 7,0202. Dataset diversi: valori non confrontabili direttamente",
  },
  {
    topic: "Test di generazione",
    v1: "Non incluso nel confronto a 8 prompt del report",
    v2: "Non incluso nel confronto a 8 prompt del report",
    updated: "0/8 risposte corrette e coerenti; più parole riconoscibili, ma ripetizioni",
  },
  {
    topic: "Contesto",
    v1: "512 token",
    v2: "512 token · invariato",
    updated: "512 token · invariato",
  },
  {
    topic: "Formato del file",
    v1: "PyTorch .pt e GGUF FP32 · GGUF app 119.993.760 byte",
    v2: "GGUF F16 · 197.063.008 byte",
    updated: "GGUF F16 · 197.062.976 byte",
  },
  {
    topic: "Uso e limiti",
    v1: "Prototipo sperimentale di definizioni; output da verificare",
    v2: "Esperimento di completamento testuale; output potenzialmente antiquati, incoerenti o ripetitivi",
    updated: "Non è dimostrato un miglioramento conversazionale; 0/8 coerenti nel test riportato",
  },
] as const;

function VersionComparisonPanel() {
  const [expanded, setExpanded] = useState(true);

  return (
    <View style={styles.comparisonCard}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        style={styles.comparisonHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.comparisonHeaderIcon}>
          <Ionicons name="git-compare-outline" size={18} color="#C3C0FF" />
        </View>
        <Text style={styles.comparisonTitle}>
          Cosa abbiamo migliorato rispetto alla prima versione?
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color="#A6A5F4"
        />
      </Pressable>
      {expanded ? (
        <View style={styles.comparisonBody}>
          <Text style={styles.comparisonIntro}>
            Confronto documentale tra ORIONORT-lite 30M, v2 da 200 passi e ramo
            v2 SFT aggiornato. Il report del nuovo ramo dichiara 0/8 risposte
            corrette e coerenti: i cambiamenti di training non dimostrano qualità
            conversazionale superiore.
          </Text>
          <Text style={styles.comparisonHint}>
            Scorri la tabella orizzontalmente per leggere tutte le colonne.
          </Text>
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.comparisonTableScroll}
          >
            <View style={styles.comparisonTable}>
              <View style={[styles.comparisonRow, styles.comparisonHeadRow]}>
                <Text style={[styles.comparisonHeadCell, styles.comparisonTopicCell]}>
                  ASPETTO
                </Text>
                <Text style={styles.comparisonHeadCell}>lite 30M</Text>
                <Text style={styles.comparisonHeadCell}>lite v2 · base</Text>
                <Text style={styles.comparisonHeadCell}>lite v2 · SFT aggiornato</Text>
              </View>
              {VERSION_COMPARISON_ROWS.map((row) => (
                <View key={row.topic} style={styles.comparisonRow}>
                  <Text style={[styles.comparisonCell, styles.comparisonTopicCell]}>
                    {row.topic}
                  </Text>
                  <Text style={styles.comparisonCell}>{row.v1}</Text>
                  <Text style={styles.comparisonCell}>{row.v2}</Text>
                  <Text style={styles.comparisonCell}>{row.updated}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
          <Text style={styles.comparisonSummaryTitle}>Migliorie sintetiche</Text>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              Le due varianti v2 hanno la stessa architettura e 97.737.216
              parametri; il nuovo ramo documenta in più continued pretraining e SFT.
            </Text>
          </View>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              L’aggiornamento aggiunge 1.000 documenti FineWeb-2 e dati
              instruction OASST1/OASST2 rispetto all’esperimento iniziale su
              quattro eBook Gutenberg.
            </Text>
          </View>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              Il report aggiornato indica 0/8 risposte coerenti: le loss più
              basse e il maggior numero di parole riconoscibili non provano un
              miglioramento della qualità chat.
            </Text>
          </View>
          <View style={[styles.infoBanner, styles.comparisonCaution]}>
            <Ionicons name="warning-outline" size={17} color="#F2C875" />
            <Text style={styles.infoText}>
              Il contesto resta 512 token. La nuova variante è stata sottoposta a
              SFT, ma il test riportato non mostra risposte coerenti; non è
              consigliata per informazioni importanti.
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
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
  const [activeGroup, setActiveGroup] = useState<LocalModelGroupId | null>(null);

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

          {activeGroup ? (
            <>
              <Pressable
                onPress={() => setActiveGroup(null)}
                style={styles.groupBackButton}
                accessibilityRole="button"
              >
                <Ionicons name="arrow-back" size={16} color="#C3C0FF" />
                <Text style={styles.groupBackText}>Tutte le categorie</Text>
              </Pressable>
              {MODEL_GROUPS.filter((group) => group.id === activeGroup).map((group) => (
                <View key={group.id} style={styles.groupIntro}>
                  <View style={styles.groupIntroTitleRow}>
                    <Ionicons name={group.icon} size={19} color="#C3C0FF" />
                    <Text style={styles.groupIntroTitle}>{group.title}</Text>
                  </View>
                  <Text style={styles.groupIntroText}>{group.description}</Text>
                </View>
              ))}
            </>
          ) : (
            <View style={styles.categoryList}>
              {MODEL_GROUPS.map((group) => {
                const count = LOCAL_MODELS.filter((model) => model.group === group.id).length;
                return (
                  <Pressable
                    key={group.id}
                    onPress={() => setActiveGroup(group.id)}
                    style={styles.categoryCard}
                    accessibilityRole="button"
                    accessibilityLabel={`Apri ${group.title}, ${count} modelli`}
                  >
                    <View style={styles.categoryIcon}>
                      <Ionicons name={group.icon} size={21} color="#C3C0FF" />
                    </View>
                    <View style={styles.categoryCopy}>
                      <Text style={styles.categoryTitle}>{group.title}</Text>
                      <Text style={styles.categorySubtitle}>{group.subtitle}</Text>
                      <Text style={styles.categoryDescription}>{group.description}</Text>
                    </View>
                    <View style={styles.categoryTrailing}>
                      <Text style={styles.categoryCount}>{count}</Text>
                      <Ionicons name="chevron-forward" size={16} color="#8F99AC" />
                    </View>
                  </Pressable>
                );
              })}
              <Pressable
                key="generator-ai"
                onPress={() => router.push("/generators" as Href)}
                style={styles.categoryCard}
                accessibilityRole="button"
                accessibilityLabel="Apri Generatori AI, 2 categorie"
              >
                <View style={styles.categoryIcon}>
                  <Ionicons name="sparkles-outline" size={21} color="#C3C0FF" />
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>Generatori AI</Text>
                  <Text style={styles.categorySubtitle}>
                    Immagini e video · file separati
                  </Text>
                  <Text style={styles.categoryDescription}>
                    Schede, fonti e stato effettivo delle funzioni disponibili.
                  </Text>
                </View>
                <View style={styles.categoryTrailing}>
                  <Text style={styles.categoryCount}>{GENERATOR_CATEGORY_CARDS.length}</Text>
                  <Ionicons name="chevron-forward" size={16} color="#8F99AC" />
                </View>
              </Pressable>
            </View>
          )}

          {activeGroup === "orionort" ? <VersionComparisonPanel /> : null}

          {LOCAL_MODELS.filter((model) => model.group === activeGroup).map((model) => {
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

                {model.id === "orionort-lite-v2" ? (
                  <View style={[styles.infoBanner, styles.largeModelWarning]}>
                    <Ionicons name="warning-outline" size={17} color="#F2C875" />
                    <Text style={styles.infoText}>
                      Esperimento educativo, non assistente conversazionale
                      instruction-tuned. Le generazioni possono essere
                      incoerenti o ripetitive e non sono affidabili per fatti o
                      decisioni importanti. L’esecuzione richiede memoria oltre
                      ai 188 MiB del file; prestazioni e compatibilità non sono
                      state provate su telefono.
                    </Text>
                  </View>
                ) : null}

                {model.id === "orionort-lite-v2-sft-updated" ? (
                  <View style={[styles.infoBanner, styles.largeModelWarning]}>
                    <Ionicons name="warning-outline" size={17} color="#F2C875" />
                    <Text style={styles.infoText}>
                      Il report riporta 0 risposte corrette e coerenti su 8. Le
                      119 parole alfabetiche riconoscibili sono una misura di
                      verbosità, non di qualità. Non è un assistente affidabile;
                      prestazioni su telefono non testate.
                    </Text>
                  </View>
                ) : null}

                <View style={styles.assessmentSection}>
                  <View style={styles.assessmentBlock}>
                    <View style={styles.assessmentHeadingRow}>
                      <Ionicons name="checkmark-circle-outline" size={15} color="#55D6AC" />
                      <Text style={styles.assessmentHeading}>Punti di forza</Text>
                    </View>
                    {model.strengths.map((item) => (
                      <View key={item} style={styles.assessmentItem}>
                        <View style={styles.strengthDot} />
                        <Text style={styles.assessmentText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={styles.assessmentBlock}>
                    <View style={styles.assessmentHeadingRow}>
                      <Ionicons name="alert-circle-outline" size={15} color="#F2C875" />
                      <Text style={styles.assessmentHeading}>Limiti</Text>
                    </View>
                    {model.limitations.map((item) => (
                      <View key={item} style={styles.assessmentItem}>
                        <View style={styles.limitDot} />
                        <Text style={styles.assessmentText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                </View>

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
  categoryList: { gap: 10 },
  categoryCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, padding: 14, minHeight: 100, borderRadius: 18, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A" },
  categoryIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#242341" },
  categoryCopy: { flex: 1 },
  categoryTitle: { color: "#F0EEFF", fontSize: 14, fontWeight: "800" as const },
  categorySubtitle: { color: "#B9B3F2", fontSize: 10, fontWeight: "700" as const, marginTop: 3 },
  categoryDescription: { color: "#8F99AC", fontSize: 10, lineHeight: 15, marginTop: 5 },
  categoryTrailing: { alignItems: "center" as const, gap: 4 },
  categoryCount: { color: "#C3C0FF", fontSize: 12, fontWeight: "800" as const },
  groupBackButton: { alignSelf: "flex-start" as const, flexDirection: "row" as const, alignItems: "center" as const, gap: 7, paddingVertical: 5, paddingRight: 8 },
  groupBackText: { color: "#C3C0FF", fontSize: 11, fontWeight: "700" as const },
  groupIntro: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#343653", backgroundColor: "#141729" },
  groupIntroTitleRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  groupIntroTitle: { color: "#F0EEFF", fontSize: 14, fontWeight: "800" as const },
  groupIntroText: { color: "#9BA6B8", fontSize: 11, lineHeight: 16, marginTop: 7 },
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
  assessmentSection: { gap: 12, marginTop: 14, padding: 12, borderRadius: 13, backgroundColor: "#0D1421", borderWidth: 1, borderColor: "#263145" },
  assessmentBlock: { gap: 7 },
  assessmentHeadingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6 },
  assessmentHeading: { color: "#D8DCEA", fontSize: 10, fontWeight: "800" as const },
  assessmentItem: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7, paddingLeft: 3 },
  strengthDot: { width: 5, height: 5, borderRadius: 3, marginTop: 5, backgroundColor: "#55D6AC" },
  limitDot: { width: 5, height: 5, borderRadius: 3, marginTop: 5, backgroundColor: "#F2C875" },
  assessmentText: { flex: 1, color: "#9BA6B8", fontSize: 10, lineHeight: 15 },
  comparisonCard: { borderRadius: 18, borderWidth: 1, borderColor: "#393653", backgroundColor: "#17162A", overflow: "hidden" as const },
  comparisonHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 14 },
  comparisonHeaderIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#292544", alignItems: "center" as const, justifyContent: "center" as const },
  comparisonTitle: { flex: 1, color: "#F0EEFF", fontSize: 13, lineHeight: 19, fontWeight: "700" as const },
  comparisonBody: { gap: 10, paddingHorizontal: 14, paddingBottom: 14 },
  comparisonIntro: { color: "#B5B1CE", fontSize: 11, lineHeight: 17 },
  comparisonHint: { color: "#8E8BA9", fontSize: 10, lineHeight: 15 },
  comparisonTableScroll: { paddingBottom: 3 },
  comparisonTable: { borderWidth: 1, borderColor: "#34334F", borderRadius: 12, overflow: "hidden" as const, backgroundColor: "#101321" },
  comparisonRow: { flexDirection: "row" as const, borderBottomWidth: 1, borderBottomColor: "#2B2D42" },
  comparisonHeadRow: { backgroundColor: "#22213B" },
  comparisonHeadCell: { width: 190, paddingHorizontal: 10, paddingVertical: 10, color: "#D6D2FF", fontSize: 10, lineHeight: 14, fontWeight: "800" as const, borderRightWidth: 1, borderRightColor: "#34334F" },
  comparisonCell: { width: 190, paddingHorizontal: 10, paddingVertical: 10, color: "#C1C5D5", fontSize: 10, lineHeight: 15, borderRightWidth: 1, borderRightColor: "#2B2D42" },
  comparisonTopicCell: { width: 112, color: "#E2DFFF", fontWeight: "700" as const },
  comparisonSummaryTitle: { color: "#EAE8FB", fontSize: 12, fontWeight: "700" as const, marginTop: 3 },
  comparisonBullet: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8 },
  comparisonSummaryText: { flex: 1, color: "#B7BDCD", fontSize: 11, lineHeight: 17 },
  comparisonCaution: { marginTop: 2 },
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
