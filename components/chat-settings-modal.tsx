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
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BACKGROUND_PRESETS,
  type ChatAppearance,
  type ChatAppearanceField,
  type ChatColorPreset,
} from "@/lib/chat-appearance";
import {
  MAX_CHAT_BACKGROUND_BYTES,
  saveChatBackgroundImage,
} from "@/lib/chat-backgrounds";
import {
  getLocalModelOption,
  LOCAL_MODELS,
  type LocalModelId,
} from "@/lib/model-catalog";
import { getInstalledLocalModels } from "@/lib/model-download";
import { useLanguage } from "@/lib/i18n";
import { localizeErrorMessage } from "@/lib/localized-errors";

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
  const { t } = useLanguage();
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
          {uri ? t("settings.photoSaved") : t("settings.noPhoto")}
        </Text>
      </View>
      {uri && (
        <Pressable
          onPress={onClear}
          disabled={busy}
          style={styles.backgroundIconButton}
          accessibilityRole="button"
          accessibilityLabel={t("settings.removePhoto", { label })}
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
        accessibilityLabel={t("settings.pickPhoto", { label })}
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
  onClose,
}: ChatSettingsModalProps) {
  const { t, locale } = useLanguage();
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
    personal: false,
    "orionort-lite": false,
    "orionort-lite-v2": false,
    "orionort-nova": false,
    "qwen35-9b": false,
    "eurollm-9b": false,
    "orionort-apex": false,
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
            personal: false,
            "orionort-lite": false,
            "orionort-lite-v2": false,
            "orionort-nova": false,
            "qwen35-9b": false,
            "eurollm-9b": false,
            "orionort-apex": false,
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
        throw new Error(t("settings.photoWebOnly"));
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
        throw new Error(t("settings.photoTooBig"));
      }
      const saved = await saveChatBackgroundImage(
        asset.uri,
        asset.fileSize,
        asset.mimeType,
      );
      onChangeAppearance(field, saved.uri);
    } catch (error) {
      setBackgroundError(
        localizeErrorMessage(error, locale, t, "settings.photoSaveError"),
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
              ? t("settings.backToModel")
              : t("settings.closeLabel")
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
                accessibilityLabel={t("settings.backToModel")}
              >
                <Ionicons name="arrow-back" size={19} color="#D6DCEE" />
              </Pressable>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {activeDocument ? t("settings.legalDocument") : "OrionORT"}
              </Text>
              <Text style={styles.title}>
                {activeDocument?.title ?? t("settings.title")}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel={t("settings.close")}
            >
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          {activeDocument ? (
            <>
              <View style={styles.documentSourceBar}>
<Text style={styles.documentSourceHint}>{t("settings.docFullEnglish")}</Text>
                <Pressable
                  onPress={() => openExternalUrl(activeDocument.sourceUrl)}
                  accessibilityRole="link"
                  accessibilityLabel={t("settings.officialSourceLabel")}
                >
                  <Text style={styles.sourceLink}>{t("settings.officialSource")}</Text>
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
<Text style={styles.sectionTitle}>{t("settings.autoConfig")}</Text>
<Text style={styles.helper}>{t("settings.autoConfigBody")}</Text>
                </View>
              </View>
<Text style={styles.privacyNote}>{t("settings.privacyNote")}</Text>

              <View style={styles.modelCard}>
                <View style={styles.appearanceHeading}>
                  <Ionicons
                    name="hardware-chip-outline"
                    size={19}
                    color="#A6A5F4"
                  />
<Text style={styles.appearanceTitle}>{t("settings.modelForChat")}</Text>
                </View>
<Text style={styles.appearanceDescription}>{t("settings.backgroundDesc")}</Text>
                <BackgroundImageControl
                  label={t("settings.backgroundPhoto")}
                  uri={appearance.backgroundImageUri}
                  busy={backgroundBusy === "backgroundImageUri"}
                  onPick={() => void pickBackground("backgroundImageUri")}
                  onClear={() => {
                    setBackgroundError("");
                    onChangeAppearance("backgroundImageUri", null);
                  }}
                />
                {!!backgroundError && (
                  <Text style={styles.backgroundError} accessibilityRole="alert">
                    {backgroundError}
                  </Text>
                )}
                <AppearancePalette
                  label={t("settings.background")}
                  options={BACKGROUND_PRESETS}
                  selectedColor={appearance.background}
                  onSelect={(color) =>
                    onChangeAppearance("background", color)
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
                  <Text style={styles.legalLinkTitle}>{t("profile.additional")}</Text>
                  <Text style={styles.legalLinkUrl}>{t("settings.additionalSub")}</Text>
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
                  <Text style={styles.legalLinkTitle}>{t("profile.online")}</Text>
                  <Text style={styles.legalLinkUrl}>{t("settings.onlineSub")}</Text>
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
<Text style={styles.licenseTitle}>{t("settings.modelInfo")}</Text>
                </View>
                <Ionicons
                  name={licenseExpanded ? "chevron-up" : "chevron-down"}
                  size={17}
                  color="#AEB6C7"
                />
              </Pressable>
              {licenseExpanded && (
                <View style={styles.licenseCard}>
                  <Text style={styles.licenseBody}>{t("settings.modelInfoBody")}</Text>
                  <Text style={styles.licenseBuiltWith}>Built with Llama.</Text>
                  <Text style={styles.licenseSubheading}>{t("settings.attribution")}</Text>
                  <Text style={styles.licenseBody}>
                    Llama 3.2 is licensed under the Llama 3.2 Community License,
                    Copyright © Meta Platforms, Inc. All Rights Reserved.
                  </Text>
                  <Text style={styles.licenseSubheading}>Qwen3-4B-Instruct-2507</Text>
                  <Text style={styles.licenseBody}>
                    {LICENSE_CATALOG.qwen3ModelNotice.parameters.toLocaleString("it-IT")} {t("settings.parametersWord")} · {LICENSE_CATALOG.qwen3ModelNotice.bytes.toLocaleString("it-IT")} {t("settings.bytesWord")} · SHA-256 {LICENSE_CATALOG.qwen3ModelNotice.sha256}. {t("settings.provenanceLicense")} {LICENSE_CATALOG.qwen3ModelNotice.upstreamName}. {LICENSE_CATALOG.qwen3ModelNotice.modificationNotice} {LICENSE_CATALOG.qwen3ModelNotice.relationshipNotice} {t("settings.qwen3CopyrightNotice")}
                  </Text>
                  <Pressable
                    onPress={openQwen3License}
                    style={styles.legalLinkButton}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.readApacheLabel", { model: "Qwen3-4B-Instruct-2507" })}
                  >
                    <View style={styles.legalLinkCopy}>
<Text style={styles.legalLinkTitle}>{t("settings.readApache")}</Text>
                      <Text style={styles.legalLinkUrl}>
                        {LICENSE_CATALOG.qwen3License.sourceUrl}
                      </Text>
                    </View>
                    <Ionicons name="document-text-outline" size={18} color="#A6A5F4" />
                  </Pressable>
                  <Text style={styles.licenseSubheading}>Qwen3.5-9B</Text>
                  <Text style={styles.licenseBody}>
                    {LICENSE_CATALOG.qwen35ModelNotice.parameters.toLocaleString("it-IT")} {t("settings.upstreamLinguisticParams")}; {t("settings.tensorShapesSum")} {LICENSE_CATALOG.qwen35ModelNotice.tensorParameters.toLocaleString("it-IT")} {t("settings.parametersWord")} · {LICENSE_CATALOG.qwen35ModelNotice.bytes.toLocaleString("it-IT")} {t("settings.bytesWord")} · SHA-256 {LICENSE_CATALOG.qwen35ModelNotice.sha256}. {LICENSE_CATALOG.qwen35ModelNotice.modificationNotice} {LICENSE_CATALOG.qwen35ModelNotice.relationshipNotice} {t("settings.qwen35VisionNotice")}
                  </Text>
                  <Pressable
                    onPress={openQwen35License}
                    style={styles.legalLinkButton}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.readApacheLabel", { model: "Qwen3.5-9B" })}
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>
                        {t("settings.readApache")}
                      </Text>
                      <Text style={styles.legalLinkUrl}>
                        {LICENSE_CATALOG.qwen35License.sourceUrl}
                      </Text>
                    </View>
                    <Ionicons name="document-text-outline" size={18} color="#A6A5F4" />
                  </Pressable>
                  <Text style={styles.licenseSubheading}>{t("settings.termsOfUse")}</Text>
                  <Text style={styles.licenseBody}>{t("settings.termsBody")}</Text>

                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push("/references");
                    }}
                    style={styles.legalLinkButton}
                    accessibilityRole="link"
                    accessibilityLabel={t("settings.referencesLabel")}
                  >
                    <View style={styles.legalLinkCopy}>
<Text style={styles.legalLinkTitle}>{t("settings.references")}</Text>
<Text style={styles.legalLinkUrl}>{t("settings.referencesSub")}</Text>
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
                    accessibilityLabel={t("settings.legalPortalLabel")}
                  >
                    <View style={styles.legalLinkCopy}>
<Text style={styles.legalLinkTitle}>{t("settings.legalPortal")}</Text>
<Text style={styles.legalLinkUrl}>{t("settings.legalPortalSub")}</Text>
                    </View>
                    <Ionicons name="open-outline" size={17} color="#A6A5F4" />
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      openExternalUrl(LICENSE_CATALOG.acceptableUsePolicyUrl)
                    }
                    style={styles.legalLinkButton}
                    accessibilityRole="link"
                    accessibilityLabel={t("settings.metaAupLabel")}
                  >
                    <View style={styles.legalLinkCopy}>
                      <Text style={styles.legalLinkTitle}>{t("settings.metaAup")}</Text>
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
                    accessibilityLabel={t("settings.readFullLicenseLabel")}
                  >
                    <View style={styles.legalLinkCopy}>
<Text style={styles.legalLinkTitle}>{t("settings.readFullLicense")}</Text>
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
                    {t("settings.openSource")}
                  </Text>
                  <Text style={styles.licenseBody}>{t("settings.openSourceBody")}</Text>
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
                  <Text style={styles.noticeHint}>{t("settings.noticeHint")}</Text>
                  <Text
                    style={[styles.licenseSubheading, styles.openSourceHeading]}
                  >
                    {t("settings.orionLite")}
                  </Text>
                  <Text style={styles.licenseBody}>{t("settings.orionLiteBody")}</Text>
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
              {activeDocument ? t("settings.backToInfo") : t("settings.close")}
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
