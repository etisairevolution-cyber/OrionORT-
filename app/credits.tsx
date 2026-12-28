import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/lib/i18n";
import {
  CREDITS_STORAGE_KEY,
  DAILY_CREDIT_LIMIT,
  MONTHLY_CREDIT_LIMIT,
  getCreditBalance,
  restoreCreditUsage,
  type CreditUsageState,
} from "@/lib/credits";

export default function CreditsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [usage, setUsage] = useState<CreditUsageState>(() => restoreCreditUsage(null));

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(CREDITS_STORAGE_KEY)
      .then((saved) => { if (active) setUsage(restoreCreditUsage(saved)); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const balance = getCreditBalance(usage);
  const dayPercent = Math.min(100, Math.round((balance.usedToday / DAILY_CREDIT_LIMIT) * 100));
  const monthPercent = Math.min(100, Math.round((balance.usedThisMonth / MONTHLY_CREDIT_LIMIT) * 100));

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("profile.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("credits.subtitle")}</Text>
            <Text style={styles.title}>{t("credits.title")}</Text>
          </View>
          <View style={styles.avatar}>
            <Ionicons name="wallet-outline" size={20} color="#F2C875" />
          </View>
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>{t("credits.remainingToday")}</Text>
            <Text style={styles.bigNumber}>{balance.remainingToday}</Text>
            <Text style={styles.cardSub}>{t("credits.usedToday", { used: balance.usedToday, limit: DAILY_CREDIT_LIMIT })}</Text>
            <View style={styles.barTrack}><View style={[styles.barFill, { width: `${dayPercent}%` }]} /></View>
            <Text style={styles.cardLabel}>{t("credits.remainingMonth")}</Text>
            <Text style={styles.bigNumber}>{balance.remainingMonth}</Text>
            <Text style={styles.cardSub}>{t("credits.usedMonth", { used: balance.usedThisMonth, limit: MONTHLY_CREDIT_LIMIT })}</Text>
            <View style={styles.barTrack}><View style={[styles.barFill, { width: `${monthPercent}%` }]} /></View>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t("credits.how")}</Text>
            <Text style={styles.body}>{t("credits.howText")}</Text>
            <Text style={styles.body}>{t("credits.renews")}</Text>
            <Text style={styles.body}>{t("credits.perDay")} · {t("credits.perMonth")}</Text>
          </View>
          {balance.exhaustedToday ? (
            <View style={styles.warnCard}><Ionicons name="alert-circle-outline" size={18} color="#F1C978" /><Text style={styles.warnText}>{t("credits.exhausted")}</Text></View>
          ) : balance.remainingToday <= 10 ? (
            <View style={styles.warnCard}><Ionicons name="information-circle-outline" size={18} color="#F1C978" /><Text style={styles.warnText}>{t("credits.low", { remaining: balance.remainingToday })}</Text></View>
          ) : null}
          {balance.exhaustedMonth ? (
            <View style={styles.warnCard}><Ionicons name="alert-circle-outline" size={18} color="#FF9BA6" /><Text style={styles.warnText}>{t("credits.exhaustedMonth")}</Text></View>
          ) : null}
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
  avatar: { width: 40, height: 40, borderRadius: 15, borderWidth: 1, borderColor: "#393761", backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  card: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629", gap: 6 },
  cardLabel: { color: "#8F99AC", fontSize: 10, fontWeight: "700" as const, letterSpacing: 1 },
  bigNumber: { color: "#F1F3F8", fontSize: 34, fontWeight: "800" as const },
  cardSub: { color: "#9BA6B8", fontSize: 11, marginBottom: 8 },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: "#1E2A40", overflow: "hidden" as const, marginBottom: 14 },
  barFill: { height: 8, borderRadius: 4, backgroundColor: "#F2C875" },
  sectionTitle: { color: "#E9ECF4", fontSize: 14, fontWeight: "700" as const, marginBottom: 6 },
  body: { color: "#9BA6B8", fontSize: 12, lineHeight: 18 },
  warnCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 13, borderRadius: 16, backgroundColor: "#282316", borderWidth: 1, borderColor: "#493D23" },
  warnText: { flex: 1, color: "#E2D2A6", fontSize: 11, lineHeight: 16 },
};
