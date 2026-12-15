import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  IMAGE_GENERATOR_MODELS,
  GENERATOR_NO_QUOTA_NOTE,
} from "@/lib/generator-catalog";
import {
  cancelImageGeneratorModelDownload,
  downloadImageGeneratorModel,
  getVerifiedImageGeneratorModelFile,
  ImageGeneratorDownloadProgress,
  ImageGeneratorModelId,
  removeImageGeneratorModel,
} from "@/lib/image-generator-download";

const MODEL = IMAGE_GENERATOR_MODELS[0];
type GenerationMode = "text-to-image" | "image-to-image";
type ActiveDownload = { modelId: ImageGeneratorModelId; progress: ImageGeneratorDownloadProgress | null } | null;

type PickedImage = { uri: string; name: string };

function formatBytes(bytes: number): string {
  const gb = bytes / 1_000_000_000;
  const gib = bytes / 1024 ** 3;
  return `${gb.toFixed(2)} GB · ${gib.toFixed(2)} GiB`;
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : "Operazione non riuscita. Riprova.";
}

export default function ImageGeneratorScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<GenerationMode>("text-to-image");
  const [prompt, setPrompt] = useState("");
  const [sourceImage, setSourceImage] = useState<PickedImage | null>(null);
  const [installed, setInstalled] = useState(false);
  const [checking, setChecking] = useState(Platform.OS !== "web");
  const [download, setDownload] = useState<ActiveDownload>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refreshInstalled = useCallback(async () => {
    if (Platform.OS === "web") {
      setChecking(false);
      return;
    }
    try {
      const file = await getVerifiedImageGeneratorModelFile(MODEL.id);
      setInstalled(Boolean(file));
      setError("");
    } catch {
      setInstalled(false);
      setError("Non riesco a verificare il file del modello sul dispositivo.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refreshInstalled(), 0);
    return () => clearTimeout(timer);
  }, [refreshInstalled]);

  const pickSourceImage = async () => {
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 1,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setSourceImage({
        uri: asset.uri,
        name: asset.fileName ?? "immagine-selezionata",
      });
    } catch (pickerError) {
      setError(messageFrom(pickerError));
    }
  };

  const startDownload = async () => {
    if (download || Platform.OS === "web") return;
    setError("");
    setNotice("");
    setDownload({ modelId: MODEL.id, progress: null });
    try {
      await downloadImageGeneratorModel(MODEL.id, (progress) => {
        setDownload({ modelId: MODEL.id, progress });
      });
      await refreshInstalled();
      setNotice("Download completato: dimensione e SHA-256 verificati. Il file è salvato nella memoria privata dell’app.");
    } catch (downloadError) {
      setError(messageFrom(downloadError));
      await refreshInstalled();
    } finally {
      setDownload(null);
    }
  };

  const removeModel = async () => {
    const confirmed = () => {
      void removeImageGeneratorModel(MODEL.id)
        .then(async () => {
          setInstalled(false);
          setNotice("Modello rimosso dal dispositivo.");
          setError("");
        })
        .catch((removeError) => setError(messageFrom(removeError)));
    };
    const message = `Rimuovere ${MODEL.title} (${formatBytes(MODEL.bytes)}) dalla memoria privata dell’app? Potrai scaricarlo di nuovo.`;
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) confirmed();
      return;
    }
    Alert.alert("Rimuovi modello", message, [
      { text: "Annulla", style: "cancel" },
      { text: "Rimuovi", style: "destructive", onPress: confirmed },
    ]);
  };

  const downloadPercent = download?.progress
    ? download.progress.percent ?? Math.min(100, (download.progress.bytesWritten / MODEL.bytes) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>GENERATORE AI · LOCALE</Text>
            <Text style={styles.title}>Generazione immagini</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="images-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 28, 34) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <Text style={styles.heroKicker}>FLUSSO DI LAVORO</Text>
            <Text style={styles.heroTitle}>Scegli come partire</Text>
            <Text style={styles.bodyText}>
              Prepara un prompt per creare un’immagine da testo oppure seleziona
              un’immagine del telefono da usare come riferimento per l’image-to-image.
            </Text>
          </View>

          <View style={styles.modeRow} accessibilityRole="tablist">
            <Pressable
              onPress={() => setMode("text-to-image")}
              style={[styles.modeButton, mode === "text-to-image" && styles.modeButtonSelected]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "text-to-image" }}
            >
              <Ionicons name="text-outline" size={17} color={mode === "text-to-image" ? "#FFFFFF" : "#AAB2C2"} />
              <Text style={[styles.modeText, mode === "text-to-image" && styles.modeTextSelected]}>Text-to-image</Text>
            </Pressable>
            <Pressable
              onPress={() => setMode("image-to-image")}
              style={[styles.modeButton, mode === "image-to-image" && styles.modeButtonSelected]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "image-to-image" }}
            >
              <Ionicons name="image-outline" size={17} color={mode === "image-to-image" ? "#FFFFFF" : "#AAB2C2"} />
              <Text style={[styles.modeText, mode === "image-to-image" && styles.modeTextSelected]}>Image-to-image</Text>
            </Pressable>
          </View>

          {mode === "image-to-image" ? (
            <View style={styles.sourceCard}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="image-outline" size={18} color="#A9A5FF" />
                <Text style={styles.sectionTitle}>Immagine di partenza</Text>
              </View>
              {sourceImage ? (
                <View style={styles.selectedImageRow}>
                  <Image source={{ uri: sourceImage.uri }} style={styles.sourcePreview} />
                  <View style={styles.selectedImageCopy}>
                    <Text numberOfLines={2} style={styles.selectedImageName}>{sourceImage.name}</Text>
                    <Text style={styles.mutedText}>Selezionata dal dispositivo</Text>
                  </View>
                  <Pressable onPress={() => setSourceImage(null)} style={styles.removeImageButton} accessibilityRole="button" accessibilityLabel="Rimuovi immagine selezionata">
                    <Ionicons name="close" size={18} color="#E9EAF2" />
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.bodyText}>Scegli una foto locale come riferimento. L’immagine non viene caricata online.</Text>
              )}
              <Pressable onPress={() => void pickSourceImage()} style={styles.secondaryButton} accessibilityRole="button">
                <Ionicons name="folder-open-outline" size={17} color="#DAD7FF" />
                <Text style={styles.secondaryButtonText}>{sourceImage ? "Cambia immagine" : "Scegli dal telefono"}</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.promptCard}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="create-outline" size={18} color="#A9A5FF" />
              <Text style={styles.sectionTitle}>Descrivi l’immagine</Text>
            </View>
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder={mode === "text-to-image" ? "Es. Una piccola baita tra le montagne, luce calda al tramonto…" : "Es. Trasforma la scena in un’illustrazione ad acquerello…"}
              placeholderTextColor="#758197"
              multiline
              maxLength={2000}
              textAlignVertical="top"
              style={styles.promptInput}
              accessibilityLabel="Descrizione per la generazione dell’immagine"
            />
            <Text style={styles.counter}>{prompt.length}/2000</Text>
          </View>

          <View style={styles.runtimeNotice}>
            <Ionicons name="information-circle-outline" size={19} color="#F2C875" />
            <View style={styles.runtimeCopy}>
              <Text style={styles.runtimeTitle}>Interfaccia pronta, runtime non integrato</Text>
              <Text style={styles.runtimeText}>
                Questa build permette di preparare prompt e immagine di riferimento e scaricare il modello, ma non può ancora produrre immagini: l’APK non include un runtime FLUX/diffusion compatibile. Nessun prompt o file viene inviato a un servizio cloud.
              </Text>
            </View>
          </View>

          <Pressable disabled style={[styles.generateButton, styles.disabledButton]} accessibilityRole="button" accessibilityState={{ disabled: true }}>
            <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
            <Text style={styles.generateButtonText}>Generazione non disponibile in questa build</Text>
          </Pressable>

          <View style={styles.modelSectionHeading}>
            <View>
              <Text style={styles.eyebrow}>MODELLI DISPONIBILI</Text>
              <Text style={styles.sectionHeading}>Scarica un modello</Text>
            </View>
            <Text style={styles.modelCount}>{IMAGE_GENERATOR_MODELS.length}</Text>
          </View>

          {IMAGE_GENERATOR_MODELS.map((model) => (
            <View key={model.id} style={styles.modelCard}>
              <View style={styles.modelTitleRow}>
                <View style={styles.modelIcon}>
                  <Ionicons name="hardware-chip-outline" size={20} color={installed ? "#55D6AC" : "#C3C0FF"} />
                </View>
                <View style={styles.modelCopy}>
                  <Text style={styles.modelTitle}>{model.title}</Text>
                  <Text style={styles.modelSubtitle}>{model.developer}</Text>
                </View>
              </View>
              <View style={styles.metadataGrid}>
                <MetaTile label="FILE" value={formatBytes(model.bytes)} />
                <MetaTile label="FORMATO" value={model.quantization} />
                <MetaTile label="LICENZA" value={model.license} />
                <MetaTile label="ARCHITETTURA" value={model.architecture} />
              </View>
              <Text style={styles.fingerprintLabel}>SHA-256 atteso</Text>
              <Text selectable style={styles.fingerprint}>{model.sha256}</Text>
              <Text style={styles.modelNote}>
                Il download occupa circa 4,3 GB, richiede connessione e spazio libero. Viene salvato nella memoria privata dell’app e verificato tramite dimensione e SHA-256; non è incluso nell’APK.
              </Text>

              {download?.modelId === model.id ? (
                <View style={styles.progressBlock}>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${downloadPercent}%` }]} />
                  </View>
                  <View style={styles.progressLabels}>
                    <Text style={styles.mutedText}>
                      {download.progress ? `${formatBytes(download.progress.bytesWritten)} di ${formatBytes(model.bytes)}` : "Connessione…"}
                    </Text>
                    <Text style={styles.mutedText}>{Math.round(downloadPercent)}%</Text>
                  </View>
                </View>
              ) : null}

              {checking ? (
                <View style={styles.checkingRow}>
                  <ActivityIndicator color="#A6A5F4" />
                  <Text style={styles.mutedText}>Verifica modello installato…</Text>
                </View>
              ) : download?.modelId === model.id ? (
                <Pressable onPress={() => cancelImageGeneratorModelDownload(model.id)} style={styles.cancelButton} accessibilityRole="button">
                  <Ionicons name="close-circle-outline" size={17} color="#FFADB5" />
                  <Text style={styles.cancelText}>Annulla download</Text>
                </Pressable>
              ) : installed ? (
                <View style={styles.installedActions}>
                  <View style={styles.installedBadge}>
                    <Ionicons name="checkmark-circle" size={17} color="#55D6AC" />
                    <Text style={styles.installedText}>Scaricato · SHA-256 verificato</Text>
                  </View>
                  <Pressable onPress={() => void removeModel()} style={styles.removeButton} accessibilityRole="button" accessibilityLabel="Rimuovi modello immagini">
                    <Ionicons name="trash-outline" size={18} color="#A8B1C1" />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => void startDownload()}
                  disabled={Platform.OS === "web"}
                  style={[styles.downloadButton, Platform.OS === "web" && styles.disabledButton]}
                  accessibilityRole="button"
                >
                  <Ionicons name="download-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.downloadButtonText}>Scarica modello · {formatBytes(model.bytes)}</Text>
                </Pressable>
              )}

              <Pressable onPress={() => void Linking.openURL(model.filePageUrl).catch(() => undefined)} style={styles.sourceLink} accessibilityRole="link">
                <Text style={styles.sourceLinkText}>Fonte ufficiale del file e scheda modello</Text>
                <Ionicons name="open-outline" size={15} color="#B9B4FF" />
              </Pressable>
            </View>
          ))}

          {Platform.OS === "web" ? (
            <View style={styles.platformNotice}>
              <Ionicons name="phone-portrait-outline" size={17} color="#F2C875" />
              <Text style={styles.platformText}>Il download del GGUF è disponibile nell’APK Android, non nella Preview Web.</Text>
            </View>
          ) : null}
          {error ? <Text style={styles.errorBanner}>{error}</Text> : null}
          {notice ? <Text style={styles.successBanner}>{notice}</Text> : null}

          <View style={styles.privacyNote}>
            <Ionicons name="lock-closed-outline" size={15} color="#8D98AB" />
            <Text style={styles.privacyText}>{GENERATOR_NO_QUOTA_NOTE}</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaTile}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 12 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 },
  title: { color: "#F1F3F8", fontSize: 22, fontWeight: "700" as const, marginTop: 3 },
  headerIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  heroCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A", gap: 7 },
  heroKicker: { color: "#B8B4E8", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1.1 },
  heroTitle: { color: "#F0EEFF", fontSize: 17, fontWeight: "800" as const },
  bodyText: { color: "#A9B1C1", fontSize: 11, lineHeight: 17 },
  modeRow: { flexDirection: "row" as const, gap: 8 },
  modeButton: { flex: 1, minHeight: 46, paddingHorizontal: 8, borderRadius: 13, borderWidth: 1, borderColor: "#343653", backgroundColor: "#121729", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  modeButtonSelected: { borderColor: "#6B63D8", backgroundColor: "#302B63" },
  modeText: { color: "#AAB2C2", fontSize: 10, fontWeight: "700" as const },
  modeTextSelected: { color: "#FFFFFF" },
  sourceCard: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#30354B", backgroundColor: "#111827", gap: 11 },
  sectionTitleRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  sectionTitle: { color: "#E9EAF2", fontSize: 12, fontWeight: "800" as const },
  selectedImageRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  sourcePreview: { width: 64, height: 64, borderRadius: 12, backgroundColor: "#20283A" },
  selectedImageCopy: { flex: 1, gap: 4 },
  selectedImageName: { color: "#E5E7F0", fontSize: 10, fontWeight: "700" as const },
  mutedText: { color: "#929DB0", fontSize: 9, lineHeight: 14 },
  removeImageButton: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#2B3041", alignItems: "center" as const, justifyContent: "center" as const },
  secondaryButton: { minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: "#454267", backgroundColor: "#1D1C35", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  secondaryButtonText: { color: "#DAD7FF", fontSize: 10, fontWeight: "700" as const },
  promptCard: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#30354B", backgroundColor: "#111827", gap: 9 },
  promptInput: { minHeight: 126, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#0A111F", color: "#F0F1F6", fontSize: 12, lineHeight: 18 },
  counter: { color: "#778398", fontSize: 9, alignSelf: "flex-end" as const },
  runtimeNotice: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, padding: 13, borderRadius: 14, backgroundColor: "#292316", borderWidth: 1, borderColor: "#55462B" },
  runtimeCopy: { flex: 1, gap: 4 },
  runtimeTitle: { color: "#FFE4B0", fontSize: 11, fontWeight: "800" as const },
  runtimeText: { color: "#E1D2AE", fontSize: 10, lineHeight: 15 },
  generateButton: { minHeight: 46, borderRadius: 13, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, backgroundColor: "#6259E8", paddingHorizontal: 10 },
  disabledButton: { opacity: 0.48 },
  generateButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" as const, textAlign: "center" as const },
  modelSectionHeading: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, paddingTop: 6 },
  sectionHeading: { color: "#F1F3F8", fontSize: 16, fontWeight: "800" as const, marginTop: 4 },
  modelCount: { color: "#C3C0FF", fontSize: 13, fontWeight: "800" as const, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: "#252342" },
  modelCard: { padding: 14, borderRadius: 17, borderWidth: 1, borderColor: "#30354B", backgroundColor: "#111827", gap: 11 },
  modelTitleRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  modelIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#242341", alignItems: "center" as const, justifyContent: "center" as const },
  modelCopy: { flex: 1, gap: 4 },
  modelTitle: { color: "#E9ECF4", fontSize: 12, fontWeight: "800" as const },
  modelSubtitle: { color: "#8D98AB", fontSize: 9, lineHeight: 14 },
  metadataGrid: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 7 },
  metaTile: { flexGrow: 1, flexBasis: "42%" as const, minHeight: 54, padding: 9, borderRadius: 11, backgroundColor: "#171A2B", borderWidth: 1, borderColor: "#2A2D47" },
  metaLabel: { color: "#8D93AE", fontSize: 8, fontWeight: "800" as const, letterSpacing: 0.7 },
  metaValue: { color: "#DAD7FF", fontSize: 9, lineHeight: 13, fontWeight: "700" as const, marginTop: 5 },
  fingerprintLabel: { color: "#9BA6B8", fontSize: 9, fontWeight: "700" as const },
  fingerprint: { color: "#C3C0FF", fontSize: 8, lineHeight: 12, fontFamily: "monospace" as const },
  modelNote: { color: "#A9B1C1", fontSize: 10, lineHeight: 15 },
  progressBlock: { gap: 7 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: "#293449", overflow: "hidden" as const },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: "#8B83FF" },
  progressLabels: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const },
  checkingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, minHeight: 40 },
  downloadButton: { minHeight: 43, borderRadius: 12, backgroundColor: "#6259E8", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, paddingHorizontal: 10 },
  downloadButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" as const, textAlign: "center" as const },
  cancelButton: { minHeight: 41, borderRadius: 12, borderWidth: 1, borderColor: "#58313B", backgroundColor: "#2C1B25", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  cancelText: { color: "#FFADB5", fontSize: 10, fontWeight: "700" as const },
  installedActions: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  installedBadge: { flex: 1, minHeight: 40, borderRadius: 12, backgroundColor: "#142E29", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  installedText: { color: "#76DDB9", fontSize: 9, fontWeight: "700" as const },
  removeButton: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, borderColor: "#374255", backgroundColor: "#172130", alignItems: "center" as const, justifyContent: "center" as const },
  sourceLink: { minHeight: 38, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 7, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: "#343653", backgroundColor: "#181A2B" },
  sourceLinkText: { flex: 1, color: "#CACAF2", fontSize: 9, lineHeight: 14, fontWeight: "600" as const },
  platformNotice: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#282317" },
  platformText: { flex: 1, color: "#E8D5A2", fontSize: 10, lineHeight: 15 },
  errorBanner: { color: "#FFADB5", fontSize: 11, lineHeight: 16, padding: 11, borderRadius: 12, backgroundColor: "#321A24" },
  successBanner: { color: "#76E1BB", fontSize: 10, lineHeight: 15, padding: 11, borderRadius: 12, backgroundColor: "#142E29" },
  privacyNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7, paddingHorizontal: 2 },
  privacyText: { flex: 1, color: "#7F8BA0", fontSize: 9, lineHeight: 14 },
};
