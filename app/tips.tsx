import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  evaluateModelCompatibility,
  formatBytes,
  type CompatibilityVerdict,
  type DeviceInfo,
} from "@/lib/device-tips";
import { useLanguage } from "@/lib/i18n";
import { estimateRamFromDeviceName } from "@/lib/device-tips";

interface PickedModel {
  name: string;
  sizeBytes: number;
}

async function readDeviceInfo(): Promise<DeviceInfo> {
  let freeBytes: number | null = null;
  try {
    // expo-file-system legacy espone lo spazio libero reale del dispositivo.
    const fs = await import("expo-file-system/legacy");
    const free = await fs.getFreeDiskStorageAsync();
    if (typeof free === "number" && Number.isFinite(free) && free > 0) freeBytes = free;
  } catch {
    freeBytes = null;
  }
  const nav = typeof navigator !== "undefined" ? (navigator as { deviceMemory?: number }) : undefined;
  let totalRamBytes =
    typeof nav?.deviceMemory === "number" && nav.deviceMemory > 0
      ? nav.deviceMemory * 1024 * 1024 * 1024
      : 0;
  if (!totalRamBytes) {
    totalRamBytes = estimateRamFromDeviceName(Constants.deviceName ?? Constants.modelName ?? null);
  }
  const hardwareConcurrency =
    typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 0 : 0;
  return {
    deviceName: Constants.deviceName ?? null,
    osVersion: Constants.platform?.android?.versionCode
      ? String(Constants.platform.android.versionCode)
      : (Constants.osVersion ?? null),
    freeBytes,
    totalRamBytes,
    cpuCores: hardwareConcurrency,
    architecture: Platform.OS === "android" ? "ARM" : null,
  };
}

