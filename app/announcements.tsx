import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { APP_RELEASES, APP_VERSION, type AppRelease } from "@/lib/app-releases";
import { useLanguage } from "@/lib/i18n";

function AnnouncementCard({ release }: { release: AppRelease }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        style={styles.header}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${t("profile.announceLabel")} ${release.version}: ${expanded ? t("profile.hideDetails") : t("profile.showDetails")}`}
      >
        <View style={styles.icon}>
          <Ionicons name="megaphone-outline" size={17} color="#C3C0FF" />
        </View>
        <View style={styles.copy}>
          <Text style={styles.version}>
            {t("profile.versionLabel")} {release.version}
            {release.version === APP_VERSION ? ` · ${t("profile.current")}` : ""}
          </Text>
          <Text style={styles.headline} numberOfLines={expanded ? undefined : 2}>
            {t(release.headlineKey)}
          </Text>
        </View>
        <Ionicons name={expanded ? "chevron-down" : "chevron-forward"} size={18} color="#A6A5F4" />
      </Pressable>
      {expanded ? (
        <View style={styles.body}>
          <Text style={styles.date}>{t(release.dateKey)}</Text>
          {release.highlightKeys.map((itemKey) => (
            <View key={itemKey} style={styles.bullet}>
              <Ionicons name="checkmark-circle" size={15} color="#55D6AC" />
              <Text style={styles.bulletText}>{t(itemKey)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function AnnouncementsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("profile.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.topCopy}>
            <Text style={styles.eyebrow}>{t("profile.announcements")}</Text>
            <Text style={styles.title}>{t("announcements.title")}</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <Text style={styles.intro}>{t("profile.announcementsIntro")}</Text>
          {APP_RELEASES.map((release) => (
            <AnnouncementCard key={release.version} release={release} />
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  topBar: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 12 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  topCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 },
  title: { color: "#F1F3F8", fontSize: 23, fontWeight: "700" as const, marginTop: 3 },
  content: { paddingHorizontal: 18, gap: 13 },
  intro: { color: "#8792A7", fontSize: 11, lineHeight: 16 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: "#393653", backgroundColor: "#17162A", overflow: "hidden" as const },
  header: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, padding: 13 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#292545", alignItems: "center" as const, justifyContent: "center" as const },
  copy: { flex: 1 },
  version: { color: "#D6D2FF", fontSize: 10, fontWeight: "800" as const, letterSpacing: 0.6 },
  headline: { color: "#E9ECF4", fontSize: 12, lineHeight: 17, marginTop: 3 },
  body: { gap: 8, paddingHorizontal: 13, paddingBottom: 13 },
  date: { color: "#8792A7", fontSize: 9, fontWeight: "700" as const, letterSpacing: 0.8 },
  bullet: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8 },
  bulletText: { flex: 1, color: "#C1C5D5", fontSize: 11, lineHeight: 16 },
};
