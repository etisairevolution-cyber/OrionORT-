import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/lib/i18n";
import { MEDIA_PACKAGES } from "@/lib/media-packages";

interface OpenSourceLicense {
  id: string;
  name: string;
  license: string;
  role: string;
  copyright: string;
  sourceUrl: string;
  text: string;
}

interface LicenseCatalog {
  llamaLicense: { title: string; releaseDate: string; sourceUrl: string; repositoryUrl: string; text: string };
  acceptableUsePolicyUrl: string;
  qwen3License: { title: string; sourceUrl: string; text: string };
  qwen3ModelNotice: {
    parameters: number; bytes: number; sha256: string; upstreamName: string;
    upstreamLicense: string; upstreamLicenseUrl: string;
    modificationNotice: string; relationshipNotice: string;
  };
  qwen35License: { title: string; sourceUrl: string; text: string };
  qwen35ModelNotice: {
    parameters: number; tensorParameters: number; bytes: number; sha256: string;
    upstreamName: string; upstreamLicense: string; upstreamLicenseUrl: string;
    modificationNotice: string; relationshipNotice: string;
  };
  euroLlmLicense: { title: string; sourceUrl: string; text: string };
  euroLlmModelNotice: {
    parameters: number; bytes: number; sha256: string; upstreamName: string;
    upstreamLicense: string; upstreamLicenseUrl: string;
    modificationNotice: string; relationshipNotice: string;
  };
  qwen25LuaLicense: { title: string; sourceUrl: string; text: string };
  qwen25LuaModelNotice: {
    name: string; parameters: number; upstreamName: string; upstreamLicense: string;
    upstreamLicenseUrl: string; upstreamCopyright: string; modelSha256: string;
    attribution: string; fineTuneLicenseNotice: string; modelCard: string;
  };
  openSource: OpenSourceLicense[];
}

const CATALOG = require("../assets/license-catalog.json") as LicenseCatalog;

