import { Ionicons } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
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
  FLUX2_RUNTIME_COMPONENTS,
  FLUX2_RUNTIME_DESCRIPTION,
  FLUX2_RUNTIME_HARDWARE_NOTE,
  FLUX2_RUNTIME_TOTAL_BYTES,
  GENERATOR_NO_QUOTA_NOTE,
  IMAGE_GENERATOR_MODELS,
} from "@/lib/generator-catalog";
import {
  cancelFlux2RuntimeComponentDownload,
  downloadFlux2RuntimeComponent,
  getVerifiedFlux2RuntimeFiles,
  removeFlux2RuntimeComponent,
  type Flux2DownloadProgress,
  type Flux2RuntimeComponentId,
} from "@/lib/flux2-model-download";
import {
  cancelFlux2Generation,
  generateFlux2Image,
  getFlux2NativeStatus,
  initializeFlux2Runtime,
  subscribeToFlux2Progress,
  type Flux2NativeProgress,
  type Flux2NativeStatus,
} from "@/lib/flux2-native";
import {
  finishBackgroundGeneration,
  loadBackgroundGenerationEnabled,
  startBackgroundGeneration,
} from "@/lib/background-generation";
import { addGeneratedMedia } from "@/lib/generated-media";

type GenerationMode = "text-to-image" | "image-to-image";
type PickedImage = { uri: string; name: string };
type ComponentFiles = Partial<Record<Flux2RuntimeComponentId, File>>;
type ActiveDownload = { componentId: Flux2RuntimeComponentId; progress: Flux2DownloadProgress | null } | null;

