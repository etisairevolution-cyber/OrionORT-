import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  GENERATOR_CATEGORY_CARDS,
  GENERATOR_NO_QUOTA_NOTE,
  IMAGE_GENERATOR_MODELS,
} from "@/lib/generator-catalog";

function openExternal(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

function formatModelSize(bytes: number) {
  return `${(bytes / 1_000_000_000).toFixed(2)} GB · ${(bytes / 1024 ** 3).toFixed(2)} GiB`;
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaTile}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function ExternalButton({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      onPress={() => openExternal(url)}
      style={({ pressed }) => [styles.externalButton, pressed && styles.pressed]}
      accessibilityRole="link"
    >
      <Text style={styles.externalButtonText}>{label}</Text>
      <Ionicons name="open-outline" size={16} color="#B9B4FF" />
    </Pressable>
  );
}

export default function GeneratorsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Indietro"
          >
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MODELLI GENERATIVI · SEPARATI</Text>
            <Text style={styles.title}>Generatori AI</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 24, 30) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Ionicons name="phone-portrait-outline" size={20} color="#55D6AC" />
            </View>
            <Text style={styles.introTitle}>Download separato dall’app</Text>
            <Text style={styles.bodyText}>
              I pesi dei generatori non sono inclusi nell’APK e non vengono
              aggiunti al catalogo dei modelli di chat. Il link apre la fonte
              upstream: OrionORT non scarica né esegue automaticamente questi
              file.
            </Text>
          </View>

          {GENERATOR_CATEGORY_CARDS.map((category) => (
            <View key={category.id} style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <View style={styles.categoryIcon}>
                  <Ionicons name={category.icon} size={20} color="#C3C0FF" />
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>{category.title}</Text>
                  <Text style={styles.categorySubtitle}>{category.subtitle}</Text>
                </View>
                {category.id === "video" ? (
                  <View style={styles.comingPill}>
                    <Text style={styles.comingPillText}>PROSSIMAMENTE</Text>
                  </View>
                ) : null}
              </View>

              {category.id === "image" ? (
                <View style={styles.modelList}>
                  {IMAGE_GENERATOR_MODELS.map((model) => (
                    <View key={model.id} style={styles.modelCard}>
                      <View style={styles.modelTitleRow}>
                        <View style={styles.modelIcon}>
                          <Ionicons name="image-outline" size={18} color="#A9A5FF" />
                        </View>
                        <Text style={styles.modelTitle}>{model.title}</Text>
                      </View>
                      <Text style={styles.bodyText}>{model.developer}</Text>

                      <View style={styles.metaGrid}>
                        <MetaTile label="PARAMETRI" value="4B" />
                        <MetaTile label="FORMATO" value={model.quantization} />
                        <MetaTile label="FILE" value={formatModelSize(model.bytes)} />
                        <MetaTile label="LICENZA" value={model.license} />
                      </View>

                      <Text style={styles.sectionLabel}>FUNZIONI DICHIARATE</Text>
                      {model.features.map((feature) => (
                        <View key={feature} style={styles.bulletRow}>
                          <View style={styles.bulletDot} />
                          <Text style={styles.bulletText}>{feature}</Text>
                        </View>
                      ))}

                      <View style={styles.warningBox}>
                        <Ionicons name="warning-outline" size={18} color="#F2C875" />
                        <Text style={styles.warningText}>
                          {model.appStatus} La pipeline richiede inoltre componenti
                          compatibili (encoder testuale e VAE); BFL indica circa
                          13 GB di VRAM per la pipeline completa. Il file non va
                          interpretato come un generatore già funzionante sul
                          telefono.
                        </Text>
                      </View>

                      <Text style={styles.sectionLabel}>PUNTI DI FORZA</Text>
                      {model.strengths.map((item) => (
                        <View key={item} style={styles.bulletRow}>
                          <View style={[styles.bulletDot, styles.positiveDot]} />
                          <Text style={styles.bulletText}>{item}</Text>
                        </View>
                      ))}
                      <Text style={styles.sectionLabel}>LIMITI E REQUISITI</Text>
                      {model.limitations.map((item) => (
                        <View key={item} style={styles.bulletRow}>
                          <View style={[styles.bulletDot, styles.limitDot]} />
                          <Text style={styles.bulletText}>{item}</Text>
                        </View>
                      ))}

                      <View style={styles.fingerprintBox}>
                        <Text style={styles.fingerprintLabel}>SHA-256 pubblicato nel repository upstream</Text>
                        <Text selectable style={styles.fingerprintValue}>{model.sha256}</Text>
                        <Text style={styles.fingerprintCaption}>
                          Non è stato possibile confrontare questo hash con un
                          allegato locale: quel file non è presente nel progetto.
                        </Text>
                      </View>

                      <ExternalButton
                        label="Apri il file Q8_0 e il download separato su Hugging Face"
                        url={model.filePageUrl}
                      />
                      <ExternalButton label="Repository GGUF · Unsloth" url={model.modelCardUrl} />
                      <ExternalButton label="Scheda del modello base · Black Forest Labs" url={model.officialModelCardUrl} />
                      <ExternalButton label="Testo integrale Apache License 2.0" url={model.licenseUrl} />
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.videoPlaceholder}>
                  <View style={styles.videoIcon}>
                    <Ionicons name="videocam-outline" size={24} color="#A9A5FF" />
                  </View>
                  <Text style={styles.videoTitle}>Generatore video</Text>
                  <Text style={styles.bodyText}>
                    Prossimamente. Non è ancora disponibile un modello video
                    integrato né è indicata una data di rilascio.
                  </Text>
                </View>
              )}
            </View>
          ))}

          <View style={styles.quotaNote}>
            <Ionicons name="infinite-outline" size={18} color="#78DDB8" />
            <Text style={styles.quotaText}>{GENERATOR_NO_QUOTA_NOTE}</Text>
          </View>
          <Text style={styles.footer}>
            Le schede documentano fonti e limiti verificabili; non attestano che
            la generazione sia già disponibile nell’app.
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#182235",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8F99AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4 },
  title: { color: "#F1F3F8", fontSize: 23, fontWeight: "700" as const, marginTop: 3 },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "#211F3D",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: { paddingHorizontal: 18, gap: 13 },
  introCard: { padding: 16, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#121B2A" },
  introIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#173129", alignItems: "center" as const, justifyContent: "center" as const },
  introTitle: { color: "#E8ECF5", fontSize: 15, fontWeight: "700" as const, marginTop: 11, marginBottom: 5 },
  categoryCard: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A", gap: 13 },
  categoryHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  categoryIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#242341" },
  categoryCopy: { flex: 1 },
  categoryTitle: { color: "#F0EEFF", fontSize: 15, fontWeight: "800" as const },
  categorySubtitle: { color: "#A7A8BF", fontSize: 10, lineHeight: 15, marginTop: 3 },
  comingPill: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 999, backgroundColor: "#302A45", borderWidth: 1, borderColor: "#51456B" },
  comingPillText: { color: "#D8C7FF", fontSize: 8, fontWeight: "800" as const, letterSpacing: 0.4 },
  modelList: { gap: 12 },
  modelCard: { padding: 13, borderRadius: 15, borderWidth: 1, borderColor: "#30354B", backgroundColor: "#0E1422", gap: 10 },
  modelTitleRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  modelIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: "#252342", alignItems: "center" as const, justifyContent: "center" as const },
  modelTitle: { flex: 1, color: "#F0EEFF", fontSize: 14, lineHeight: 19, fontWeight: "800" as const },
  bodyText: { color: "#A9B1C1", fontSize: 11, lineHeight: 17 },
  metaGrid: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 7 },
  metaTile: { flexGrow: 1, flexBasis: "42%" as const, minHeight: 58, padding: 9, borderRadius: 11, backgroundColor: "#171A2B", borderWidth: 1, borderColor: "#2A2D47" },
  metaLabel: { color: "#8D93AE", fontSize: 8, fontWeight: "800" as const, letterSpacing: 0.7 },
  metaValue: { color: "#DAD7FF", fontSize: 10, lineHeight: 14, fontWeight: "700" as const, marginTop: 5 },
  sectionLabel: { color: "#B8B4E8", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1, marginTop: 3 },
  bulletRow: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8 },
  bulletDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#A9A5FF", marginTop: 6 },
  positiveDot: { backgroundColor: "#55D6AC" },
  limitDot: { backgroundColor: "#F2C875" },
  bulletText: { flex: 1, color: "#A9B1C1", fontSize: 10, lineHeight: 15 },
  warningBox: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 11, borderRadius: 12, backgroundColor: "#282317", borderWidth: 1, borderColor: "#51452C" },
  warningText: { flex: 1, color: "#FFE4B0", fontSize: 10, lineHeight: 15 },
  fingerprintBox: { padding: 10, borderRadius: 10, backgroundColor: "#111A29", gap: 4 },
  fingerprintLabel: { color: "#9BA6B8", fontSize: 9, fontWeight: "700" as const },
  fingerprintValue: { color: "#C3C0FF", fontSize: 9, lineHeight: 14, fontFamily: "monospace" as const },
  fingerprintCaption: { color: "#858FA2", fontSize: 9, lineHeight: 14 },
  externalButton: { minHeight: 40, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 11, borderWidth: 1, borderColor: "#343653", backgroundColor: "#181A2B" },
  externalButtonText: { flex: 1, color: "#CACAF2", fontSize: 10, lineHeight: 15, fontWeight: "600" as const },
  videoPlaceholder: { padding: 14, borderRadius: 13, backgroundColor: "#0E1422", borderWidth: 1, borderColor: "#30354B", gap: 8 },
  videoIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#252342", alignItems: "center" as const, justifyContent: "center" as const },
  videoTitle: { color: "#E9E8F7", fontSize: 13, fontWeight: "800" as const },
  quotaNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: "#295244", backgroundColor: "#11241F" },
  quotaText: { flex: 1, color: "#B9DACB", fontSize: 10, lineHeight: 16 },
  footer: { color: "#778398", fontSize: 10, lineHeight: 15, textAlign: "center" as const, paddingHorizontal: 8 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
};
