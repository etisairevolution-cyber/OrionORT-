import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  APP_BACKGROUND_PRESETS,
  CHAT_BACKGROUND_PRESETS,
  type ChatAppearance,
  type ChatAppearanceField,
  type ChatColorPreset,
} from "@/lib/chat-appearance";
import {
  MAX_CHAT_BACKGROUND_BYTES,
  saveChatBackgroundImage,
} from "@/lib/chat-backgrounds";
import { LOCAL_MODELS, type LocalModelId } from "@/lib/model-catalog";
import { getInstalledLocalModels } from "@/lib/model-download";

interface OpenSourceLicense {
  id: string;
  name: string;
  role: string;
  license: string;
  copyright: string;
  sourceUrl: string;
  text: string;
}

interface LicenseCatalog {
  llamaLicense: {
    title: string;
    releaseDate: string;
    sourceUrl: string;
    repositoryUrl: string;
    text: string;
  };
  acceptableUsePolicyUrl: string;
  qwen3License: {
    title: string;
    sourceUrl: string;
    text: string;
  };
  qwen3ModelNotice: {
    parameters: number;
    bytes: number;
    sha256: string;
    upstreamName: string;
    upstreamLicense: string;
    upstreamLicenseUrl: string;
    modificationNotice: string;
    relationshipNotice: string;
  };
  qwen35License: {
    title: string;
    sourceUrl: string;
    text: string;
  };
  qwen35ModelNotice: {
    parameters: number;
    tensorParameters: number;
    bytes: number;
    sha256: string;
    upstreamName: string;
    upstreamLicense: string;
    upstreamLicenseUrl: string;
    modificationNotice: string;
    relationshipNotice: string;
  };
  openSource: OpenSourceLicense[];
}

interface LegalDocument {
  title: string;
  text: string;
  sourceUrl: string;
}

interface ChatSettingsModalProps {
  visible: boolean;
  appearance: ChatAppearance;
  modelId: LocalModelId;
  modelLoading: boolean;
  onChangeModel: (modelId: LocalModelId) => void;
  onChangeAppearance: (
    field: ChatAppearanceField,
    value: string | null,
  ) => void;
  backgroundGenerationEnabled: boolean;
  onChangeBackgroundGenerationEnabled: (enabled: boolean) => void;
  onClose: () => void;
}

const LICENSE_CATALOG =
  require("../assets/license-catalog.json") as LicenseCatalog;