const LEGACY_MODEL = IMAGE_GENERATOR_MODELS[0];
const DIFFUSION_ID: Flux2RuntimeComponentId = "flux2-klein-4b-q4_0";
const ENCODER_ID: Flux2RuntimeComponentId = "qwen3-4b-q4_k_m";
const VAE_ID: Flux2RuntimeComponentId = "flux2-vae";
const DOWNLOAD_RESERVE_BYTES = 256 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB · ${(bytes / 1024 ** 3).toFixed(2)} GiB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(0)} MB`;
  return `${bytes.toLocaleString("it-IT")} byte`;
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : "Operazione non riuscita. Riprova.";
}

export default function ImageGeneratorScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<GenerationMode>("text-to-image");
  const [prompt, setPrompt] = useState("");
  const [sourceImage, setSourceImage] = useState<PickedImage | null>(null);
  const [componentFiles, setComponentFiles] = useState<ComponentFiles>({});
  const [checking, setChecking] = useState(true);
  const [download, setDownload] = useState<ActiveDownload>(null);
  const [nativeStatus, setNativeStatus] = useState<Flux2NativeStatus | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<Flux2NativeProgress | null>(null);
  const [generatedImageUri, setGeneratedImageUri] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const assetsReady = FLUX2_RUNTIME_COMPONENTS.every((component) => componentFiles[component.id]);
  const missingBytes = useMemo(
    () => FLUX2_RUNTIME_COMPONENTS.reduce((total, component) => total + (componentFiles[component.id] ? 0 : component.bytes), 0),
    [componentFiles],
  );
  const generationEnabled =
    Platform.OS === "android" &&
    assetsReady &&
    nativeStatus?.enabled === true &&
    !checking &&
    !generating;

  const refreshAssets = useCallback(async () => {
    if (Platform.OS === "web") {
      setNativeStatus(await getFlux2NativeStatus());
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const [files, runtimeStatus] = await Promise.all([
        getVerifiedFlux2RuntimeFiles(),
        getFlux2NativeStatus(),
      ]);
      setComponentFiles(files);
      setNativeStatus(runtimeStatus);
    } catch {
      setComponentFiles({});
      setNativeStatus(await getFlux2NativeStatus());
      setError("Non riesco a verificare i componenti locali FLUX.2.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refreshAssets(), 0);
    return () => clearTimeout(timer);
  }, [refreshAssets]);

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
      setSourceImage({ uri: asset.uri, name: asset.fileName ?? "immagine-selezionata" });
      setGeneratedImageUri("");
    } catch (pickerError) {
      setError(messageFrom(pickerError));
    }
  };

  const startDownload = async () => {
    if (download || Platform.OS === "web" || missingBytes === 0) return;
    setError("");
    setNotice("");
    try {
      const availableBytes = Paths.availableDiskSpace;
      const requiredBytes = missingBytes + DOWNLOAD_RESERVE_BYTES;
      if (availableBytes < requiredBytes) {
        throw new Error(
          `Spazio libero insufficiente: servono ${formatBytes(missingBytes)} per i componenti mancanti più ${formatBytes(DOWNLOAD_RESERVE_BYTES)} di margine; disponibili ${formatBytes(availableBytes)}. Libera spazio e riprova.`,
        );
      }
      for (const component of FLUX2_RUNTIME_COMPONENTS) {
        if (componentFiles[component.id]) continue;
        setDownload({ componentId: component.id, progress: null });
        await downloadFlux2RuntimeComponent(component.id, (progress) => {
          setDownload({ componentId: component.id, progress });
        });
        const verified = await getVerifiedFlux2RuntimeFiles();
        setComponentFiles(verified);
      }
      setNotice("I tre componenti sono scaricati e verificati. I file restano nella memoria privata dell’app, fuori dall’APK.");
    } catch (downloadError) {
      setError(messageFrom(downloadError));
      const files = await getVerifiedFlux2RuntimeFiles().catch(() => ({}));
      setComponentFiles(files);
    } finally {
      setDownload(null);
      setNativeStatus(await getFlux2NativeStatus());
    }
  };

  const clearPipeline = () => {
    const remove = () => {
      void (async () => {
        try {
          for (const component of FLUX2_RUNTIME_COMPONENTS) {
            await removeFlux2RuntimeComponent(component.id);
          }
          setComponentFiles({});
          setGeneratedImageUri("");
          setNotice("I componenti della pipeline FLUX.2 sono stati rimossi. Il vecchio GGUF Q8_0 non è stato toccato.");
          setError("");
        } catch (removeError) {
          setError(messageFrom(removeError));
        }
      })();
    };
    const text = `Rimuovere i componenti FLUX.2 verificati (circa ${formatBytes(FLUX2_RUNTIME_TOTAL_BYTES)}) dalla memoria privata? Il file Unsloth Q8_0 rimane intatto.`;
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(text)) remove();
      return;
    }
    Alert.alert("Rimuovi componenti FLUX.2", text, [
      { text: "Annulla", style: "cancel" },
      { text: "Rimuovi", style: "destructive", onPress: remove },
    ]);
  };

  const generate = async () => {
    if (!generationEnabled || prompt.trim().length === 0) return;
    const diffusion = componentFiles[DIFFUSION_ID];
    const encoder = componentFiles[ENCODER_ID];
    const vae = componentFiles[VAE_ID];
    if (!diffusion || !encoder || !vae) {
      setError("Manca uno dei tre componenti richiesti dalla pipeline.");
      return;
    }

    setGenerating(true);
    setGenerationProgress(null);
    setGeneratedImageUri("");
    setError("");
    setNotice("");
    const subscription = subscribeToFlux2Progress((progress) => setGenerationProgress(progress));
    let backgroundServiceStarted = false;
    let generationSucceeded = false;
    try {
      if (await loadBackgroundGenerationEnabled()) {
        try {
          await startBackgroundGeneration("image");
          backgroundServiceStarted = true;
        } catch (backgroundError) {
          setNotice(
            `La generazione proseguirà con l’app aperta, ma il servizio Android non è partito: ${messageFrom(backgroundError)}`,
          );
        }
      }
      await initializeFlux2Runtime(diffusion.uri, encoder.uri, vae.uri);
      const outputUri = await generateFlux2Image({
        prompt: prompt.trim(),
        width: 512,
        height: 512,
        steps: 4,
        referenceUri: mode === "image-to-image" ? sourceImage?.uri ?? null : null,
      });
      generationSucceeded = true;
      setGeneratedImageUri(outputUri);
      try {
        await addGeneratedMedia({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          kind: "image",
          uri: outputUri,
          prompt: prompt.trim(),
          createdAt: Date.now(),
        });
        setNotice("Immagine generata e aggiunta alla libreria locale. Nessun dato è stato inviato online.");
      } catch {
        setNotice("Immagine generata nel dispositivo; non sono riuscito ad aggiornare l’indice della libreria locale.");
      }
    } catch (generationError) {
      setError(messageFrom(generationError));
    } finally {
      if (backgroundServiceStarted) {
        await finishBackgroundGeneration("image", generationSucceeded).catch(
          () => undefined,
        );
      }
      subscription?.remove();
      setGenerating(false);
      setGenerationProgress(null);
    }
  };

  const cancelGeneration = () => {
    cancelFlux2Generation();
    setNotice("Richiesta di annullamento inviata al runtime.");
  };

  const currentComponent = download
    ? FLUX2_RUNTIME_COMPONENTS.find((item) => item.id === download.componentId)
    : undefined;
  const downloadPercent = download?.progress
    ? download.progress.percent ?? Math.min(100, (download.progress.bytesWritten / (currentComponent?.bytes ?? 1)) * 100)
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
          <Pressable
            onPress={() => router.push("/generated-media" as Href)}
            style={styles.headerIcon}
            accessibilityRole="button"
            accessibilityLabel="Apri la libreria media"
          >
            <Ionicons name="images-outline" size={20} color="#C3C0FF" />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 28, 34) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <Text style={styles.heroKicker}>FLUX.2 KLEIN 4B · PIPELINE ANDROID</Text>
            <Text style={styles.heroTitle}>Testo o immagine di riferimento</Text>
            <Text style={styles.bodyText}>
              Il runtime nativo è collegato a stable-diffusion.cpp. Diffusion model,
              encoder Qwen3 4B e VAE sono tre download separati: insieme occupano
              circa {formatBytes(FLUX2_RUNTIME_TOTAL_BYTES)} e non sono inseriti nell’APK.
            </Text>
          </View>

          <View style={styles.modeRow} accessibilityRole="tablist">
            <Pressable onPress={() => setMode("text-to-image")} style={[styles.modeButton, mode === "text-to-image" && styles.modeButtonSelected]} accessibilityRole="tab" accessibilityState={{ selected: mode === "text-to-image" }}>
              <Ionicons name="text-outline" size={17} color={mode === "text-to-image" ? "#FFFFFF" : "#AAB2C2"} />
              <Text style={[styles.modeText, mode === "text-to-image" && styles.modeTextSelected]}>Text-to-image</Text>
            </Pressable>
            <Pressable onPress={() => setMode("image-to-image")} style={[styles.modeButton, mode === "image-to-image" && styles.modeButtonSelected]} accessibilityRole="tab" accessibilityState={{ selected: mode === "image-to-image" }}>
              <Ionicons name="image-outline" size={17} color={mode === "image-to-image" ? "#FFFFFF" : "#AAB2C2"} />
              <Text style={[styles.modeText, mode === "image-to-image" && styles.modeTextSelected]}>Image-to-image</Text>
            </Pressable>
          </View>

          {mode === "image-to-image" ? (
            <View style={styles.card}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="image-outline" size={18} color="#A9A5FF" />
                <Text style={styles.sectionTitle}>Immagine di partenza</Text>
              </View>
              {sourceImage ? (
                <View style={styles.selectedImageRow}>
                  <Image source={{ uri: sourceImage.uri }} style={styles.sourcePreview} />
                  <View style={styles.selectedImageCopy}>
                    <Text numberOfLines={2} style={styles.modelTitle}>{sourceImage.name}</Text>
                    <Text style={styles.mutedText}>Immagine elaborata localmente</Text>
                  </View>
                  <Pressable onPress={() => setSourceImage(null)} style={styles.removeImageButton} accessibilityRole="button" accessibilityLabel="Rimuovi immagine selezionata">
                    <Ionicons name="close" size={18} color="#E9EAF2" />
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.bodyText}>Seleziona una foto del telefono e descrivi le modifiche. Il file resta sul dispositivo.</Text>
              )}
              <Pressable onPress={() => void pickSourceImage()} style={styles.secondaryButton} accessibilityRole="button">
                <Ionicons name="folder-open-outline" size={17} color="#DAD7FF" />
                <Text style={styles.secondaryButtonText}>{sourceImage ? "Cambia immagine" : "Scegli dal telefono"}</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="create-outline" size={18} color="#A9A5FF" />
              <Text style={styles.sectionTitle}>{mode === "text-to-image" ? "Descrivi l’immagine" : "Descrivi la modifica"}</Text>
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

          <View style={[styles.runtimeNotice, nativeStatus?.enabled && nativeStatus.validated && styles.runtimeReady]}>
            <Ionicons name={nativeStatus?.enabled && nativeStatus.validated ? "checkmark-circle-outline" : "warning-outline"} size={19} color={nativeStatus?.enabled && nativeStatus.validated ? "#6EE3B7" : "#F2C875"} />
            <View style={styles.runtimeCopy}>
              <Text style={styles.runtimeTitle}>{nativeStatus?.enabled ? nativeStatus.validated ? "Runtime disponibile e validato" : "Runtime abilitato · non validato" : "Runtime integrato · non disponibile"}</Text>
              <Text style={styles.runtimeText}>
                {nativeStatus?.reason || "stable-diffusion.cpp è collegato al C API Android."}
              </Text>
              <Text style={styles.runtimeText}>
                <Text style={styles.runtimeTitle}>Requisiti indicativi: </Text>
                {FLUX2_RUNTIME_HARDWARE_NOTE} I tre modelli occupano circa {formatBytes(FLUX2_RUNTIME_TOTAL_BYTES)} di spazio.
              </Text>
            </View>
          </View>

          {checking ? (
            <View style={styles.statusRow}>
              <ActivityIndicator color="#A6A5F4" />
              <Text style={styles.mutedText}>Verifica SHA-256 dei file locali…</Text>
            </View>
          ) : null}

          <View style={styles.pipelineCard}>
            <View style={styles.pipelineHeading}>
              <View style={styles.pipelineIcon}>
                <Ionicons name="layers-outline" size={20} color="#C3C0FF" />
              </View>
              <View style={styles.pipelineCopy}>
                <Text style={styles.sectionTitle}>Componenti necessari</Text>
                <Text style={styles.mutedText}>Tre file indipendenti · circa {formatBytes(FLUX2_RUNTIME_TOTAL_BYTES)} totali</Text>
              </View>
              <Text style={styles.modelCount}>{FLUX2_RUNTIME_COMPONENTS.filter((item) => componentFiles[item.id]).length}/3</Text>
            </View>

            {FLUX2_RUNTIME_COMPONENTS.map((component) => {
              const installed = Boolean(componentFiles[component.id]);
              const active = download?.componentId === component.id;
              return (
                <View key={component.id} style={styles.componentRow}>
                  <View style={styles.componentStatusIcon}>
                    <Ionicons name={installed ? "checkmark-circle" : active ? "sync-outline" : "ellipse-outline"} size={17} color={installed ? "#55D6AC" : active ? "#C3C0FF" : "#69758A"} />
                  </View>
                  <View style={styles.componentCopy}>
                    <Text style={styles.componentTitle}>{component.title}</Text>
                    <Text style={styles.mutedText}>{component.quantization} · {formatBytes(component.bytes)}</Text>
                    {active ? (
                      <View style={styles.progressBlock}>
                        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${downloadPercent}%` }]} /></View>
                        <Text style={styles.mutedText}>{download.progress ? `${Math.round(downloadPercent)}% · ${formatBytes(download.progress.bytesWritten)}` : "Connessione…"}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Pressable onPress={() => void Linking.openURL(component.filePageUrl).catch(() => undefined)} accessibilityRole="link" accessibilityLabel={`Scheda ${component.title}`}>
                    <Ionicons name="open-outline" size={16} color="#B9B4FF" />
                  </Pressable>
                </View>
              );
            })}

            <Text style={styles.bodyText}>{FLUX2_RUNTIME_DESCRIPTION}</Text>
            {download ? (
              <Pressable onPress={() => cancelFlux2RuntimeComponentDownload(download.componentId)} style={styles.cancelButton} accessibilityRole="button">
                <Ionicons name="close-circle-outline" size={17} color="#FFADB5" />
                <Text style={styles.cancelText}>Annulla download corrente</Text>
              </Pressable>
            ) : missingBytes > 0 ? (
              <Pressable onPress={() => void startDownload()} disabled={Platform.OS === "web" || checking} style={[styles.primaryButton, (Platform.OS === "web" || checking) && styles.disabledButton]} accessibilityRole="button" accessibilityState={{ disabled: Platform.OS === "web" || checking }}>
                <Ionicons name="download-outline" size={17} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Scarica componenti mancanti · {formatBytes(missingBytes)}</Text>
              </Pressable>
            ) : (
              <View style={styles.installedBadge}>
                <Ionicons name="checkmark-circle" size={17} color="#55D6AC" />
                <Text style={styles.installedText}>Pipeline completa · file verificati</Text>
              </View>
            )}
            {assetsReady && !download ? (
              <Pressable onPress={clearPipeline} style={styles.removeButton} accessibilityRole="button">
                <Ionicons name="trash-outline" size={16} color="#A8B1C1" />
                <Text style={styles.removeText}>Rimuovi solo i tre componenti della pipeline</Text>
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => void generate()}
            disabled={!generationEnabled || prompt.trim().length === 0 || (mode === "image-to-image" && !sourceImage)}
            style={[styles.primaryButton, (!generationEnabled || prompt.trim().length === 0 || (mode === "image-to-image" && !sourceImage)) && styles.disabledButton]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !generationEnabled }}
          >
            {generating ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />}
            <Text style={styles.primaryButtonText}>{generating ? "Generazione FLUX.2 in corso…" : mode === "text-to-image" ? "Genera immagine" : "Modifica immagine"}</Text>
          </Pressable>
          {generating ? (
            <View style={styles.generationProgress}>
              <Text style={styles.mutedText}>{generationProgress?.stage ?? "Avvio del runtime e caricamento pesi…"}</Text>
              {generationProgress?.total ? <Text style={styles.mutedText}>{generationProgress.completed}/{generationProgress.total} · {Math.round(generationProgress.percent ?? 0)}%</Text> : null}
              <Pressable onPress={cancelGeneration} style={styles.cancelButton} accessibilityRole="button">
                <Ionicons name="close-circle-outline" size={17} color="#FFADB5" />
                <Text style={styles.cancelText}>Annulla generazione</Text>
              </Pressable>
            </View>
          ) : null}

          {generatedImageUri ? (
            <View style={styles.generatedCard}>
              <Text style={styles.sectionTitle}>Immagine generata · salvata localmente</Text>
              <Image source={{ uri: generatedImageUri }} style={styles.generatedImage} resizeMode="contain" />
              <Text selectable style={styles.mutedText}>{generatedImageUri}</Text>
              <Pressable
                onPress={() => router.push("/generated-media" as Href)}
                style={styles.secondaryButton}
                accessibilityRole="button"
              >
                <Ionicons name="images-outline" size={17} color="#DAD7FF" />
                <Text style={styles.secondaryButtonText}>Apri libreria · esporta o condividi</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.legacyCard}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="archive-outline" size={17} color="#B8B4E8" />
              <Text style={styles.sectionTitle}>File Q8_0 già catalogato</Text>
            </View>
            <Text style={styles.legacyTitle}>{LEGACY_MODEL.title}</Text>
            <Text style={styles.bodyText}>
              {LEGACY_MODEL.bytes.toLocaleString("it-IT")} byte · SHA-256 {LEGACY_MODEL.sha256}. La compatibilità di questo file Unsloth con il loader scelto non è stata verificata. La nuova pipeline usa una distinta variante Q4_0 e non sovrascrive né elimina questo file.
            </Text>
            <Pressable onPress={() => void Linking.openURL(LEGACY_MODEL.filePageUrl).catch(() => undefined)} style={styles.sourceLink} accessibilityRole="link">
              <Text style={styles.sourceLinkText}>Repository Unsloth · file originale</Text>
              <Ionicons name="open-outline" size={15} color="#B9B4FF" />
            </Pressable>
          </View>

          {Platform.OS === "web" ? (
            <View style={styles.platformNotice}>
              <Ionicons name="phone-portrait-outline" size={17} color="#F2C875" />
              <Text style={styles.platformText}>La Preview Web non esegue moduli C++ locali. Download e inferenza richiedono una build Android arm64.</Text>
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
  bodyText: { color: "#A9B1C1", fontSize: 10, lineHeight: 16 },
  modeRow: { flexDirection: "row" as const, gap: 8 },
  modeButton: { flex: 1, minHeight: 46, paddingHorizontal: 8, borderRadius: 13, borderWidth: 1, borderColor: "#343653", backgroundColor: "#121729", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  modeButtonSelected: { borderColor: "#6B63D8", backgroundColor: "#302B63" },
  modeText: { color: "#AAB2C2", fontSize: 10, fontWeight: "700" as const },
  modeTextSelected: { color: "#FFFFFF" },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#30354B", backgroundColor: "#111827", gap: 11 },
  sectionTitleRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  sectionTitle: { color: "#E9EAF2", fontSize: 12, fontWeight: "800" as const },
  selectedImageRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  sourcePreview: { width: 64, height: 64, borderRadius: 12, backgroundColor: "#20283A" },
  selectedImageCopy: { flex: 1, gap: 4 },
  modelTitle: { color: "#E5E7F0", fontSize: 10, fontWeight: "700" as const },
  mutedText: { color: "#929DB0", fontSize: 9, lineHeight: 14 },
  removeImageButton: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#2B3041", alignItems: "center" as const, justifyContent: "center" as const },
  secondaryButton: { minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: "#454267", backgroundColor: "#1D1C35", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  secondaryButtonText: { color: "#DAD7FF", fontSize: 10, fontWeight: "700" as const },
  promptInput: { minHeight: 126, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#0A111F", color: "#F0F1F6", fontSize: 12, lineHeight: 18 },
  counter: { color: "#778398", fontSize: 9, alignSelf: "flex-end" as const },
  runtimeNotice: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, padding: 13, borderRadius: 14, backgroundColor: "#292316", borderWidth: 1, borderColor: "#55462B" },
  runtimeReady: { backgroundColor: "#142E29", borderColor: "#2E6958" },
  runtimeCopy: { flex: 1, gap: 4 },
  runtimeTitle: { color: "#FFE4B0", fontSize: 11, fontWeight: "800" as const },
  runtimeText: { color: "#E1D2AE", fontSize: 10, lineHeight: 15 },
  statusRow: { flexDirection: "row" as const, gap: 8, alignItems: "center" as const, padding: 8 },
  pipelineCard: { padding: 14, borderRadius: 17, borderWidth: 1, borderColor: "#363653", backgroundColor: "#111827", gap: 12 },
  pipelineHeading: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  pipelineIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#242341", alignItems: "center" as const, justifyContent: "center" as const },
  pipelineCopy: { flex: 1, gap: 3 },
  modelCount: { color: "#C3C0FF", fontSize: 12, fontWeight: "800" as const, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: "#252342" },
  componentRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9, minHeight: 48, paddingVertical: 6, borderTopWidth: 1, borderTopColor: "#252C3D" },
  componentStatusIcon: { width: 22, alignItems: "center" as const },
  componentCopy: { flex: 1, gap: 3 },
  componentTitle: { color: "#E9ECF4", fontSize: 10, fontWeight: "800" as const },
  progressBlock: { gap: 4, paddingTop: 4 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: "#293449", overflow: "hidden" as const },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: "#8B83FF" },
  primaryButton: { minHeight: 46, borderRadius: 13, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, backgroundColor: "#6259E8", paddingHorizontal: 10 },
  disabledButton: { opacity: 0.48 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" as const, textAlign: "center" as const },
  installedBadge: { flexDirection: "row" as const, minHeight: 40, borderRadius: 12, backgroundColor: "#142E29", alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  installedText: { color: "#76DDB9", fontSize: 9, fontWeight: "700" as const },
  cancelButton: { minHeight: 41, borderRadius: 12, borderWidth: 1, borderColor: "#58313B", backgroundColor: "#2C1B25", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  cancelText: { color: "#FFADB5", fontSize: 10, fontWeight: "700" as const },
  removeButton: { minHeight: 38, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, borderRadius: 10, borderWidth: 1, borderColor: "#374255", backgroundColor: "#172130" },
  removeText: { color: "#A8B1C1", fontSize: 9, fontWeight: "700" as const },
  generationProgress: { gap: 8, padding: 11, borderRadius: 12, backgroundColor: "#171A2B" },
  generatedCard: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#2E6958", backgroundColor: "#111E1C", gap: 10 },
  generatedImage: { width: "100%" as const, height: 320, borderRadius: 12, backgroundColor: "#080D15" },
  legacyCard: { padding: 13, borderRadius: 15, borderWidth: 1, borderColor: "#343653", backgroundColor: "#101522", gap: 9 },
  legacyTitle: { color: "#E9ECF4", fontSize: 10, fontWeight: "800" as const },
  sourceLink: { minHeight: 38, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 7, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: "#343653", backgroundColor: "#181A2B" },
  sourceLinkText: { flex: 1, color: "#CACAF2", fontSize: 9, lineHeight: 14, fontWeight: "600" as const },
  platformNotice: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#282317" },
  platformText: { flex: 1, color: "#E8D5A2", fontSize: 10, lineHeight: 15 },
  errorBanner: { color: "#FFADB5", fontSize: 11, lineHeight: 16, padding: 11, borderRadius: 12, backgroundColor: "#321A24" },
  successBanner: { color: "#76E1BB", fontSize: 10, lineHeight: 15, padding: 11, borderRadius: 12, backgroundColor: "#142E29" },
  privacyNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7, paddingHorizontal: 2 },
  privacyText: { flex: 1, color: "#7F8BA0", fontSize: 9, lineHeight: 14 },
};
