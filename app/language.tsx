import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { APP_LOCALES, useLanguage, type AppLocale } from "@/lib/i18n";

export default function LanguageScreen() {
  const insets = useSafeAreaInsets();
  const { locale, appLocale, t, setLocale } = useLanguage();

  const select = (option: AppLocale) => {
    setLocale(option.code);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel={t("profile.back")}>
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("profile.language").toUpperCase()}</Text>
            <Text style={styles.title}>{t("language.title")}</Text>
          </View>
          <View style={styles.headerIcon}>
            <Text style={styles.headerFlag}>{appLocale.flag}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          <View style={styles.currentCard}>
            <Text style={styles.currentLabel}>{t("language.current")}</Text>
            <View style={styles.currentRow}>
              <Text style={styles.currentFlag}>{appLocale.flag}</Text>
              <View style={styles.currentCopy}>
                <Text style={styles.currentName}>{appLocale.nativeName}</Text>
                <Text style={styles.currentEnglish}>{appLocale.englishName}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={20} color="#55D6AC" />
            </View>
          </View>

          <Text style={styles.note}>{t("language.note")}</Text>

          <Text style={styles.sectionLabel}>{t("language.title").toUpperCase()} · {APP_LOCALES.length}</Text>
          {APP_LOCALES.map((option) => {
            const selected = option.code === locale;
            return (
              <Pressable
                key={option.code}
                onPress={() => select(option)}
                style={[styles.languageCard, selected && styles.languageCardSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${option.nativeName} (${option.englishName})`}
              >
                <Text style={styles.languageFlag}>{option.flag}</Text>
                <View style={styles.languageCopy}>
                  <Text style={styles.languageName}>{option.nativeName}</Text>
                  <Text style={styles.languageEnglish}>{option.englishName}</Text>
                </View>
                {selected ? (
                  <Ionicons name="checkmark-circle" size={20} color="#55D6AC" />
                ) : (
                  <Ionicons name="chevron-forward" size={16} color="#7F8BA0" />
                )}
              </Pressable>
            );
          })}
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
  headerFlag: { fontSize: 18 },
  content: { paddingHorizontal: 18, gap: 11 },
  currentCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629" },
  currentLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.2 },
  currentRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, marginTop: 10 },
  currentFlag: { fontSize: 30 },
  currentCopy: { flex: 1 },
  currentName: { color: "#E9ECF4", fontSize: 16, fontWeight: "700" as const },
  currentEnglish: { color: "#8F9AAF", fontSize: 11, marginTop: 3 },
  note: { color: "#9BA6B8", fontSize: 11, lineHeight: 17 },
  sectionLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4, marginTop: 6 },
  languageCard: { minHeight: 58, flexDirection: "row" as const, alignItems: "center" as const, gap: 12, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  languageCardSelected: { borderColor: "#3E6B57", backgroundColor: "#122019" },
  languageFlag: { fontSize: 24, width: 34, textAlign: "center" as const },
  languageCopy: { flex: 1 },
  languageName: { color: "#E4E9F3", fontSize: 13, fontWeight: "700" as const },
  languageEnglish: { color: "#8792A7", fontSize: 10, marginTop: 3 },
};
