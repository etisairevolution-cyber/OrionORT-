import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import { useLanguage } from "@/lib/i18n";
import { localizeErrorMessage } from "@/lib/localized-errors";

const initialInstalled: Record<LocalModelId, boolean> = {
  llama: false,
  "orionort-lite": false,
  personal: false,
  "orionort-lite-v2": false,
  "orionort-nova": false,
  "orion-qwen-lua": false,
  "orionort-apex": false,
  "phi-2-q6": false,
  "phi-2-q8": false,
  "granite-1b-q6": false,
  "granite-3b-q6": false,
  "smollm-360m-q6": false,
  "smollm-3b-q6": false,
  "deepseek-coder-q6": false,
  "deepseek-coder-q8": false,
  "starcoder-1b-q6": false,
};

type DownloadState = {
  modelId: LocalModelId;
  progress: ModelDownloadProgress | null;
} | null;

type AdditionalCategory = "assistants" | "orionort";
type AssistantFamily = "llama" | "qwen" | "phi" | "granite" | "smollm" | "deepseek" | "starcoder";
type OrionortFamily = "apex" | "lite";

const ORIONORT_MODEL_IDS = new Set<LocalModelId>([
  "orionort-lite",
  "orionort-lite-v2",
  "orionort-apex",
]);
const ASSISTANT_MODEL_IDS_BY_FAMILY: Record<AssistantFamily, ReadonlySet<LocalModelId>> = {
  llama: new Set(["llama"]),
  qwen: new Set(["orionort-nova", "orion-qwen-lua"]),
  phi: new Set(["phi-2-q6", "phi-2-q8"]),
  granite: new Set(["granite-1b-q6", "granite-3b-q6"]),
  smollm: new Set(["smollm-360m-q6", "smollm-3b-q6"]),
  deepseek: new Set(["deepseek-coder-q6", "deepseek-coder-q8"]),
  starcoder: new Set(["starcoder-1b-q6"]),
};

const ASSISTANT_FAMILY_LABELS: Record<AssistantFamily, string> = {
  llama: "Llama",
  qwen: "Qwen",
  phi: "Phi",
  granite: "Granite",
  smollm: "SmolLM",
  deepseek: "DeepSeek Coder",
  starcoder: "StarCoder",
};

function formatModelSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  return `${(bytes / 1_000_000).toFixed(bytes >= 100_000_000 ? 0 : 1)} MB`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "OP_FAILED";
}

const VERSION_COMPARISON_ROWS = [
  {
    topic: "Parametri",
    v1: "29.994.281",
    v2: "97.737.216 · circa 3,26×",
  },
  {
    topic: "Architettura",
    v1: "GPT-2; layer e dimensioni non documentati nella scheda v1",
    v2: "GPT-2 decoder-only · 12 layer · hidden 768 · 12 teste",
  },
  {
    topic: "Tokenizzazione",
    v1: "Dizionario di 65.798 lemmi; tokenizer non specificato",
    v2: "Byte-level BPE · vocabolario 16.000",
  },
  {
    topic: "Dati e training",
    v1: "Esempi di definizione · 3.000 passi di fine-tuning · lr 5e-5 · batch 2",
    v2: "Pesi casuali · 4 testi Gutenberg · 200 passi · blocco 128 · circa 102.400 token · CPU senza GPU",
  },
  {
    topic: "Loss e valutazione",
    v1: "Errore di training in miglioramento; nessuna valutazione indipendente completata",
    v2: "Loss di validazione 9,8285 → 7,5490 nel training v2; non direttamente confrontabile con v1",
  },
  {
    topic: "Contesto",
    v1: "512 token",
    v2: "512 token · invariato",
  },
  {
    topic: "Formato del file",
    v1: "PyTorch .pt e GGUF FP32 · GGUF app 119.993.760 byte",
    v2: "GGUF F16 · 197.063.008 byte",
  },
  {
    topic: "Uso e limiti",
    v1: "Prototipo sperimentale di definizioni; output da verificare",
    v2: "Esperimento educativo di completamento testuale; non instruction-tuned; output potenzialmente antiquati, incoerenti o ripetitivi",
  },
] as const;

