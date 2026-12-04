import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import { LOCAL_MODELS, type LocalModelId } from "@/lib/model-catalog";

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
  onChangeAppearance: (field: ChatAppearanceField, color: string) => void;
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

export function ChatSettingsModal({
  visible,
  appearance,
  modelId,
  modelLoading,
  onChangeModel,
  onChangeAppearance,
  onClose,
}: ChatSettingsModalProps) {
  const insets = useSafeAreaInsets();
  const [licenseExpanded, setLicenseExpanded] = useState(false);
  const [activeDocument, setActiveDocument] = useState<LegalDocument | null>(
    null,
  );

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
                    return (
                      <Pressable
                        key={model.id}
                        onPress={() => onChangeModel(model.id)}
                        disabled={modelLoading}
                        style={({ pressed }) => [
                          styles.modelChoice,
                          selected && styles.modelChoiceSelected,
                          modelLoading && styles.modelChoiceDisabled,
                          pressed && !modelLoading && styles.pressed,
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{
                          selected,
                          disabled: modelLoading,
                        }}
                      >
                        <View style={styles.modelChoiceCopy}>
                          <Text style={styles.modelChoiceTitle}>
                            {model.label}
                          </Text>
                          <Text style={styles.modelChoiceDetail}>
                            {model.detail}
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
                  Scegli due tonalità scure, salvate solo su questo dispositivo.
                </Text>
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
                    L’app include Llama 3.2 (1B Instruct) di Meta e
                    ORIONORT-lite. La chat utilizza il modello selezionato nelle
                    impostazioni.
                  </Text>
                  <Text style={styles.licenseBuiltWith}>Built with Llama.</Text>
                  <Text style={styles.licenseSubheading}>
                    Attribuzione e Copyright
                  </Text>
                  <Text style={styles.licenseBody}>
                    Llama 3.2 is licensed under the Llama 3.2 Community License,
                    Copyright © Meta Platforms, Inc. All Rights Reserved.
                  </Text>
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
                    l’attribuzione Llama e le copie dei testi di licenza.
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
