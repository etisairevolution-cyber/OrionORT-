import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  GENERATOR_CATEGORY_CARDS,
  GENERATOR_NO_QUOTA_NOTE,
  IMAGE_GENERATOR_MODELS,
} from "@/lib/generator-catalog";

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
            <Text style={styles.introTitle}>Una pagina per ogni tipo di generazione</Text>
            <Text style={styles.bodyText}>
              Apri il generatore immagini per scegliere una modalità e gestire il
              download separato del modello. Il generatore video ha una pagina
              dedicata con lo stato attuale del progetto.
            </Text>
          </View>

          {GENERATOR_CATEGORY_CARDS.map((category) => {
            const isImage = category.id === "image";
            const route = isImage ? "/generator-images" : "/generator-video";
            const details = isImage
              ? `${IMAGE_GENERATOR_MODELS.length} modello disponibile · text-to-image e image-to-image`
              : "Prossimamente · nessuna data annunciata";
            return (
              <Pressable
                key={category.id}
                onPress={() => router.push(route as Href)}
                style={({ pressed }) => [
                  styles.categoryCard,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Apri ${category.title}`}
              >
                <View style={styles.categoryIcon}>
                  <Ionicons name={category.icon} size={22} color="#C3C0FF" />
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={styles.categoryTitle}>{category.title}</Text>
                  <Text style={styles.categorySubtitle}>{category.subtitle}</Text>
                  <Text style={styles.categoryDetails}>{details}</Text>
                </View>
                <View style={styles.trailing}>
                  {isImage ? (
                    <Text style={styles.count}>{IMAGE_GENERATOR_MODELS.length}</Text>
                  ) : (
                    <View style={styles.comingPill}>
                      <Text style={styles.comingText}>PRESTO</Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={17} color="#8F99AC" />
                </View>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => router.push("/generated-media" as Href)}
            style={({ pressed }) => [styles.libraryCard, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Apri la libreria locale di immagini e video"
          >
            <View style={styles.categoryIcon}>
              <Ionicons name="albums-outline" size={22} color="#55D6AC" />
            </View>
            <View style={styles.categoryCopy}>
              <Text style={styles.categoryTitle}>Libreria media</Text>
              <Text style={styles.categorySubtitle}>Immagini salvate · video prossimamente</Text>
              <Text style={styles.categoryDetails}>Esporta nella galleria o condividi il file dal telefono</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#8F99AC" />
          </Pressable>

          <View style={styles.quotaNote}>
            <Ionicons name="shield-checkmark-outline" size={18} color="#78DDB8" />
            <Text style={styles.quotaText}>{GENERATOR_NO_QUOTA_NOTE}</Text>
          </View>
          <Text style={styles.footer}>
            I pesi dei modelli sono separati dall’APK e vengono gestiti nella
            memoria privata dell’app.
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
  bodyText: { color: "#A9B1C1", fontSize: 11, lineHeight: 17 },
  categoryCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, minHeight: 106, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A" },
  libraryCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, minHeight: 92, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: "#295244", backgroundColor: "#11241F" },
  categoryIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#242341" },
  categoryCopy: { flex: 1 },
  categoryTitle: { color: "#F0EEFF", fontSize: 14, fontWeight: "800" as const },
  categorySubtitle: { color: "#B9B3F2", fontSize: 10, fontWeight: "700" as const, marginTop: 4 },
  categoryDetails: { color: "#8F99AC", fontSize: 10, lineHeight: 15, marginTop: 6 },
  trailing: { alignItems: "center" as const, justifyContent: "center" as const, gap: 6 },
  count: { color: "#C3C0FF", fontSize: 13, fontWeight: "800" as const },
  comingPill: { paddingHorizontal: 7, paddingVertical: 5, borderRadius: 999, backgroundColor: "#302A45", borderWidth: 1, borderColor: "#51456B" },
  comingText: { color: "#D8C7FF", fontSize: 7, fontWeight: "800" as const, letterSpacing: 0.4 },
  quotaNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: "#295244", backgroundColor: "#11241F" },
  quotaText: { flex: 1, color: "#B9DACB", fontSize: 10, lineHeight: 16 },
  footer: { color: "#778398", fontSize: 10, lineHeight: 15, textAlign: "center" as const, paddingHorizontal: 8 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
};
