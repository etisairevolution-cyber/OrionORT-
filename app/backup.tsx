import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { APP_VERSION } from "@/lib/app-releases";
import { pickAndImportBackup, startCableBackup } from "@/lib/backup";
import { useLanguage } from "@/lib/i18n";

type BackupPhase = "ready" | "waiting" | "done" | "error";

export default function BackupScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [phase, setPhase] = useState<BackupPhase>("ready");
  const [busy, setBusy] = useState(false);
  const [statusKey, setStatusKey] = useState("backup.ready");

  const startBackup = async () => {
    if (busy) return;
    setBusy(true);
    setPhase("waiting");
    setStatusKey("backup.waiting");
    try {
      const result = await startCableBackup(APP_VERSION);
      if (result === "sent") {
        setPhase("done");
        setStatusKey("backup.sent");
      } else if (result === "unavailable") {
        setPhase("error");
        setStatusKey("backup.noShare");
      } else {
        setPhase("ready");
        setStatusKey("backup.cancelled");
      }
    } catch {
      setPhase("error");
      setStatusKey("backup.error");
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await pickAndImportBackup();
      if (result === "imported") {
        setPhase("done");
        setStatusKey("backup.imported");
      } else {
        setStatusKey("backup.cancelled");
      }
    } catch {
      setPhase("error");
      setStatusKey("backup.error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("profile.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("backup.title").toUpperCase()}</Text>
            <Text style={styles.title}>{t("backup.title")}</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="hardware-chip-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <View style={styles.heroCard}>
            <View style={styles.cableArt}>
              <View style={styles.phoneFrame}>
                <Ionicons name="phone-portrait-outline" size={34} color="#8DE0C2" />
                <View style={styles.phoneDot} />
              </View>
              <View style={styles.cableTrack}>
                <View style={styles.cablePlug}>
                  <Ionicons name="remove-outline" size={22} color="#E9ECF4" />
                </View>
                <View style={styles.cableLine} />
                <Text style={styles.usbLabel}>USB-C</Text>
                <View style={styles.cableLine} />
                <View style={styles.cablePlug}>
                  <Ionicons name="remove-outline" size={22} color="#E9ECF4" />
                </View>
              </View>
              <View style={styles.phoneFrame}>
                <Ionicons name="phone-portrait-outline" size={34} color="#C3C0FF" />
                <View style={[styles.phoneDot, styles.phoneDotSecond]} />
              </View>
            </View>
            <Text style={styles.heroTitle}>{t("backup.subtitle")}</Text>
            <Text style={styles.heroNote}>{t("backup.heroNote")}</Text>
          </View>

          <Pressable
            onPress={() => void startBackup()}
            disabled={busy}
            style={[styles.startButton, busy && styles.startButtonDisabled]}
            accessibilityRole="button"
            accessibilityLabel={t("backup.start")}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="arrow-up-circle-outline" size={19} color="#FFFFFF" />
            )}
            <Text style={styles.startButtonText}>{t("backup.start")}</Text>
          </Pressable>

          <View style={[styles.statusCard, phase === "error" && styles.statusCardError]}>
            <Ionicons
              name={phase === "done" ? "checkmark-circle" : phase === "error" ? "warning-outline" : "information-circle-outline"}
              size={17}
              color={phase === "done" ? "#55D6AC" : phase === "error" ? "#F2C875" : "#A6A5F4"}
            />
            <Text style={styles.statusText}>{t(statusKey)}</Text>
          </View>

          <Pressable onPress={() => void importBackup()} disabled={busy} style={styles.secondaryButton} accessibilityRole="button" accessibilityLabel={t("backup.importFile")}>
            <Ionicons name="download-outline" size={17} color="#C3C0FF" />
            <Text style={styles.secondaryButtonText}>{t("backup.importFile")}</Text>
          </Pressable>

          <Text style={styles.sectionLabel}>{t("backup.how").toUpperCase()}</Text>
          <View style={styles.howCard}>
            <Text style={styles.howText}>{t("backup.howText")}</Text>
          </View>

          <Text style={styles.hint}>{t("backup.connectedHint")}</Text>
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
  headerIcon: { width: 40, height: 40, borderRadius: 15, borderWidth: 1, borderColor: "#393761", backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  heroCard: { padding: 20, borderRadius: 20, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629", alignItems: "center" as const },
  cableArt: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, width: "100%" as const, justifyContent: "center" as const },
  phoneFrame: { width: 74, height: 104, borderRadius: 16, borderWidth: 2, borderColor: "#39415E", backgroundColor: "#0B1220", alignItems: "center" as const, justifyContent: "center" as const, gap: 8 },
  phoneDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#55D6AC" },
  phoneDotSecond: { backgroundColor: "#A6A5F4" },
  cableTrack: { flex: 1, flexDirection: "row" as const, alignItems: "center" as const, gap: 0 },
  cablePlug: { width: 34, height: 22, borderRadius: 7, borderWidth: 1, borderColor: "#8F99AC", backgroundColor: "#2A3448", alignItems: "center" as const, justifyContent: "center" as const },
  cableLine: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "#7F8BA0" },
  usbLabel: { color: "#E9ECF4", fontSize: 11, fontWeight: "800" as const, letterSpacing: 1, paddingHorizontal: 6 },
  heroTitle: { color: "#E9ECF4", fontSize: 16, fontWeight: "700" as const, marginTop: 16, textAlign: "center" as const },
  heroNote: { color: "#9BA6B8", fontSize: 12, lineHeight: 18, marginTop: 7, textAlign: "center" as const },
  startButton: { minHeight: 54, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 16, backgroundColor: "#6259E8", paddingHorizontal: 16 },
  startButtonDisabled: { opacity: 0.55 },
  startButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" as const },
  statusCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, padding: 13, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  statusCardError: { borderColor: "#5C4A2A", backgroundColor: "#1D180E" },
  statusText: { flex: 1, color: "#C1C5D5", fontSize: 12, lineHeight: 18 },
  secondaryButton: { minHeight: 48, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", paddingHorizontal: 16 },
  secondaryButtonText: { color: "#C3C0FF", fontSize: 13, fontWeight: "700" as const },
  sectionLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4, marginTop: 4 },
  howCard: { padding: 15, borderRadius: 16, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  howText: { color: "#C1C5D5", fontSize: 12, lineHeight: 19 },
  hint: { color: "#7F8BA0", fontSize: 10, lineHeight: 15 },
};