function openUrl(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

function LicenseEntryCard({
  title,
  subtitle,
  body,
  fullText,
  sourceUrl,
  expanded,
  onToggle,
  t,
}: {
  title: string;
  subtitle: string;
  body?: string;
  fullText?: string;
  sourceUrl?: string;
  expanded: boolean;
  onToggle: () => void;
  t: (key: string) => string;
}) {
  return (
    <View style={styles.entryCard}>
      <Pressable
        onPress={onToggle}
        style={styles.entryHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.entryCopy}>
          <Text style={styles.entryTitle}>{title}</Text>
          <Text style={styles.entrySubtitle}>{subtitle}</Text>
        </View>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color="#A6A5F4" />
      </Pressable>
      {expanded ? (
        <View style={styles.entryBody}>
          {body ? <Text style={styles.bodyText}>{body}</Text> : null}
          {fullText ? (
            <ScrollView style={styles.textBox} nestedScrollEnabled>
              <Text selectable style={styles.fullText}>{fullText}</Text>
            </ScrollView>
          ) : null}
          {sourceUrl ? (
            <Pressable onPress={() => openUrl(sourceUrl)} accessibilityRole="link" style={styles.sourceRow}>
              <Ionicons name="open-outline" size={15} color="#A6A5F4" />
              <Text style={styles.sourceText}>{t("licenses.source")}: {sourceUrl}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function LicensesScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useLanguage();
  const [expanded, setExpanded] = useState<string[]>([]);
  const modelPresentationPlayer = useVideoPlayer(
    require("../assets/model-presentation/orion-qwen25-lua-it.mp4"),
    (player) => {
      player.loop = true;
      player.muted = true;
      player.play();
    },
  );

  const toggle = (id: string) =>
    setExpanded((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const isOpen = (id: string) => expanded.includes(id);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("licenses.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("licenses.eyebrow")}</Text>
            <Text style={styles.title}>{t("licenses.title")}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <Text style={styles.intro}>{t("licenses.intro")}</Text>

          <Text style={styles.sectionLabel}>{t("licenses.modelsSection")}</Text>
          <LicenseEntryCard
            title={CATALOG.llamaLicense.title}
            subtitle={`Llama 3.2 · ${CATALOG.llamaLicense.releaseDate} · ${t("licenses.englishText")}`}
            fullText={CATALOG.llamaLicense.text}
            sourceUrl={CATALOG.llamaLicense.sourceUrl}
            expanded={isOpen("llama")}
            onToggle={() => toggle("llama")}
            t={t}
          />
          <LicenseEntryCard
            title={`${CATALOG.qwen3ModelNotice.upstreamName} — ${CATALOG.qwen3License.title}`}
            subtitle={`${CATALOG.qwen3ModelNotice.parameters.toLocaleString(locale)} ${t("licenses.parameters")} · ${CATALOG.qwen3ModelNotice.upstreamLicense}`}
            body={`${CATALOG.qwen3ModelNotice.modificationNotice} ${CATALOG.qwen3ModelNotice.relationshipNotice}`}
            fullText={CATALOG.qwen3License.text}
            sourceUrl={CATALOG.qwen3License.sourceUrl}
            expanded={isOpen("qwen3")}
            onToggle={() => toggle("qwen3")}
            t={t}
          />
          <LicenseEntryCard
            title={`${CATALOG.qwen35ModelNotice.upstreamName} — ${CATALOG.qwen35License.title}`}
            subtitle={`${CATALOG.qwen35ModelNotice.parameters.toLocaleString(locale)} ${t("licenses.parameters")} · ${CATALOG.qwen35ModelNotice.upstreamLicense}`}
            body={`${CATALOG.qwen35ModelNotice.modificationNotice} ${CATALOG.qwen35ModelNotice.relationshipNotice}`}
            fullText={CATALOG.qwen35License.text}
            sourceUrl={CATALOG.qwen35License.sourceUrl}
            expanded={isOpen("qwen35")}
            onToggle={() => toggle("qwen35")}
            t={t}
          />
          <LicenseEntryCard
            title={`${CATALOG.euroLlmModelNotice.upstreamName} — ${CATALOG.euroLlmLicense.title}`}
            subtitle={`${CATALOG.euroLlmModelNotice.parameters.toLocaleString(locale)} ${t("licenses.parameters")} · ${CATALOG.euroLlmModelNotice.upstreamLicense}`}
            body={`${CATALOG.euroLlmModelNotice.modificationNotice} ${CATALOG.euroLlmModelNotice.relationshipNotice}`}
            fullText={CATALOG.euroLlmLicense.text}
            sourceUrl={CATALOG.euroLlmLicense.sourceUrl}
            expanded={isOpen("eurollm")}
            onToggle={() => toggle("eurollm")}
            t={t}
          />
          <LicenseEntryCard
            title={`${CATALOG.qwen25LuaModelNotice.name} — ${CATALOG.qwen25LuaLicense.title}`}
            subtitle={`${(CATALOG.qwen25LuaModelNotice.parameters / 1_000_000_000).toFixed(2)}B ${t("licenses.parameters")} · ${CATALOG.qwen25LuaModelNotice.upstreamLicense}`}
            body={`${CATALOG.qwen25LuaModelNotice.modelCard}\n\n${CATALOG.qwen25LuaModelNotice.attribution}\n\n${CATALOG.qwen25LuaModelNotice.upstreamCopyright}\n\n${CATALOG.qwen25LuaModelNotice.fineTuneLicenseNotice}\n\nSHA-256 GGUF allegato: ${CATALOG.qwen25LuaModelNotice.modelSha256}`}
            fullText={CATALOG.qwen25LuaLicense.text}
            sourceUrl={CATALOG.qwen25LuaLicense.sourceUrl}
            expanded={isOpen("qwen25-lua")}
            onToggle={() => toggle("qwen25-lua")}
            t={t}
          />
          <View style={styles.modelPresentationCard}>
            <View style={styles.modelPresentationFrame}>
              <VideoView
                player={modelPresentationPlayer}
                style={styles.modelPresentationVideo}
                contentFit="cover"
                nativeControls={false}
              />
              <View style={styles.modelPresentationOverlay}>
                <Text style={styles.modelPresentationEyebrow}>ORIONORT MODEL</Text>
                <Text style={styles.modelPresentationTitle}>Orion-Qwen2.5-1.5B-Lua-IT</Text>
                <Text style={styles.modelPresentationSubtitle}>Italiano · Python · Roblox Luau</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionLabel}>{t("licenses.mediaSection")}</Text>
          <Text style={styles.intro}>{t("licenses.mediaIntro")}</Text>
          {(Object.values(MEDIA_PACKAGES)).map((pkg) => (
            <View key={pkg.id} style={styles.packageBox}>
              <Text style={styles.packageTitle}>{t(pkg.titleKey)}</Text>
              <Text style={styles.packageDetail}>{t(pkg.detailKey)}</Text>
              {pkg.components.map((component) => (
                <View key={component.source} style={styles.componentRow}>
                  <View style={styles.componentCopy}>
                    <Text style={styles.componentName}>{t(component.nameKey)}</Text>
                    <Text style={styles.componentRole}>{t(component.roleKey)} · {component.source}</Text>
                  </View>
                  <Text style={[styles.componentLicense, component.mitApache && styles.componentLicenseMit]}>
                    {component.license}
                  </Text>
                </View>
              ))}
              <Text style={styles.packageNote}>{t(pkg.engineNoteKey)}</Text>
              <Text style={styles.packageNote}>{t("licenses.comfyGplNote")}</Text>
            </View>
          ))}

          <Text style={styles.sectionLabel}>{t("licenses.openSourceSection")}</Text>
          {CATALOG.openSource.map((entry) => (
            <LicenseEntryCard
              key={entry.id}
              title={`${entry.name} · ${entry.license}`}
              subtitle={entry.role}
              body={entry.copyright}
              fullText={entry.text}
              sourceUrl={entry.sourceUrl}
              expanded={isOpen(entry.id)}
              onToggle={() => toggle(entry.id)}
              t={t}
            />
          ))}

          <Pressable onPress={() => openUrl(CATALOG.acceptableUsePolicyUrl)} style={styles.linkCard} accessibilityRole="link">
            <View style={styles.linkIcon}><Ionicons name="shield-checkmark-outline" size={18} color="#C3C0FF" /></View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>{t("licenses.aup")}</Text>
              <Text style={styles.linkSubtitle}>{CATALOG.acceptableUsePolicyUrl}</Text>
            </View>
            <Ionicons name="open-outline" size={16} color="#7F8BA0" />
          </Pressable>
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
  content: { paddingHorizontal: 18, gap: 11 },
  intro: { color: "#9BA6B8", fontSize: 12, lineHeight: 18 },
  sectionLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4, marginTop: 10 },
  entryCard: { borderRadius: 16, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", overflow: "hidden" as const },
  entryHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 14 },
  entryCopy: { flex: 1 },
  entryTitle: { color: "#E9ECF4", fontSize: 12, fontWeight: "800" as const, lineHeight: 17 },
  entrySubtitle: { color: "#8792A7", fontSize: 10, marginTop: 3, lineHeight: 14 },
  entryBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  bodyText: { color: "#C1C5D5", fontSize: 11, lineHeight: 17 },
  textBox: { maxHeight: 280, borderRadius: 12, borderWidth: 1, borderColor: "#243146", backgroundColor: "#0D1524", padding: 12 },
  fullText: { color: "#B9C2D4", fontSize: 10, lineHeight: 16 },
  modelPresentationCard: { borderRadius: 16, borderWidth: 1, borderColor: "#393653", backgroundColor: "#111A29", overflow: "hidden" as const },
  modelPresentationFrame: { height: 190, position: "relative" as const, backgroundColor: "#0D1024" },
  modelPresentationVideo: { width: "100%" as const, height: "100%" as const },
  modelPresentationOverlay: { position: "absolute" as const, left: 16, right: 16, bottom: 15, padding: 11, borderRadius: 12, backgroundColor: "rgba(7, 10, 26, 0.72)" },
  modelPresentationEyebrow: { color: "#A6A5F4", fontSize: 8, fontWeight: "800" as const, letterSpacing: 1.4 },
  modelPresentationTitle: { color: "#F5F2FF", fontSize: 15, fontWeight: "800" as const, marginTop: 4 },
  modelPresentationSubtitle: { color: "#C4C5E0", fontSize: 10, marginTop: 3 },
  sourceRow: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7 },
  sourceText: { flex: 1, color: "#A6A5F4", fontSize: 10, lineHeight: 15 },
  packageBox: { borderRadius: 16, borderWidth: 1, borderColor: "#393653", backgroundColor: "#17162A", padding: 14, gap: 8 },
  packageTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "800" as const },
  packageDetail: { color: "#9BA6B8", fontSize: 11, lineHeight: 16 },
  componentRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, paddingVertical: 6 },
  componentCopy: { flex: 1 },
  componentName: { color: "#E4E9F3", fontSize: 12, fontWeight: "700" as const },
  componentRole: { color: "#8792A7", fontSize: 10, marginTop: 2, lineHeight: 14 },
  componentLicense: { color: "#FFD28B", fontSize: 10, fontWeight: "800" as const },
  componentLicenseMit: { color: "#55D6AC" },
  packageNote: { color: "#8792A7", fontSize: 10, lineHeight: 15 },
  linkCard: { minHeight: 58, flexDirection: "row" as const, alignItems: "center" as const, gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  linkIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#1B2637", alignItems: "center" as const, justifyContent: "center" as const },
  linkCopy: { flex: 1 },
  linkTitle: { color: "#E4E9F3", fontSize: 12, fontWeight: "700" as const },
  linkSubtitle: { color: "#8792A7", fontSize: 9, marginTop: 4 },
};