export default function TipsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [checking, setChecking] = useState(false);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [picked, setPicked] = useState<PickedModel | null>(null);
  const [verdict, setVerdict] = useState<CompatibilityVerdict | null>(null);
  const [error, setError] = useState("");

  const startCheck = useCallback(async () => {
    setChecking(true);
    setError("");
    try {
      const info = await readDeviceInfo();
      setDevice(info);
    } catch {
      setError(t("tips.readError"));
    } finally {
      setChecking(false);
    }
  }, [t]);

  const importModel = useCallback(async () => {
    setError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/octet-stream", "*/*"],
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      const model: PickedModel = {
        name: asset.name,
        sizeBytes: typeof asset.size === "number" ? asset.size : 0,
      };
      setPicked(model);
      if (device) {
        setVerdict(evaluateModelCompatibility(model.sizeBytes, device));
      }
    } catch {
      setError(t("tips.importError"));
    }
  }, [device, t]);

  const reevaluate = useCallback(() => {
    if (!device || !picked) return;
    setVerdict(evaluateModelCompatibility(picked.sizeBytes, device));
  }, [device, picked]);

  const verdictIcon = verdict?.level === "ok" ? "checkmark-circle" : verdict?.level === "tight" ? "alert-circle-outline" : "close-circle";
  const verdictColor = verdict?.level === "ok" ? "#55D6AC" : verdict?.level === "tight" ? "#F2C875" : "#FF9BA6";
  const verdictText =
    verdict?.level === "ok"
      ? t("tips.verdictYes")
      : verdict?.level === "tight"
        ? t("tips.verdictTight")
        : t("tips.verdictNo");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("tips.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("tips.eyebrow")}</Text>
            <Text style={styles.title}>{t("tips.title")}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <Text style={styles.intro}>{t("tips.intro")}</Text>

          <Pressable
            onPress={() => void startCheck()}
            disabled={checking}
            style={[styles.startButton, checking && styles.startButtonDisabled]}
            accessibilityRole="button"
            accessibilityState={{ disabled: checking }}
          >
            {checking ? (
              <ActivityIndicator size="small" color="#0B1020" />
            ) : (
              <Ionicons name="play-outline" size={18} color="#0B1020" />
            )}
            <Text style={styles.startButtonText}>{checking ? t("tips.checking") : t("tips.start")}</Text>
          </Pressable>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {device ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t("tips.yourPhone")}</Text>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t("tips.device")}</Text>
                <Text style={styles.specValue}>{device.deviceName ?? t("tips.unknown")}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t("tips.os")}</Text>
                <Text style={styles.specValue}>{device.osVersion ?? t("tips.unknown")}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t("tips.freeSpace")}</Text>
                <Text style={styles.specValue}>
                  {device.freeBytes !== null ? formatBytes(device.freeBytes) : t("tips.unknown")}
                </Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t("tips.ram")}</Text>
                <Text style={styles.specValue}>
                  {device.totalRamBytes > 0 ? formatBytes(device.totalRamBytes) : t("tips.ramNote")}
                </Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t("tips.cpu")}</Text>
                <Text style={styles.specValue}>
                  {device.cpuCores > 0 ? t("tips.cpuCores", { count: device.cpuCores }) : t("tips.unknown")}
                </Text>
              </View>
              <Text style={styles.note}>{t("tips.ramNoteBody")}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("tips.importTitle")}</Text>
            <Text style={styles.body}>{t("tips.importBody")}</Text>
            <Pressable
              onPress={() => void importModel()}
              style={styles.secondaryButton}
              accessibilityRole="button"
            >
              <Ionicons name="folder-open-outline" size={17} color="#C3C0FF" />
              <Text style={styles.secondaryButtonText}>{t("tips.importButton")}</Text>
            </Pressable>
            {picked ? (
              <View style={styles.pickedBox}>
                <Text style={styles.pickedName} numberOfLines={2}>{picked.name}</Text>
                <Text style={styles.pickedSize}>
                  {picked.sizeBytes > 0 ? formatBytes(picked.sizeBytes) : t("tips.unknownSize")}
                </Text>
                <Pressable onPress={reevaluate} style={styles.recheckButton} accessibilityRole="button">
                  <Text style={styles.recheckText}>{t("tips.recheck")}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {verdict ? (
            <View style={[styles.verdictCard, { borderColor: verdictColor }]}>
              <View style={styles.verdictRow}>
                <Ionicons name={verdictIcon} size={22} color={verdictColor} />
                <Text style={[styles.verdictTitle, { color: verdictColor }]}>{verdictText}</Text>
              </View>
              {verdict.reasonKeys.map((key) => (
                <Text key={key} style={styles.verdictReason}>{t(key)}</Text>
              ))}
              {verdict.heatWarning ? (
                <View style={styles.heatRow}>
                  <Ionicons name="flame-outline" size={16} color="#FFB37A" />
                  <Text style={styles.heatText}>{t("tips.heatWarning")}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <Text style={styles.footerNote}>{t("tips.footerNote")}</Text>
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
  content: { paddingHorizontal: 18, gap: 13 },
  intro: { color: "#9BA6B8", fontSize: 12, lineHeight: 18 },
  startButton: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, backgroundColor: "#55D6AC", borderRadius: 14, paddingVertical: 13 },
  startButtonDisabled: { opacity: 0.6 },
  startButtonText: { color: "#0B1020", fontSize: 14, fontWeight: "800" as const },
  errorText: { color: "#FF9BA6", fontSize: 12, lineHeight: 17 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", padding: 15, gap: 9 },
  cardTitle: { color: "#E9ECF4", fontSize: 13, fontWeight: "800" as const },
  body: { color: "#9BA6B8", fontSize: 12, lineHeight: 18 },
  specRow: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, gap: 12 },
  specLabel: { color: "#8792A7", fontSize: 11, fontWeight: "700" as const },
  specValue: { color: "#E4E9F3", fontSize: 12, fontWeight: "700" as const, flexShrink: 1, textAlign: "right" as const },
  note: { color: "#7F8BA0", fontSize: 10, lineHeight: 15 },
  secondaryButton: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 12, borderWidth: 1, borderColor: "#393761", backgroundColor: "#17162A", paddingVertical: 11 },
  secondaryButtonText: { color: "#D6D2FF", fontSize: 12, fontWeight: "700" as const },
  pickedBox: { borderRadius: 12, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#0D1524", padding: 12, gap: 6 },
  pickedName: { color: "#E9ECF4", fontSize: 12, fontWeight: "700" as const },
  pickedSize: { color: "#8F9AAF", fontSize: 11 },
  recheckButton: { alignSelf: "flex-start" as const, paddingVertical: 4 },
  recheckText: { color: "#55D6AC", fontSize: 12, fontWeight: "800" as const },
  verdictCard: { borderRadius: 16, borderWidth: 1, backgroundColor: "#111A29", padding: 15, gap: 8 },
  verdictRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  verdictTitle: { fontSize: 15, fontWeight: "800" as const },
  verdictReason: { color: "#C1C5D5", fontSize: 12, lineHeight: 18 },
  heatRow: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 7, marginTop: 2 },
  heatText: { flex: 1, color: "#FFD9B3", fontSize: 11, lineHeight: 16 },
  footerNote: { color: "#7F8BA0", fontSize: 10, lineHeight: 15 },
};