function ApexDevelopmentCard() {
  const { t } = useLanguage();
  const [opacity] = useState(() => new Animated.Value(0));
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void AsyncStorage.getItem("orionort.apex-announcement-seen.v2").then(
      async (seen) => {
        if (cancelled) return;
        if (seen === "true") return;
        setVisible(true);
        Animated.sequence([
          Animated.timing(opacity, { toValue: 1, duration: 520, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.93, duration: 180, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        ]).start();
        await AsyncStorage.setItem("orionort.apex-announcement-seen.v2", "true").catch(() => undefined);
      },
    ).catch(() => {
      if (!cancelled) {
        setVisible(true);
        Animated.timing(opacity, { toValue: 1, duration: 520, useNativeDriver: true }).start();
      }
    });
    return () => { cancelled = true; };
  }, [opacity]);

  if (!visible) return null;
  return (
    <Animated.View style={[styles.apexCard, { opacity }]}>
      <View style={styles.apexIcon}><Ionicons name="rocket-outline" size={21} color="#E4D8FF" /></View>
      <View style={styles.apexCopy}>
        <View style={styles.apexHeading}>
          <Text style={styles.apexTitle}>{t("additional.apexTitle")}</Text>
          <Text style={styles.apexBadge}>119,6M</Text>
        </View>
        <Text style={styles.apexText}>{t("additional.apexText")}</Text>
      </View>
    </Animated.View>
  );
}

