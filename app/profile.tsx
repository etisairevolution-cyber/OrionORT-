import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  APP_RELEASES,
  APP_VERSION,
  type AppRelease,
} from "@/lib/app-releases";
import { cleanupStaleModelPartials } from "@/lib/model-download";
import { useLanguage } from "@/lib/i18n";
import {
  CREDITS_STORAGE_KEY,
  DAILY_CREDIT_LIMIT,
  MONTHLY_CREDIT_LIMIT,
  getCreditBalance,
  restoreCreditUsage,
  type CreditUsageState,
} from "@/lib/credits";

function ReleaseAnnouncementCard({ release }: { release: AppRelease }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.announcementCard}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        style={styles.announcementHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${t("profile.announceLabel")} ${release.version}: ${expanded ? t("profile.hideDetails") : t("profile.showDetails")}`}
      >
        <View style={styles.announcementIcon}>
          <Ionicons name="megaphone-outline" size={17} color="#C3C0FF" />
        </View>
        <View style={styles.announcementCopy}>
          <Text style={styles.announcementVersion}>
            {t("profile.versionLabel")} {release.version}
            {release.version === APP_VERSION ? ` · ${t("profile.current")}` : ""}
          </Text>
          <Text style={styles.announcementHeadline} numberOfLines={expanded ? undefined : 2}>
            {t(release.headlineKey)}
          </Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-down" : "chevron-forward"}
          size={18}
          color="#A6A5F4"
        />
      </Pressable>
      {expanded ? (
        <View style={styles.announcementBody}>
          <Text style={styles.announcementDate}>{t(release.dateKey)}</Text>
          {release.highlightKeys.map((itemKey) => (
            <View key={itemKey} style={styles.announcementBullet}>
              <Ionicons name="checkmark-circle" size={15} color="#55D6AC" />
              <Text style={styles.announcementBulletText}>{t(itemKey)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { t, appLocale } = useLanguage();
  const [creditUsage, setCreditUsage] = useState<CreditUsageState>(() => restoreCreditUsage(null));
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(CREDITS_STORAGE_KEY)
      .then((saved) => { if (active) setCreditUsage(restoreCreditUsage(saved)); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const balance = getCreditBalance(creditUsage);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("profile.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("profile.eyebrow")}</Text>
            <Text style={styles.title}>{t("profile.title")}</Text>
          </View>
          <View style={styles.avatar}>
            <Ionicons name="person-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <View style={styles.accountCard}>
            <View style={styles.accountRow}>
              <View style={styles.accountIcon}>
                <Ionicons name="phone-portrait-outline" size={22} color="#C3C0FF" />
              </View>
              <View style={styles.accountCopy}>
                <Text style={styles.accountName}>{t("profile.accountName")}</Text>
                <Text style={styles.accountEmail}>{t("profile.versionLabel")} {APP_VERSION} · {t("profile.accountEmail")}</Text>
              </View>
              <View style={styles.signedInPill}>
                <View style={styles.onlineDot} />
                <Text style={styles.signedInText}>{t("profile.local")}</Text>
              </View>
            </View>
<Text style={styles.accountFootnote}>{t("profile.accountFootnote")}</Text>
          </View>

          <Text style={styles.sectionLabel}>{t("profile.announcements")}</Text>
<Text style={styles.announcementsIntro}>{t("profile.announcementsIntro")}</Text>
          {APP_RELEASES.map((release) => (
            <ReleaseAnnouncementCard key={release.version} release={release} />
          ))}

          <Text style={styles.sectionLabel}>{t("profile.privacyMemory")}</Text>
          <Pressable onPress={() => router.push("/ai-memory")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="bulb-outline" size={18} color="#C3C0FF" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>{t("profile.aiMemory")}</Text><Text style={styles.linkSubtitle}>{t("profile.aiMemorySub")}</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable onPress={() => router.push("/credits")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="wallet-outline" size={18} color="#F2C875" /></View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>{t("profile.credits")}</Text>
              <Text style={styles.linkSubtitle}>{t("profile.creditsSub", { remaining: balance.remainingToday, daily: DAILY_CREDIT_LIMIT, monthly: MONTHLY_CREDIT_LIMIT })}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable onPress={() => router.push("/language")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Text style={{ fontSize: 18 }}>{appLocale.flag}</Text></View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>{t("profile.language")}</Text>
              <Text style={styles.linkSubtitle}>{t("profile.languageSub", { language: appLocale.englishName })}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable onPress={() => router.push("/backup")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="swap-horizontal-outline" size={18} color="#55D6AC" /></View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>{t("profile.backup")}</Text>
              <Text style={styles.linkSubtitle}>{t("profile.backupSub")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>

          <Text style={styles.sectionLabel}>{t("profile.otherFeatures")}</Text>
          <Pressable onPress={() => router.push("/additional")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="download-outline" size={18} color="#55D6AC" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>{t("profile.additional")}</Text><Text style={styles.linkSubtitle}>{t("profile.additionalSub")}</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable onPress={() => router.push("/online")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="cloud-outline" size={18} color="#C3C0FF" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>{t("profile.online")}</Text><Text style={styles.linkSubtitle}>{t("profile.onlineSub")}</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable
            onPress={() => void cleanupStaleModelPartials()}
            style={styles.linkCard}
            accessibilityLabel={t("profile.freeSpaceLabel")}
          >
            <View style={styles.linkIcon}><Ionicons name="trash-outline" size={18} color="#F2C875" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>{t("profile.freeSpace")}</Text><Text style={styles.linkSubtitle}>{t("profile.freeSpaceSub")}</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>

<Text style={styles.offlineNote}>{t("profile.offlineNote")}</Text>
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
  accountCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629" },
  accountRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  accountIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  accountCopy: { flex: 1 },
  accountName: { color: "#E9ECF4", fontSize: 14, fontWeight: "700" as const },
  accountEmail: { color: "#8F9AAF", fontSize: 10, marginTop: 4 },
  signedInPill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 99, backgroundColor: "#173129" },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#55D6AC" },
  signedInText: { color: "#8DE0C2", fontSize: 9, fontWeight: "700" as const },
  accountFootnote: { color: "#9BA6B8", fontSize: 11, lineHeight: 17, marginTop: 13 },
  sectionLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4, marginTop: 8 },
  announcementsIntro: { color: "#8792A7", fontSize: 11, lineHeight: 16, marginTop: -4 },
  announcementCard: { borderRadius: 16, borderWidth: 1, borderColor: "#393653", backgroundColor: "#17162A", overflow: "hidden" as const },
  announcementHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 13 },
  announcementIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#292545", alignItems: "center" as const, justifyContent: "center" as const },
  announcementCopy: { flex: 1 },
  announcementVersion: { color: "#D6D2FF", fontSize: 10, fontWeight: "800" as const, letterSpacing: 0.6 },
  announcementHeadline: { color: "#E9ECF4", fontSize: 12, lineHeight: 17, marginTop: 3 },
  announcementBody: { gap: 8, paddingHorizontal: 13, paddingBottom: 13 },
  announcementDate: { color: "#8792A7", fontSize: 9, fontWeight: "700" as const, letterSpacing: 0.8 },
  announcementBullet: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8 },
  announcementBulletText: { flex: 1, color: "#C1C5D5", fontSize: 11, lineHeight: 16 },
  linkCard: { minHeight: 62, flexDirection: "row" as const, alignItems: "center" as const, gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  linkIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#1B2637", alignItems: "center" as const, justifyContent: "center" as const },
  linkCopy: { flex: 1 },
  linkTitle: { color: "#E4E9F3", fontSize: 12, fontWeight: "700" as const },
  linkSubtitle: { color: "#8792A7", fontSize: 9, marginTop: 4 },
  offlineNote: { color: "#7F8BA0", fontSize: 10, lineHeight: 15, marginTop: 2 },
};
