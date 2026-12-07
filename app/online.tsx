import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnlineModeScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <Text style={styles.headerTitle}>Modalità online</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.orbit}>
            <View style={styles.orbitInner}>
              <Ionicons name="cloud-outline" size={38} color="#C3C0FF" />
            </View>
            <View style={styles.orbitDot} />
          </View>
          <View style={styles.comingSoon}>
            <View style={styles.comingDot} />
            <Text style={styles.comingText}>Prossimamente</Text>
          </View>
          <Text style={styles.title}>Un nuovo spazio per OrionORT.</Text>
          <Text style={styles.description}>
            ETIS AI sta riscontrando difficoltà nella creazione dei propri modelli e con i server cloud. La modalità online resta in preparazione e al momento non c’è una data certa di disponibilità. Quando sarà pronta, permetterà di chattare con ORIONORT tramite server cloud. Per ora non è attiva: nessuna chat viene simulata.
          </Text>
          <View style={styles.localNote}>
            <Ionicons name="phone-portrait-outline" size={17} color="#55D6AC" />
            <Text style={styles.localText}>
              La chat con i modelli scaricati continua a funzionare sul dispositivo, anche offline.
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, gap: 13, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  headerTitle: { color: "#F1F3F8", fontSize: 19, fontWeight: "700" as const },
  content: { flex: 1, alignItems: "center" as const, justifyContent: "center" as const, paddingHorizontal: 28, paddingBottom: 48 },
  orbit: { width: 128, height: 128, borderRadius: 64, borderWidth: 1, borderColor: "#383663", alignItems: "center" as const, justifyContent: "center" as const, marginBottom: 27, backgroundColor: "#121629" },
  orbitInner: { width: 82, height: 82, borderRadius: 41, borderWidth: 1, borderColor: "#4B477B", backgroundColor: "#201F3D", alignItems: "center" as const, justifyContent: "center" as const },
  orbitDot: { position: "absolute" as const, width: 11, height: 11, borderRadius: 6, backgroundColor: "#9D93FF", top: 18, right: 17, borderWidth: 2, borderColor: "#090F1B" },
  comingSoon: { flexDirection: "row" as const, alignItems: "center" as const, gap: 7, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: "#211F3D", borderWidth: 1, borderColor: "#383663" },
  comingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#C3C0FF" },
  comingText: { color: "#C9C5FF", fontSize: 10, fontWeight: "700" as const, letterSpacing: 0.5 },
  title: { color: "#F1F3F8", fontSize: 24, lineHeight: 31, fontWeight: "700" as const, textAlign: "center" as const, marginTop: 17 },
  description: { color: "#9BA6B8", fontSize: 13, lineHeight: 20, textAlign: "center" as const, marginTop: 10, maxWidth: 340 },
  localNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, marginTop: 25, padding: 13, borderRadius: 15, backgroundColor: "#14251F", borderWidth: 1, borderColor: "#28473A", maxWidth: 340 },
  localText: { flex: 1, color: "#B2D9C9", fontSize: 11, lineHeight: 17 },
};