function VersionComparisonPanel() {
  const { t } = useLanguage();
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
          {t("additional.compareTitle")}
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
            {t("additional.compareIntro")}
          </Text>
          <Text style={styles.comparisonHint}>
            {t("additional.compareHint")}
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
                  {t("additional.aspect")}
                </Text>
                <Text style={styles.comparisonHeadCell}>ORIONORT-lite 30M</Text>
                <Text style={styles.comparisonHeadCell}>ORIONORT-lite v2</Text>
              </View>
              {VERSION_COMPARISON_ROWS.map((row) => (
                <View key={{ "Parametri": t("additional.rowParameters"), "Architettura": t("additional.rowArchitecture"), "Tokenizzazione": t("additional.rowTokenization"), "Dati e training": t("additional.rowData"), "Loss e valutazione": t("additional.rowLoss"), "Contesto": t("additional.rowContext"), "Formato del file": t("additional.rowFormat"), "Uso e limiti": t("additional.rowUsage") }[row.topic] ?? row.topic} style={styles.comparisonRow}>
                  <Text style={[styles.comparisonCell, styles.comparisonTopicCell]}>
                    {{ "Parametri": t("additional.rowParameters"), "Architettura": t("additional.rowArchitecture"), "Tokenizzazione": t("additional.rowTokenization"), "Dati e training": t("additional.rowData"), "Loss e valutazione": t("additional.rowLoss"), "Contesto": t("additional.rowContext"), "Formato del file": t("additional.rowFormat"), "Uso e limiti": t("additional.rowUsage") }[row.topic] ?? row.topic}
                  </Text>
                  <Text style={styles.comparisonCell}>{({ "29.994.281": "29.994.281", "97.737.216 · circa 3,26×": t("additional.cmpParamsV2"), "GPT-2; layer e dimensioni non documentati nella scheda v1": t("additional.cmpArchV1"), "GPT-2 decoder-only · 12 layer · hidden 768 · 12 teste": t("additional.cmpArchV2"), "Dizionario di 65.798 lemmi; tokenizer non specificato": t("additional.cmpTokV1"), "Byte-level BPE · vocabolario 16.000": t("additional.cmpTokV2"), "Esempi di definizione · 3.000 passi di fine-tuning · lr 5e-5 · batch 2": t("additional.cmpDataV1"), "Pesi casuali · 4 testi Gutenberg · 200 passi · blocco 128 · circa 102.400 token · CPU senza GPU": t("additional.cmpDataV2"), "Errore di training in miglioramento; nessuna valutazione indipendente completata": t("additional.cmpLossV1"), "Loss di validazione 9,8285 → 7,5490 nel training v2; non direttamente confrontabile con v1": t("additional.cmpLossV2"), "512 token": "512 token", "512 token · invariato": t("additional.cmpContextV2"), "PyTorch .pt e GGUF FP32 · GGUF app 119.993.760 byte": t("additional.cmpFormatV1"), "GGUF F16 · 197.063.008 byte": t("additional.cmpFormatV2"), "Prototipo sperimentale di definizioni; output da verificare": t("additional.cmpUseV1"), "Esperimento educativo di completamento testuale; non instruction-tuned; output potenzialmente antiquati, incoerenti o ripetitivi": t("additional.cmpUseV2") }[row.v1] ?? row.v1)}</Text>
                  <Text style={styles.comparisonCell}>{({ "97.737.216 · circa 3,26×": t("additional.cmpParamsV2"), "GPT-2 decoder-only · 12 layer · hidden 768 · 12 teste": t("additional.cmpArchV2"), "Byte-level BPE · vocabolario 16.000": t("additional.cmpTokV2"), "Pesi casuali · 4 testi Gutenberg · 200 passi · blocco 128 · circa 102.400 token · CPU senza GPU": t("additional.cmpDataV2"), "Loss di validazione 9,8285 → 7,5490 nel training v2; non direttamente confrontabile con v1": t("additional.cmpLossV2"), "512 token · invariato": t("additional.cmpContextV2"), "GGUF F16 · 197.063.008 byte": t("additional.cmpFormatV2"), "Esperimento educativo di completamento testuale; non instruction-tuned; output potenzialmente antiquati, incoerenti o ripetitivi": t("additional.cmpUseV2") }[row.v2] ?? row.v2)}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
          <Text style={styles.comparisonSummaryTitle}>{t("additional.summaryTitle")}</Text>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              {t("additional.summary1")}
            </Text>
          </View>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              {t("additional.summary2")}
            </Text>
          </View>
          <View style={styles.comparisonBullet}>
            <Ionicons name="checkmark-circle" size={16} color="#55D6AC" />
            <Text style={styles.comparisonSummaryText}>
              {t("additional.summary3")}
            </Text>
          </View>
          <View style={[styles.infoBanner, styles.comparisonCaution]}>
            <Ionicons name="warning-outline" size={17} color="#F2C875" />
            <Text style={styles.infoText}>
              {t("additional.compareCaution")}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function AdditionalScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useLanguage();
  const [installed, setInstalled] = useState<Record<LocalModelId, boolean>>(initialInstalled);
  const [selectedModel, setSelectedModel] = useState<LocalModelId>(DEFAULT_LOCAL_MODEL_ID);
  const [download, setDownload] = useState<DownloadState>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(Platform.OS !== "web");
  const [activeCategory, setActiveCategory] = useState<AdditionalCategory | null>(null);
  const [securityNoticeVisible, setSecurityNoticeVisible] = useState(false);
  const [activeAssistantFamily, setActiveAssistantFamily] = useState<AssistantFamily | null>(null);
  const [activeOrionortFamily, setActiveOrionortFamily] = useState<OrionortFamily | null>(null);
  const apexWelcomePlayer = useVideoPlayer(
    require("../assets/model-presentation/orionort-apex-1.1-welcome.mp4"),
    (player) => {
      player.loop = true;
      player.muted = true;
    },
  );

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
      setError(t("additional.verifyError"));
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
    if (getLocalModelOption(modelId).downloadable === false) return;
    setBusy(true);
    setError("");
    setNotice("");
    setDownload({ modelId, progress: null });
    try {
      await downloadLocalModel(modelId, (progress) => {
        setDownload({ modelId, progress });
      });
      await refresh();
      setNotice(t("additional.readyOffline", { model: getLocalModelOption(modelId).label }));
    } catch (downloadError) {
      setError(localizeErrorMessage(downloadError, locale, t));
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
      setNotice(t("additional.removedNotice", { model: getLocalModelOption(modelId).label }));
    } catch (removeError) {
      setError(localizeErrorMessage(removeError, locale, t));
    }
  };

  const requestRemoval = (modelId: LocalModelId) => {
    const modelName = getLocalModelOption(modelId).label;
    const message = t("additional.removeConfirm", { name: modelName });
    if (Platform.OS === "web") {
      if (window.confirm(message)) void performRemoval(modelId);
      return;
    }
    Alert.alert(t("additional.removeModel"), message, [
      { text: t("chat.cancel"), style: "cancel" },
      { text: t("chat.delete"), style: "destructive", onPress: () => void performRemoval(modelId) },
    ]);
  };

  const selectModelForChat = async (modelId: LocalModelId) => {
    if (!installed[modelId]) return;
    await AsyncStorage.setItem(MODEL_SELECTION_STORAGE_KEY, modelId);
    setSelectedModel(modelId);
    setNotice(t("additional.selectedForChat", { model: getLocalModelOption(modelId).label }));
    router.back();
  };

  const visibleModels = LOCAL_MODELS.filter((model) =>
    activeCategory === "orionort"
      ? activeOrionortFamily === "apex"
        ? model.id === "orionort-apex"
        : activeOrionortFamily === "lite"
          ? model.id === "orionort-lite" || model.id === "orionort-lite-v2"
          : ORIONORT_MODEL_IDS.has(model.id)
      : activeCategory === "assistants" && activeAssistantFamily
        ? ASSISTANT_MODEL_IDS_BY_FAMILY[activeAssistantFamily].has(model.id)
        : false,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("additional.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("additional.eyebrow")}</Text>
            <Text style={styles.title}>{t("additional.title")}</Text>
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
            <Text style={styles.introTitle}>{t("additional.introTitle")}</Text>
            <Text style={styles.introText}>
              {t("additional.introText")}
            </Text>
          </View>

          {Platform.OS === "web" ? (
            <View style={styles.infoBanner}>
              <Ionicons name="information-circle-outline" size={17} color="#F2C875" />
              <Text style={styles.infoText}>{t("additional.webOnly")}</Text>
            </View>
          ) : null}

          {error ? <Text style={styles.errorBanner}>{error}</Text> : null}
          {notice ? <Text style={styles.successBanner}>{notice}</Text> : null}
          {checking ? (
            <View style={styles.checkingRow}>
              <ActivityIndicator color="#A6A5F4" />
              <Text style={styles.checkingText}>{t("additional.verifying")}</Text>
            </View>
          ) : null}

          <View style={styles.categoryList}>
            <Pressable
              onPress={() => {
                setActiveCategory((current) => current === "assistants" ? null : "assistants");
                setActiveAssistantFamily(null);
                setActiveOrionortFamily(null);
              }}
              style={[styles.categoryCard, activeCategory === "assistants" && styles.categoryCardActive]}
              accessibilityRole="button"
              accessibilityState={{ expanded: activeCategory === "assistants" }}
            >
              <View style={[styles.categoryIcon, styles.assistantCategoryIcon]}><Ionicons name="chatbubbles-outline" size={20} color="#A9E4FF" /></View>
              <View style={styles.categoryCopy}>
                <Text style={styles.categoryTitle}>{t("additional.aiAssistants")}</Text>
                <Text style={styles.categoryDetail}>Llama · Qwen · GGUF personali</Text>
              </View>
              <Ionicons name={activeCategory === "assistants" ? "chevron-up" : "chevron-down"} size={18} color="#A9A2E8" />
            </Pressable>
            <Pressable
              onPress={() => {
                setActiveCategory((current) => current === "orionort" ? null : "orionort");
                setActiveOrionortFamily(null);
                setSecurityNoticeVisible(true);
                setActiveAssistantFamily(null);
              }}
              style={[styles.categoryCard, activeCategory === "orionort" && styles.categoryCardActive]}
              accessibilityRole="button"
              accessibilityState={{ expanded: activeCategory === "orionort" }}
              accessibilityLabel={t("security.badge")}
            >
              <View style={[styles.categoryIcon, styles.orionortCategoryIcon]}><Ionicons name="planet-outline" size={20} color="#D0C9FF" /></View>
              <View style={styles.categoryCopy}>
                <Text style={styles.categoryTitle}>{t("additional.orionortModels")}</Text>
                <Text style={styles.categoryDetail}>{t("orionort.lockedDetail")}</Text>
              </View>
              <Ionicons name={activeCategory === "orionort" ? "chevron-up" : "chevron-forward"} size={18} color="#F2C875" />
            </Pressable>
          </View>

          {securityNoticeVisible ? (
            <View style={styles.securityNoticeCard} accessibilityRole="alert">
              <View style={styles.securityNoticeIcon}>
                <Ionicons name="shield-checkmark-outline" size={22} color="#F2C875" />
              </View>
              <View style={styles.announce2bBox}>
                <Text style={styles.announce2bBadge}>{t("additional.announce2bBadge")}</Text>
                <Text style={styles.announce2bTitle}>{t("additional.announce2bTitle")}</Text>
                <Text style={styles.announce2bBody}>{t("additional.announce2bBody")}</Text>
              </View>
              <Text style={styles.securityNoticeBadge}>{t("security.badge").toUpperCase()}</Text>
              <Text style={styles.securityNoticeTitle}>{t("security.title")}</Text>
              <Text style={styles.securityNoticeBody}>{t("security.body")}</Text>
              <Text style={styles.securityNoticeRetry}>{t("security.retry")}</Text>
            </View>
          ) : null}

          {activeCategory === "orionort" ? (
            <View style={styles.categoryList}>
              <Pressable
                onPress={() => {
                  setActiveOrionortFamily((current) => current === "apex" ? null : "apex");
                  setSecurityNoticeVisible(false);
                  if (activeOrionortFamily !== "apex") {
                    apexWelcomePlayer.replay();
                  }
                }}
                style={[styles.categoryCard, activeOrionortFamily === "apex" && styles.categoryCardActive]}
                accessibilityRole="button"
                accessibilityState={{ expanded: activeOrionortFamily === "apex" }}
              >
                <View style={[styles.categoryIcon, styles.apexCategoryIcon]}><Ionicons name="sparkles-outline" size={20} color="#E2C5FF" /></View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>ORIONORT-APEX 1.1</Text>
                  <Text style={styles.categoryDetail}>Modello principale · scaricabile · (with Qwen 2.5)</Text>
                </View>
                <Ionicons name={activeOrionortFamily === "apex" ? "chevron-up" : "chevron-forward"} size={18} color="#C3A7FF" />
              </Pressable>
              <Pressable
                onPress={() => {
                  setActiveOrionortFamily((current) => current === "lite" ? null : "lite");
                  setSecurityNoticeVisible(false);
                }}
                style={[styles.categoryCard, activeOrionortFamily === "lite" && styles.categoryCardActive]}
                accessibilityRole="button"
                accessibilityState={{ expanded: activeOrionortFamily === "lite" }}
              >
                <View style={[styles.categoryIcon, styles.liteCategoryIcon]}><Ionicons name="lock-closed-outline" size={20} color="#F2C875" /></View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>ORIONORT-LITE</Text>
                  <Text style={styles.categoryDetail}>Prototipi storici · download non disponibile</Text>
                </View>
                <Ionicons name={activeOrionortFamily === "lite" ? "chevron-up" : "chevron-forward"} size={18} color="#F2C875" />
              </Pressable>
            </View>
          ) : null}

          {activeOrionortFamily === "apex" ? (
            <View style={styles.apexWelcomeCard}>
              <View style={styles.apexWelcomeFrame}>
                <VideoView player={apexWelcomePlayer} style={styles.apexWelcomeVideo} contentFit="cover" nativeControls={false} />
                <View style={styles.apexWelcomeOverlay}>
                  <Text style={styles.apexWelcomeEyebrow}>ORIONORT</Text>
                  <Text style={styles.apexWelcomeTitle}>APEX 1.1</Text>
                  <Text style={styles.apexWelcomeSubtitle}>Il modello principale OrionORT · (with Qwen 2.5)</Text>
                </View>
              </View>
            </View>
          ) : null}

          {activeCategory ? (
            <View style={styles.categoryHeading}>
              <Text style={styles.categoryHeadingTitle}>
                {activeCategory === "assistants" ? activeAssistantFamily ? ASSISTANT_FAMILY_LABELS[activeAssistantFamily] : t("additional.aiAssistants") : t("additional.orionortModels")}
              </Text>
              <Text style={styles.categoryHeadingSubtitle}>
                {activeCategory === "assistants" ? activeAssistantFamily === "qwen" ? t("additional.qwenVariants") : activeAssistantFamily === "llama" ? t("additional.llamaMeta") : "Modelli Apache 2.0 · Q6/Q8 · download diretto" : t("additional.orionortModels")}
              </Text>
            </View>
          ) : null}

          {activeCategory === "assistants" ? (
            <View style={styles.categoryList}>
              <Pressable onPress={() => setActiveAssistantFamily((current) => current === "llama" ? null : "llama")} style={[styles.categoryCard, activeAssistantFamily === "llama" && styles.categoryCardActive]} accessibilityRole="button" accessibilityState={{ expanded: activeAssistantFamily === "llama" }}>
                <View style={[styles.categoryIcon, styles.assistantCategoryIcon]}><Ionicons name="hardware-chip-outline" size={19} color="#A9E4FF" /></View>
                <View style={styles.categoryCopy}><Text style={styles.categoryTitle}>Llama · Meta</Text><Text style={styles.categoryDetail}>Llama 3.2 1B Instruct</Text></View>
                <Ionicons name={activeAssistantFamily === "llama" ? "chevron-up" : "chevron-forward"} size={18} color="#A9A2E8" />
              </Pressable>
              <Pressable onPress={() => setActiveAssistantFamily((current) => current === "qwen" ? null : "qwen")} style={[styles.categoryCard, activeAssistantFamily === "qwen" && styles.categoryCardActive]} accessibilityRole="button" accessibilityState={{ expanded: activeAssistantFamily === "qwen" }}>
                <View style={[styles.categoryIcon, styles.orionortCategoryIcon]}><Ionicons name="hardware-chip-outline" size={19} color="#D0C9FF" /></View>
                <View style={styles.categoryCopy}><Text style={styles.categoryTitle}>Qwen · Alibaba Cloud</Text><Text style={styles.categoryDetail}>Qwen3-4B-Instruct-2507</Text></View>
                <Ionicons name={activeAssistantFamily === "qwen" ? "chevron-up" : "chevron-forward"} size={18} color="#A9A2E8" />
              </Pressable>
              {([
                ["phi", "Phi", "Phi-2 Q6_K · Q8_0"],
                ["granite", "Granite", "Granite 1B · 3B Q6_K"],
                ["smollm", "SmolLM", "SmolLM2 360M · SmolLM3 3B Q6_K"],
                ["deepseek", "DeepSeek Coder", "1.3B Kexer Q6_K · Q8_0 · Kotlin"],
                ["starcoder", "StarCoder", "StarCoderBase 1B Q6_K"],
              ] as const).map(([family, title, detail]) => (
                <Pressable key={family} onPress={() => setActiveAssistantFamily((current) => current === family ? null : family)} style={[styles.categoryCard, activeAssistantFamily === family && styles.categoryCardActive]} accessibilityRole="button" accessibilityState={{ expanded: activeAssistantFamily === family }}>
                  <View style={[styles.categoryIcon, styles.assistantCategoryIcon]}><Ionicons name="code-slash-outline" size={19} color="#A9E4FF" /></View>
                  <View style={styles.categoryCopy}><Text style={styles.categoryTitle}>{title}</Text><Text style={styles.categoryDetail}>{detail}</Text></View>
                  <Ionicons name={activeAssistantFamily === family ? "chevron-up" : "chevron-forward"} size={18} color="#A9A2E8" />
                </Pressable>
              ))}
            </View>
          ) : null}

          {activeCategory === "assistants" ? (
            <Pressable
              onPress={() => router.push("/personal-assistants")}
              style={styles.personalCard}
              accessibilityRole="link"
              accessibilityLabel={t("additional.personalLabel")}
            >
              <View style={styles.personalIcon}><Ionicons name="folder-open-outline" size={20} color="#D0CBFF" /></View>
              <View style={styles.personalCopy}>
                <Text style={styles.personalTitle}>{t("additional.personalAssistants")}</Text>
                <Text style={styles.personalText}>{t("additional.personalText")}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#A9A2E8" />
            </Pressable>
          ) : null}

          {visibleModels.map((model) => {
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
                    <Text style={styles.modelDetail}>{t(model.detailKey)}</Text>
                  </View>
                </View>
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataText}>{formatModelSize(model.bytes)}</Text>
                  {isInstalled ? (
                    <View style={styles.installedPill}>
                      <View style={styles.installedDot} />
                      <Text style={styles.installedText}>{t("additional.installedVerified")}</Text>
                    </View>
                  ) : (
                    <Text style={styles.metadataText}>{t("additional.internetFirst")}</Text>
                  )}
                </View>

                {model.id === "orionort-lite-v2" ? (
                  <View style={[styles.infoBanner, styles.largeModelWarning]}>
                    <Ionicons name="warning-outline" size={17} color="#F2C875" />
                    <Text style={styles.infoText}>
                      {t("additional.liteV2Warning")}
                    </Text>
                  </View>
                ) : null}

                {model.id === "orionort-apex" ? (
                  <View style={[styles.infoBanner, styles.largeModelWarning]}>
                    <Ionicons name="warning-outline" size={17} color="#F2C875" />
                    <Text style={styles.infoText}>
                      {t("additional.apexWarning")}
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
                          ? t("additional.ofTotal", { done: formatModelSize(progress.bytesWritten), total: formatModelSize(model.bytes) })
                          : t("additional.connecting")}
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
                      <Text style={styles.cancelActionText}>{t("additional.cancelDownload")}</Text>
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
                        <Text style={styles.primaryActionText}>{selectedModel === model.id ? t("additional.inUse") : t("additional.useForChat")}</Text>
                      </Pressable>
                      <Pressable onPress={() => requestRemoval(model.id)} style={styles.removeAction} accessibilityRole="button" accessibilityLabel={t("additional.removeLabel", { name: model.label })}>
                        <Ionicons name="trash-outline" size={17} color="#A8B1C1" />
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      onPress={() => void startDownload(model.id)}
                      disabled={busy || Platform.OS === "web" || model.downloadable === false}
                      style={[styles.primaryAction, (busy || Platform.OS === "web" || model.downloadable === false) && styles.disabledAction]}
                      accessibilityRole="button"
                    >
                      {busy && model.downloadable !== false ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name={model.downloadable === false ? "lock-closed-outline" : "download-outline"} size={17} color="#FFFFFF" />}
                      <Text style={styles.primaryActionText}>{model.downloadable === false ? "Download non disponibile" : t("additional.downloadModel")}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}

          <View style={styles.privacyNote}>
            <Ionicons name="lock-closed-outline" size={14} color="#8D98AD" />
            <Text style={styles.privacyText}>{t("additional.privacyNote")}</Text>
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
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 },
  title: { color: "#F1F3F8", fontSize: 23, fontWeight: "700" as const, marginTop: 3 },
  headerIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  introCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#121B2A" },
  introIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#173129", alignItems: "center" as const, justifyContent: "center" as const },
  introTitle: { color: "#E8ECF5", fontSize: 15, fontWeight: "700" as const, marginTop: 11 },
  introText: { color: "#9BA6B8", fontSize: 12, lineHeight: 18, marginTop: 6 },
  infoBanner: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 13, backgroundColor: "#272315" },
  infoText: { flex: 1, color: "#E8D5A2", fontSize: 11, lineHeight: 16 },
  personalCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 11, padding: 14, borderRadius: 19, borderWidth: 1, borderColor: "#464176", backgroundColor: "#1B1A31" },
  personalIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#2A2747", borderWidth: 1, borderColor: "#514B82", alignItems: "center" as const, justifyContent: "center" as const },
  personalCopy: { flex: 1 },
  personalTitle: { color: "#F0EEFF", fontSize: 13, fontWeight: "700" as const },
  personalText: { color: "#A8A5C0", fontSize: 10, lineHeight: 15, marginTop: 4 },
  categoryList: { gap: 9 },
  categoryCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 11, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  categoryCardActive: { borderColor: "#615B9B", backgroundColor: "#19182C" },
  categoryIcon: { width: 42, height: 42, borderRadius: 21, alignItems: "center" as const, justifyContent: "center" as const },
  generatorCategoryIcon: { backgroundColor: "#3A2A1B" },
  assistantCategoryIcon: { backgroundColor: "#1B3340" },
  orionortCategoryIcon: { backgroundColor: "#292545" },
  apexCategoryIcon: { backgroundColor: "#352746", borderWidth: 1, borderColor: "#685084" },
  liteCategoryIcon: { backgroundColor: "#33270F", borderWidth: 1, borderColor: "#6B572F" },
  categoryCopy: { flex: 1 },
  categoryTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "700" as const },
  categoryDetail: { color: "#9BA6B8", fontSize: 10, lineHeight: 15, marginTop: 4 },
  categoryHeading: { paddingTop: 4, paddingBottom: 1 },
  categoryHeadingTitle: { color: "#F1F3F8", fontSize: 17, fontWeight: "700" as const },
  categoryHeadingSubtitle: { color: "#8D98AB", fontSize: 11, lineHeight: 16, marginTop: 3 },
  generatorNoticeCard: { gap: 13, padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#4B3A2D", backgroundColor: "#1E1A18" },
  generatorNoticeRow: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10 },
  generatorNoticeIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#3A2A1B", alignItems: "center" as const, justifyContent: "center" as const },
  generatorNoticeText: { color: "#C8BBAF", fontSize: 10, lineHeight: 15 },
  apexCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 11, padding: 14, borderRadius: 19, borderWidth: 1, borderColor: "#594276", backgroundColor: "#20192D" },
  apexIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#352746", borderWidth: 1, borderColor: "#685084", alignItems: "center" as const, justifyContent: "center" as const },
  apexCopy: { flex: 1 },
  apexHeading: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, flexWrap: "wrap" as const },
  apexTitle: { color: "#F1E8FF", fontSize: 12, fontWeight: "800" as const },
  apexBadge: { color: "#E2C5FF", fontSize: 9, fontWeight: "800" as const, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 99, backgroundColor: "#48335E" },
  apexText: { color: "#C3B4D0", fontSize: 10, lineHeight: 15, marginTop: 6 },
  apexWelcomeCard: { borderRadius: 18, borderWidth: 1, borderColor: "#594276", backgroundColor: "#17162A", overflow: "hidden" as const },
  apexWelcomeFrame: { height: 310, position: "relative" as const, backgroundColor: "#0D1024" },
  apexWelcomeVideo: { width: "100%" as const, height: "100%" as const },
  apexWelcomeOverlay: { position: "absolute" as const, left: 14, right: 14, bottom: 14, padding: 12, borderRadius: 13, backgroundColor: "rgba(7, 10, 26, 0.72)" },
  apexWelcomeEyebrow: { color: "#A6A5F4", fontSize: 8, fontWeight: "800" as const, letterSpacing: 1.5 },
  apexWelcomeTitle: { color: "#F5F2FF", fontSize: 24, fontWeight: "800" as const, marginTop: 3 },
  apexWelcomeSubtitle: { color: "#C4C5E0", fontSize: 10, marginTop: 3 },
  securityNoticeCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#5C4A2A", backgroundColor: "#1D180E", alignItems: "center" as const },
  announce2bBox: { borderRadius: 14, borderWidth: 1, borderColor: "#393761", backgroundColor: "#17162A", padding: 13, gap: 6, marginBottom: 12 },
  announce2bBadge: { color: "#FFD28B", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1.2 },
  announce2bTitle: { color: "#F1F3F8", fontSize: 14, fontWeight: "800" as const, lineHeight: 19 },
  announce2bBody: { color: "#B9C2D4", fontSize: 11, lineHeight: 16 },
  securityNoticeIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#33270F", alignItems: "center" as const, justifyContent: "center" as const },
  securityNoticeBadge: { color: "#F2C875", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1.2, marginTop: 12, textAlign: "center" as const },
  securityNoticeTitle: { color: "#F1E8D8", fontSize: 16, fontWeight: "700" as const, marginTop: 6, textAlign: "center" as const },
  securityNoticeBody: { color: "#D8C9A8", fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: "center" as const },
  securityNoticeRetry: { color: "#AFA284", fontSize: 11, lineHeight: 16, marginTop: 8, textAlign: "center" as const },
  largeModelWarning: { marginTop: 12 },
  errorBanner: { color: "#FFADB5", fontSize: 12, lineHeight: 17, padding: 12, borderRadius: 12, backgroundColor: "#321A24" },
  successBanner: { color: "#76E1BB", fontSize: 12, lineHeight: 17, padding: 12, borderRadius: 12, backgroundColor: "#142E29" },
  checkingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9, paddingVertical: 6 },
  checkingText: { color: "#A6A5F4", fontSize: 11 },
  modelCard: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  comparisonCard: { borderRadius: 18, borderWidth: 1, borderColor: "#393653", backgroundColor: "#17162A", overflow: "hidden" as const },
  comparisonHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 14 },
  comparisonHeaderIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#292544", alignItems: "center" as const, justifyContent: "center" as const },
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
  modelIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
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
