import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function VideoGeneratorScreen() {
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>GENERATORI AI · PAGINA DEDICATA</Text>
            <Text style={styles.title}>Generatore video</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="videocam-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 28, 34) }]} showsVerticalScrollIndicator={false}>
          <View style={styles.heroCard}>
            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>PROSSIMAMENTE</Text>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="film-outline" size={31} color="#B8B4FF" />
            </View>
            <Text style={styles.heroTitle}>La generazione video è in preparazione</Text>
            <Text style={styles.bodyText}>
              In questa versione non è ancora disponibile un modello video
              scaricabile né un runtime locale per la generazione. Non è stata
              annunciata una data di rilascio.
            </Text>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoHeader}>
              <Ionicons name="phone-portrait-outline" size={18} color="#55D6AC" />
              <Text style={styles.infoTitle}>Modelli separati dall’APK</Text>
            </View>
            <Text style={styles.bodyText}>
              Quando un modello video locale sarà reso disponibile e integrato,
              verrà presentato qui con requisiti, dimensione, licenza e istruzioni
              di download. Al momento non c’è alcun file da scaricare per questa
              categoria.
            </Text>
          </View>

          <Pressable onPress={() => router.back()} style={styles.backToGenerators} accessibilityRole="button">
            <Ionicons name="arrow-back" size={17} color="#DAD7FF" />
            <Text style={styles.backToGeneratorsText}>Torna a Generatori AI</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/generated-media" as Href)} style={styles.backToGenerators} accessibilityRole="button">
            <Ionicons name="albums-outline" size={17} color="#DAD7FF" />
            <Text style={styles.backToGeneratorsText}>Apri Libreria media</Text>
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
  headerIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  content: { flexGrow: 1, paddingHorizontal: 18, gap: 13 },
  heroCard: { flex: 1, minHeight: 310, alignItems: "center" as const, justifyContent: "center" as const, padding: 22, borderRadius: 20, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A", gap: 13 },
  statusPill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: "#302A45", borderWidth: 1, borderColor: "#51456B" },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#C5A2FF" },
  statusText: { color: "#D8C7FF", fontSize: 9, fontWeight: "800" as const, letterSpacing: 0.8 },
  heroIcon: { width: 72, height: 72, borderRadius: 24, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#252342", marginTop: 5 },
  heroTitle: { color: "#F0EEFF", fontSize: 18, lineHeight: 25, fontWeight: "800" as const, textAlign: "center" as const, maxWidth: 310 },
  bodyText: { color: "#A9B1C1", fontSize: 11, lineHeight: 17, textAlign: "center" as const },
  infoCard: { padding: 15, borderRadius: 17, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#121B2A", gap: 9 },
  infoHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  infoTitle: { color: "#E8ECF5", fontSize: 12, fontWeight: "800" as const },
  backToGenerators: { minHeight: 42, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 12, borderWidth: 1, borderColor: "#454267", backgroundColor: "#1D1C35" },
  backToGeneratorsText: { color: "#DAD7FF", fontSize: 10, fontWeight: "700" as const },
};