function openExternalUrl(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

function AppearancePalette({
  label,
  options,
  selectedColor,
  onSelect,
}: {
  label: string;
  options: readonly ChatColorPreset[];
  selectedColor: string;
  onSelect: (color: string) => void;
}) {
  return (
    <View style={styles.paletteGroup}>
      <Text style={styles.paletteLabel}>{label}</Text>
      <View style={styles.swatchList}>
        {options.map((option) => {
          const selected = option.color === selectedColor;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.color)}
              style={({ pressed }) => [
                styles.swatchChoice,
                pressed && styles.pressed,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label}: ${option.label}`}
            >
              <View
                style={[
                  styles.colorSwatch,
                  { backgroundColor: option.color },
                  selected && styles.colorSwatchSelected,
                ]}
              >
                {selected && (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                )}
              </View>
              <Text style={styles.swatchName}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function BackgroundImageControl({
  label,
  uri,
  busy,
  onPick,
  onClear,
}: {
  label: string;
  uri: string | null;
  busy: boolean;
  onPick: () => void;
  onClear: () => void;
}) {
  return (
    <View style={styles.backgroundControl}>
      {uri ? (
        <Image source={{ uri }} style={styles.backgroundThumbnail} />
      ) : (
        <View style={styles.backgroundThumbnailEmpty}>
          <Ionicons name="image-outline" size={18} color="#8994A8" />
        </View>
      )}
      <View style={styles.backgroundCopy}>
        <Text style={styles.backgroundTitle}>{label}</Text>
        <Text style={styles.backgroundSubtitle}>
          {uri ? "Salvata solo sul dispositivo" : "Nessuna foto selezionata"}
        </Text>
      </View>
      {uri && (
        <Pressable
          onPress={onClear}
          disabled={busy}
          style={styles.backgroundIconButton}
          accessibilityRole="button"
          accessibilityLabel={`Rimuovi ${label.toLowerCase()}`}
        >
          <Ionicons name="trash-outline" size={16} color="#E9A1A9" />
        </Pressable>
      )}
      <Pressable
        onPress={onPick}
        disabled={busy}
        style={({ pressed }) => [
          styles.backgroundPickButton,
          busy && styles.modelChoiceDisabled,
          pressed && !busy && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Scegli foto per ${label.toLowerCase()}`}
      >
        {busy ? (
          <ActivityIndicator size="small" color="#C3C0FF" />
        ) : (
          <Ionicons name="images-outline" size={15} color="#C3C0FF" />
        )}
      </Pressable>
    </View>
  );
}

export function ChatSettingsModal({
  visible,
  appearance,
  modelId,
  modelLoading,
  onChangeModel,
  onChangeAppearance,
  backgroundGenerationEnabled,
  onChangeBackgroundGenerationEnabled,
  onClose,
}: ChatSettingsModalProps) {
  const insets = useSafeAreaInsets();
  const [licenseExpanded, setLicenseExpanded] = useState(false);
  const [activeDocument, setActiveDocument] = useState<LegalDocument | null>(
    null,
  );
  const [backgroundError, setBackgroundError] = useState("");
  const [backgroundBusy, setBackgroundBusy] = useState<ChatAppearanceField | null>(
    null,
  );
  const [installedModels, setInstalledModels] = useState<
    Record<LocalModelId, boolean>
  >({
    llama: false,
    "orionort-lite": false,
    "orionort-lite-v2": false,
    "orionort-lite-v2-sft-updated": false,
    "orionort-nova": false,
    "qwen35-9b": false,
    "eurollm-9b": false,
  });

  useEffect(() => {
    if (!visible || Platform.OS === "web") return;
    let active = true;
    void getInstalledLocalModels()
      .then((installed) => {
        if (active) setInstalledModels(installed);
      })
      .catch(() => {
        if (active) {
          setInstalledModels({
            llama: false,
            "orionort-lite": false,
            "orionort-lite-v2": false,
            "orionort-lite-v2-sft-updated": false,
            "orionort-nova": false,
            "qwen35-9b": false,
            "eurollm-9b": false,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [visible]);

  const pickBackground = async (field: ChatAppearanceField) => {
    if (backgroundBusy) return;
    setBackgroundError("");
    setBackgroundBusy(field);
    try {
      if (Platform.OS === "web") {
        throw new Error("La scelta delle foto è disponibile nell’app installata sul telefono.");
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        quality: 1,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (
        typeof asset.fileSize === "number" &&
        asset.fileSize > MAX_CHAT_BACKGROUND_BYTES
      ) {
        throw new Error("L’immagine supera il limite massimo di 10 MB.");
      }
      const saved = await saveChatBackgroundImage(
        asset.uri,
        asset.fileSize,
        asset.mimeType,
      );
      onChangeAppearance(field, saved.uri);
    } catch (error) {
      setBackgroundError(
        error instanceof Error
          ? error.message
          : "Non riesco a salvare l’immagine selezionata.",
      );
    } finally {
      setBackgroundBusy(null);
    }
  };

  const handleRequestClose = () => {
    if (activeDocument) {
      setActiveDocument(null);
      return;
    }
    onClose();
  };

  const openLlamaLicense = () => {
    setActiveDocument({
      title: "Llama 3.2 Community License",
      text: LICENSE_CATALOG.llamaLicense.text,
      sourceUrl: LICENSE_CATALOG.llamaLicense.sourceUrl,
    });
  };

  const openQwen3License = () => {
    setActiveDocument({
      title: `${LICENSE_CATALOG.qwen3ModelNotice.upstreamName} — ${LICENSE_CATALOG.qwen3License.title}`,
      text: LICENSE_CATALOG.qwen3License.text,
      sourceUrl: LICENSE_CATALOG.qwen3License.sourceUrl,
    });
  };

  const openQwen35License = () => {
    setActiveDocument({
      title: `${LICENSE_CATALOG.qwen35ModelNotice.upstreamName} — ${LICENSE_CATALOG.qwen35License.title}`,
      text: LICENSE_CATALOG.qwen35License.text,
      sourceUrl: LICENSE_CATALOG.qwen35License.sourceUrl,
    });
  };

  const openOpenSourceLicense = (entry: OpenSourceLicense) => {
    setActiveDocument({
      title: `${entry.name} — ${entry.license}`,
      text: entry.text,
      sourceUrl: entry.sourceUrl,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={handleRequestClose}
          accessibilityLabel={
            activeDocument
              ? "Torna alle informazioni sul modello"
              : "Chiudi impostazioni"
          }
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={[
            styles.sheet,
            activeDocument ? styles.documentSheet : undefined,
            {
              paddingTop: activeDocument ? insets.top + 12 : 10,
              paddingBottom: activeDocument
                ? Math.max(insets.bottom + 14, 24)
                : Math.max(insets.bottom + 18, 24),
            },
          ]}
        >
          {!activeDocument && <View style={styles.sheetHandle} />}
          <View style={styles.header}>
            {activeDocument && (
              <Pressable
                onPress={() => setActiveDocument(null)}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Torna alle informazioni sul modello"
              >
                <Ionicons name="arrow-back" size={19} color="#D6DCEE" />
              </Pressable>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {activeDocument ? "DOCUMENTO LEGALE" : "OrionORT"}
              </Text>
              <Text style={styles.title}>
                {activeDocument?.title ?? "Impostazioni"}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Chiudi"
            >
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          {activeDocument ? (
            <>
              <View style={styles.documentSourceBar}>
                <Text style={styles.documentSourceHint}>
                  Testo integrale in inglese. Tieni premuto per selezionare e
                  copiare.
                </Text>
                <Pressable
                  onPress={() => openExternalUrl(activeDocument.sourceUrl)}
                  accessibilityRole="link"
                  accessibilityLabel="Apri la fonte ufficiale della licenza"
                >
                  <Text style={styles.sourceLink}>Fonte ufficiale</Text>
                </Pressable>
              </View>
              <ScrollView
                style={styles.documentScroll}
                contentContainerStyle={styles.documentContent}
                keyboardShouldPersistTaps="handled"
              >
                <Text selectable style={styles.documentText}>
                  {activeDocument.text}
                </Text>
              </ScrollView>
            </>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.managedCard}>
                <Ionicons name="sparkles-outline" size={19} color="#A6A5F4" />
                <View style={styles.managedCopy}>
                  <Text style={styles.sectionTitle}>
                    Configurazione automatica
                  </Text>
                  <Text style={styles.helper}>
                    La chat adatta il contesto e la lunghezza delle risposte
                    alla conversazione. Le impostazioni sono gestite dall’app e
                    non sono modificabili; il prompt di sistema resta interno.
                  </Text>
                </View>
              </View>
              <Text style={styles.privacyNote}>
                Chat e sintesi di memoria restano salvate solo su questo
                dispositivo.
              </Text>

              <View style={styles.backgroundGenerationCard}>
                <View style={styles.backgroundGenerationRow}>
                  <Ionicons name="time-outline" size={19} color="#A6A5F4" />
                  <View style={styles.backgroundGenerationCopy}>
                    <Text style={styles.appearanceTitle}>
                      Generazioni in background
                    </Text>
                    <Text style={styles.appearanceDescription}>
                      Mantieni attive chat e immagini dopo aver lasciato la schermata.
                    </Text>
                  </View>
                  <Switch
                    value={backgroundGenerationEnabled}
                    disabled={Platform.OS !== "android"}
                    onValueChange={onChangeBackgroundGenerationEnabled}
                    trackColor={{ false: "#344054", true: "#655EEA" }}
                    thumbColor={backgroundGenerationEnabled ? "#FFFFFF" : "#BBC3D0"}
                    accessibilityLabel="Generazioni locali in background"
                  />
                </View>
                <Text style={styles.backgroundGenerationNote}>
                  {Platform.OS === "android"
                    ? "Android mostra una notifica persistente e può consumare più batteria. Disattivare vale per le nuove richieste; quelle già avviate proseguono. Il sistema o il produttore possono comunque interrompere il lavoro: force-stop, arresto del processo o riavvio non vengono ripresi. Solo Android nativo; la Preview Web si ferma quando chiudi la scheda."
                    : "Disponibile solo nell’app Android installata. La Preview Web non può continuare dopo la chiusura della scheda."}
                </Text>
              </View>

              <View style={styles.modelCard}>
                <View style={styles.appearanceHeading}>
                  <Ionicons
                    name="hardware-chip-outline"
                    size={19}
                    color="#A6A5F4"
                  />
                  <Text style={styles.appearanceTitle}>
                    Modello per la chat
                  </Text>
                </View>
                <Text style={styles.appearanceDescription}>
                  Scegli quale modello locale usare. La selezione viene
                  ricordata su questo dispositivo.
                </Text>
                <View style={styles.modelChoices}>
                  {LOCAL_MODELS.map((model) => {
                    const selected = model.id === modelId;
                    const installed = installedModels[model.id];
                    const disabled = modelLoading || !installed;
                    return (
                      <Pressable
                        key={model.id}
                        onPress={() => {
                          if (installed) onChangeModel(model.id);
                        }}
                        disabled={disabled}
                        style={({ pressed }) => [
                          styles.modelChoice,
                          selected && styles.modelChoiceSelected,
                          disabled && styles.modelChoiceDisabled,
                          pressed && !disabled && styles.pressed,
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{
                          selected,
                          disabled,
                        }}
                      >
                        <View style={styles.modelChoiceCopy}>
                          <Text style={styles.modelChoiceTitle}>
                            {model.label}
                          </Text>
                          <Text style={styles.modelChoiceDetail}>
                            {installed
                              ? model.detail
                              : `${model.detail} · Scarica in Aggiuntive`}
                          </Text>
                        </View>
                        <Ionicons
                          name={
                            selected ? "radio-button-on" : "radio-button-off"
                          }
                          size={20}
                          color={selected ? "#A6A5F4" : "#68758A"}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                {modelLoading && (
                  <Text style={styles.modelLoading}>
                    Caricamento del modello selezionato…
                  </Text>
                )}
              </View>

              <View style={styles.appearanceCard}>
                <View style={styles.appearanceHeading}>
                  <Ionicons
                    name="color-palette-outline"
                    size={19}
                    color="#A6A5F4"
                  />
                  <Text style={styles.appearanceTitle}>
                    Personalizza sfondi
                  </Text>
                </View>
                <Text style={styles.appearanceDescription}>
                  Scegli colori o foto dalla libreria. Ogni immagine viene
                  copiata nello spazio privato del telefono e deve pesare al
                  massimo 10 MB.
                </Text>
                <BackgroundImageControl
                  label="Foto per lo sfondo app"
                  uri={appearance.appBackgroundImageUri}
                  busy={backgroundBusy === "appBackgroundImageUri"}
                  onPick={() => void pickBackground("appBackgroundImageUri")}
                  onClear={() => {
                    setBackgroundError("");
                    onChangeAppearance("appBackgroundImageUri", null);
                  }}
                />
                <BackgroundImageControl
                  label="Foto per l’area chat"
                  uri={appearance.chatBackgroundImageUri}
                  busy={backgroundBusy === "chatBackgroundImageUri"}
                  onPick={() => void pickBackground("chatBackgroundImageUri")}
                  onClear={() => {
                    setBackgroundError("");
                    onChangeAppearance("chatBackgroundImageUri", null);
                  }}
                />
                {!!backgroundError && (
                  <Text style={styles.backgroundError} accessibilityRole="alert">
                    {backgroundError}
                  </Text>
                )}
                <AppearancePalette
                  label="Sfondo app"
                  options={APP_BACKGROUND_PRESETS}
                  selectedColor={appearance.appBackground}
                  onSelect={(color) =>
                    onChangeAppearance("appBackground", color)
                  }
                />
                <AppearancePalette
                  label="Sfondo area chat"
                  options={CHAT_BACKGROUND_PRESETS}
                  selectedColor={appearance.chatBackground}
                  onSelect={(color) =>
                    onChangeAppearance("chatBackground", color)
                  }
                />
              </View>

              <Pressable
                onPress={() => {
                  onClose();
                  router.push("/additional");
                }}
                style={styles.shortcutCard}
                accessibilityRole="link"
              >
                <Ionicons name="download-outline" size={18} color="#55D6AC" />
                <View style={styles.legalLinkCopy}>
                  <Text style={styles.legalLinkTitle}>Aggiuntive</Text>
                  <Text style={styles.legalLinkUrl}>Scarica e gestisci i modelli locali</Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
              </Pressable>
              <Pressable
                onPress={() => {
                  onClose();
                  router.push("/online");
                }}
                style={styles.shortcutCard}
                accessibilityRole="link"
              >
                <Ionicons name="cloud-outline" size={18} color="#C3C0FF" />
                <View style={styles.legalLinkCopy}>
                  <Text style={styles.legalLinkTitle}>Modalità online</Text>
                  <Text style={styles.legalLinkUrl}>Annullata per ora · decisione a febbraio</Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
              </Pressable>

              <Pressable
                onPress={() => setLicenseExpanded((expanded) => !expanded)}
                style={styles.licenseToggle}
                accessibilityRole="button"
                accessibilityState={{ expanded: licenseExpanded }}
              >
                <View style={styles.licenseHeading}>
                  <Ionicons
                    name="information-circle-outline"
                    size={19}
                    color="#A6A5F4"
                  />
                  <Text style={styles.licenseTitle}>
                    Informazioni sul modello AI
                  </Text>
                </View>
                <Ionicons
                  name={licenseExpanded ? "chevron-up" : "chevron-down"}
                  size={17}
                  color="#AEB6C7"
                />
              </Pressable>
              {licenseExpanded && (
                <View style={styles.licenseCard}>
                  <Text style={styles.licenseBody}>
                    L’app permette di scaricare separatamente Llama 3.2 (1B
                    Instruct) di Meta, ORIONORT-lite 30M, ORIONORT-lite v2 e il
                    checkpoint SFT aggiornato, Qwen3-4B-Instruct-2507,
                    Qwen3.5-9B ed EuroLLM-9B-Instruct dalla sezione Aggiuntive. I file GGUF non sono
                    inclusi nell’APK. La chat utilizza il modello selezionato.
                  </Text>
                  <Text style={styles.licenseBuiltWith}>Built with Llama.</Text>
                  <Text style={styles.licenseSubheading}>
                    Attribuzione e Copyright
                  </Text>
                  <Text style={styles.licenseBody}>
                    Llama 3.2 is licensed under the Llama 3.2 Community License,
                    Copyright © Meta Platforms, Inc. All Rights Reserved.
                  </Text>
                  <Text style={styles.licenseSubheading}>Qwen3-4B-Instruct-2507</Text>
                  <Text style={styles.licenseBody}>
                    {LICENSE_CATALOG.qwen3ModelNotice.parameters.toLocaleString("it-IT")} parametri · {LICENSE_CATALOG.qwen3ModelNotice.bytes.toLocaleString("it-IT")} byte · SHA-256 {LICENSE_CATALOG.qwen3ModelNotice.sha256}. Provenienza tecnica e licenza: {LICENSE_CATALOG.qwen3ModelNotice.upstreamName}. {LICENSE_CATALOG.qwen3ModelNotice.modificationNotice} {LICENSE_CATALOG.qwen3ModelNotice.relationshipNotice} La riga Copyright Alibaba Cloud nell’appendice della licenza è conservata nel testo integrale, ma non viene dichiarata come attribuzione di copyright verificata del singolo GGUF.
                  </Text>
                  <Pressable
                    onPress={openQwen3License}
                    style={styles.legalLinkButton}
                    accessibilityRole="button"
                    accessibilityLabel="Leggi la licenza Apache 2.0 completa per Qwen3-4B-Instruct-2507"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Leggi la licenza Apache 2.0 completa
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        {LICENSE_CATALOG.qwen3License.sourceUrl}
                      </Text>
                    </View>
                    <Ionicons name="document-text-outline" size={18} color="#A6A5F4" />
                  </Pressable>
                  <Text style={styles.licenseSubheading}>Qwen3.5-9B</Text>
                  <Text style={styles.licenseBody}>
                    {LICENSE_CATALOG.qwen35ModelNotice.parameters.toLocaleString("it-IT")} parametri linguistici upstream; le forme dei tensori nel GGUF fornito sommano {LICENSE_CATALOG.qwen35ModelNotice.tensorParameters.toLocaleString("it-IT")} parametri · {LICENSE_CATALOG.qwen35ModelNotice.bytes.toLocaleString("it-IT")} byte · SHA-256 {LICENSE_CATALOG.qwen35ModelNotice.sha256}. {LICENSE_CATALOG.qwen35ModelNotice.modificationNotice} {LICENSE_CATALOG.qwen35ModelNotice.relationshipNotice} Il GGUF fornito non contiene tensori vision; nell’app è supportata solo la chat testuale, non input immagine/video o tool calling. La riga Copyright Alibaba Cloud nell’appendice è mantenuta nella copia integrale, non come attribuzione verificata del singolo GGUF.
                  </Text>
                  <Pressable
                    onPress={openQwen35License}
                    style={styles.legalLinkButton}
                    accessibilityRole="button"
                    accessibilityLabel="Leggi la licenza Apache 2.0 completa per Qwen3.5-9B"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Leggi la licenza Apache 2.0 completa
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        {LICENSE_CATALOG.qwen35License.sourceUrl}
                      </Text>
                    </View>
                    <Ionicons name="document-text-outline" size={18} color="#A6A5F4" />
                  </Pressable>
                  <Text style={styles.licenseSubheading}>Condizioni d’uso</Text>
                  <Text style={styles.licenseBody}>
                    L’utilizzo del modello è soggetto ai termini della Llama 3.2
                    Community License Agreement e alla Acceptable Use Policy di
                    Meta. Qui puoi consultare direttamente la policy ufficiale e
                    il testo integrale dell’accordo incluso con l’app.
                  </Text>

                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push("/references");
                    }}
                    style={styles.legalLinkButton}
                    accessibilityRole="link"
                    accessibilityLabel="Apri Riferimenti e modelli"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Riferimenti & modelli
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        OrionORT · ORIONORT-lite 30M · contatti
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={17} color="#A6A5F4" />
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push("/legal");
                    }}
                    style={styles.legalLinkButton}
                    accessibilityRole="link"
                    accessibilityLabel="Apri il portale legale OrionORT"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Portale legale OrionORT
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        AUP · licenza OrionORT · licenze di terze parti
                      </Text>
                    </View>
                    <Ionicons name="open-outline" size={17} color="#A6A5F4" />
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      openExternalUrl(LICENSE_CATALOG.acceptableUsePolicyUrl)
                    }
                    style={styles.legalLinkButton}
                    accessibilityRole="link"
                    accessibilityLabel="Apri la Acceptable Use Policy ufficiale di Meta"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Acceptable Use Policy — Meta
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        {LICENSE_CATALOG.acceptableUsePolicyUrl}
                      </Text>
                    </View>
                    <Ionicons name="open-outline" size={17} color="#A6A5F4" />
                  </Pressable>

                  <Pressable
                    onPress={openLlamaLicense}
                    style={styles.legalLinkButton}
                    accessibilityRole="button"
                    accessibilityLabel="Leggi il testo integrale della licenza Llama 3.2"
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        Leggi il testo completo della licenza
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        Llama 3.2 Community License · English
                      </Text>
                    </View>
                    <Ionicons
                      name="document-text-outline"
                      size={18}
                      color="#A6A5F4"
                    />
                  </Pressable>

                  <Text
                    style={[styles.licenseSubheading, styles.openSourceHeading]}
                  >
                    Librerie Open Source
                  </Text>
                  <Text style={styles.licenseBody}>
                    Motori e binding nativi inclusi nell’app. Tocca una voce per
                    leggere il testo completo della relativa licenza.
                  </Text>
                  <View style={styles.libraryList}>
                    {LICENSE_CATALOG.openSource.map((entry) => (
                      <Pressable
                        key={entry.id}
                        onPress={() => openOpenSourceLicense(entry)}
                        style={styles.libraryRow}
                        accessibilityRole="button"
                        accessibilityLabel={`${entry.name}, ${entry.license}. Apri il testo della licenza`}
                      >
                        <View style={styles.legalLinkCopy}>
                          <Text style={styles.legalLinkTitle}>
                            {entry.name} · {entry.license}
                          </Text>
                          <Text style={styles.legalLinkUrl}>{entry.role}</Text>
                          <Text style={styles.copyrightLine}>
                            {entry.copyright}
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color="#A6A5F4"
                        />
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.noticeHint}>
                    Nel pacchetto Android è incluso anche un file NOTICE con
                    l’attribuzione Llama e i testi completi Apache 2.0 e MIT.
                  </Text>
                  <Text
                    style={[styles.licenseSubheading, styles.openSourceHeading]}
                  >
                    ORIONORT-lite
                  </Text>
                  <Text style={styles.licenseBody}>
                    Il file GGUF fornito per questa app non dichiara una licenza
                    nei propri metadati. Verifica la licenza del titolare del
                    modello prima di redistribuire l’app.
                  </Text>
                </View>
              )}
            </ScrollView>
          )}

          <Pressable
            onPress={activeDocument ? () => setActiveDocument(null) : onClose}
            style={({ pressed }) => [
              styles.closeAction,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.closeActionText}>
              {activeDocument ? "Torna alle informazioni" : "Chiudi"}
            </Text>
          </Pressable>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = {
  modalRoot: { flex: 1 as const, justifyContent: "flex-end" as const },
  backdrop: {
    ...({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    } as const),
    backgroundColor: "rgba(1, 5, 13, 0.68)",
  },
  sheet: {
    maxHeight: "91%" as const,
    backgroundColor: "#101827",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderColor: "#2A3446",
    borderWidth: 1,
    paddingHorizontal: 22,
  },
  documentSheet: {
    flex: 1 as const,
    maxHeight: "100%" as const,
    borderRadius: 0,
    paddingHorizontal: 18,
  },
  sheetHandle: {
    alignSelf: "center" as const,
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3B4659",
    marginBottom: 17,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginBottom: 14,
    gap: 10,
  },
  eyebrow: {
    color: "#8F95AC",
    fontSize: 10,
    fontWeight: "700" as const,
    letterSpacing: 1.6,
  },
  title: {
    color: "#F0F3FA",
    fontSize: 21,
    fontWeight: "700" as const,
    marginTop: 3,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: { paddingBottom: 14 },
  managedCard: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 11,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
    marginTop: 8,
  },
  managedCopy: { flex: 1 },
  sectionTitle: { color: "#E8ECF5", fontSize: 14, fontWeight: "700" as const },
  helper: { color: "#8E98AB", fontSize: 12, lineHeight: 18, marginTop: 6 },
  privacyNote: {
    color: "#737E93",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 12,
  },
  backgroundGenerationCard: {
    marginTop: 14,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
  },
  backgroundGenerationRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
  },
  backgroundGenerationCopy: { flex: 1, gap: 4 },
  backgroundGenerationNote: {
    color: "#9AA4B6",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 10,
  },
  modelCard: {
    marginTop: 14,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
  },
  modelChoices: { gap: 8, marginTop: 12 },
  modelChoice: {
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#141E2D",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 10,
  },
  modelChoiceSelected: { borderColor: "#6C64B4", backgroundColor: "#1B1B33" },
  modelChoiceDisabled: { opacity: 0.65 },
  modelChoiceCopy: { flex: 1 },
  modelChoiceTitle: {
    color: "#E7EAF4",
    fontSize: 12,
    fontWeight: "700" as const,
  },
  modelChoiceDetail: {
    color: "#8E98AB",
    fontSize: 10,
    lineHeight: 14,
    marginTop: 3,
  },
  modelLoading: { color: "#A6A5F4", fontSize: 10, marginTop: 9 },
  appearanceCard: {
    marginTop: 14,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
  },
  appearanceHeading: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
  },
  appearanceTitle: {
    color: "#E8ECF5",
    fontSize: 13,
    fontWeight: "700" as const,
  },
  appearanceDescription: {
    color: "#8E98AB",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  backgroundControl: {
    minHeight: 56,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
    marginTop: 11,
    padding: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#141E2D",
  },
  backgroundThumbnail: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#0B1220",
  },
  backgroundThumbnailEmpty: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#0B1220",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  backgroundCopy: { flex: 1 },
  backgroundTitle: { color: "#D9DEEA", fontSize: 10, fontWeight: "700" as const },
  backgroundSubtitle: { color: "#8792A7", fontSize: 9, lineHeight: 13, marginTop: 3 },
  backgroundIconButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#2A1D27",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  backgroundPickButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#272543",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  backgroundError: { color: "#FF9EA9", fontSize: 10, lineHeight: 15, marginTop: 8 },
  paletteGroup: { marginTop: 14 },
  paletteLabel: {
    color: "#D9DEEA",
    fontSize: 11,
    fontWeight: "600" as const,
    marginBottom: 8,
  },
  swatchList: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    columnGap: 12,
    rowGap: 10,
  },
  swatchChoice: { minWidth: 50, alignItems: "center" as const, gap: 5 },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#596173",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  colorSwatchSelected: { borderWidth: 2, borderColor: "#F1F0FF" },
  swatchName: { color: "#8E98AB", fontSize: 9, textAlign: "center" as const },
  licenseToggle: {
    minHeight: 48,
    marginTop: 18,
    paddingHorizontal: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#151F2E",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
  },
  licenseHeading: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
  },
  licenseTitle: { color: "#E8ECF5", fontSize: 12, fontWeight: "600" as const },
  licenseCard: {
    marginTop: 8,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
  },
  licenseBody: { color: "#ADB4C8", fontSize: 11, lineHeight: 17 },
  licenseBuiltWith: {
    color: "#E8ECF5",
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  licenseSubheading: {
    color: "#E8ECF5",
    fontSize: 12,
    fontWeight: "700" as const,
    marginTop: 14,
    marginBottom: 6,
  },
  openSourceHeading: { marginTop: 20 },
  legalLinkButton: {
    minHeight: 54,
    marginTop: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#141E2D",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 10,
  },
  legalLinkCopy: { flex: 1 },
  shortcutCard: {
    minHeight: 52,
    marginTop: 9,
    paddingHorizontal: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#141E2D",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  legalLinkTitle: {
    color: "#E7EAF4",
    fontSize: 12,
    fontWeight: "700" as const,
  },
  legalLinkUrl: {
    color: "#A6AFC1",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  libraryList: { gap: 8, marginTop: 8 },
  libraryRow: {
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#141E2D",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  copyrightLine: { color: "#768198", fontSize: 9, marginTop: 3 },
  noticeHint: {
    color: "#737E93",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 13,
  },
  documentSourceBar: {
    paddingHorizontal: 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#283449",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 10,
  },
  documentSourceHint: {
    flex: 1,
    color: "#8F9AAF",
    fontSize: 10,
    lineHeight: 15,
  },
  sourceLink: { color: "#A6A5F4", fontSize: 11, fontWeight: "700" as const },
  documentScroll: { flex: 1 },
  documentContent: { paddingTop: 16, paddingBottom: 22 },
  documentText: {
    color: "#CBD2E0",
    fontSize: 11,
    lineHeight: 18,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  closeAction: {
    minHeight: 50,
    borderRadius: 17,
    backgroundColor: "#6259E8",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 8,
  },
  closeActionText: {
    color: "#FFFFFF",
    fontWeight: "700" as const,
    fontSize: 14,
  },
  pressed: { opacity: 0.76 },
};
