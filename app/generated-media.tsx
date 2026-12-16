import { Ionicons } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library/legacy";
import { File } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getGeneratedMedia,
  removeGeneratedMedia,
  type GeneratedMediaItem,
  type GeneratedMediaKind,
} from "@/lib/generated-media";

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function GeneratedMediaScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<GeneratedMediaItem[]>([]);
  const [kind, setKind] = useState<GeneratedMediaKind>("image");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setItems(await getGeneratedMedia());
      setError("");
    } catch {
      setError("Non riesco a leggere la libreria locale su questo dispositivo.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const shareItem = async (item: GeneratedMediaItem) => {
    setError("");
    setBusyId(item.id);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error("La condivisione di file non è disponibile su questa piattaforma.");
      }
      await Sharing.shareAsync(item.uri, {
        mimeType: item.kind === "image" ? "image/png" : "video/mp4",
        dialogTitle: item.kind === "image" ? "Condividi immagine" : "Condividi video",
        UTI: item.kind === "image" ? "public.png" : "public.movie",
      });
    } catch (shareError) {
      setError(
        shareError instanceof Error
          ? shareError.message
          : "Non riesco ad aprire la condivisione del file.",
      );
    } finally {
      setBusyId("");
    }
  };

  const exportItem = async (item: GeneratedMediaItem) => {
    setError("");
    setBusyId(item.id);
    try {
      if (Platform.OS === "web") {
        throw new Error("L’esportazione nella galleria è disponibile nell’app installata sul telefono.");
      }
      const permission =
        Platform.OS === "android"
          ? await MediaLibrary.requestPermissionsAsync(true, ["photo"])
          : await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        throw new Error("Permesso foto negato. Puoi abilitarlo dalle impostazioni Android/iOS.");
      }
      await MediaLibrary.saveToLibraryAsync(item.uri);
      Alert.alert("Esportazione completata", "L’immagine è stata salvata nella galleria del dispositivo.");
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Non riesco a salvare l’immagine nella galleria.",
      );
    } finally {
      setBusyId("");
    }
  };

  const deleteItem = (item: GeneratedMediaItem) => {
    const remove = async () => {
      setBusyId(item.id);
      setError("");
      try {
        await removeGeneratedMedia(item.id);
        try {
          new File(item.uri).delete();
        } catch {
          // The local index is removed even when the file has already disappeared.
        }
        await refresh();
      } catch {
        setError("Non riesco a rimuovere questo elemento dalla libreria.");
      } finally {
        setBusyId("");
      }
    };

    const confirmation = "Rimuovere il file dalla libreria locale? L’operazione non si può annullare.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(confirmation)) void remove();
      return;
    }
    Alert.alert("Elimina contenuto", confirmation, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: () => void remove() },
    ]);
  };

  const visibleItems = items.filter((item) => item.kind === kind);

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
            <Text style={styles.eyebrow}>ARCHIVIO SUL DISPOSITIVO</Text>
            <Text style={styles.title}>Libreria media</Text>
          </View>
          <Pressable
            onPress={() => void refresh()}
            style={styles.refreshButton}
            accessibilityRole="button"
            accessibilityLabel="Aggiorna libreria"
          >
            <Ionicons name="refresh-outline" size={19} color="#C3C0FF" />
          </Pressable>
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          <Pressable
            onPress={() => setKind("image")}
            style={[styles.tab, kind === "image" && styles.tabSelected]}
            accessibilityRole="tab"
            accessibilityState={{ selected: kind === "image" }}
          >
            <Ionicons name="images-outline" size={16} color={kind === "image" ? "#FFFFFF" : "#AAB2C2"} />
            <Text style={[styles.tabText, kind === "image" && styles.tabTextSelected]}>Immagini</Text>
            <Text style={styles.count}>{items.filter((item) => item.kind === "image").length}</Text>
          </Pressable>
          <Pressable
            onPress={() => setKind("video")}
            style={[styles.tab, kind === "video" && styles.tabSelected]}
            accessibilityRole="tab"
            accessibilityState={{ selected: kind === "video" }}
          >
            <Ionicons name="videocam-outline" size={16} color={kind === "video" ? "#FFFFFF" : "#AAB2C2"} />
            <Text style={[styles.tabText, kind === "video" && styles.tabTextSelected]}>Video</Text>
            <Text style={styles.count}>{items.filter((item) => item.kind === "video").length}</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.privacyCard}>
            <Ionicons name="lock-closed-outline" size={17} color="#63D7AE" />
            <Text style={styles.privacyText}>
              I file e l’indice della libreria restano nello spazio privato del telefono. Condividere apre il menu del dispositivo: nessun caricamento né link pubblico viene creato.
            </Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {kind === "video" ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="film-outline" size={25} color="#C3C0FF" />
              </View>
              <Text style={styles.emptyTitle}>Video · prossimamente</Text>
              <Text style={styles.emptyText}>
                Il generatore video e i modelli locali non sono ancora disponibili. Quando arriveranno, i video creati appariranno qui.
              </Text>
              <Pressable onPress={() => router.push("/generator-video" as Href)} style={styles.secondaryButton} accessibilityRole="button">
                <Text style={styles.secondaryButtonText}>Apri Generatore video</Text>
                <Ionicons name="arrow-forward" size={15} color="#DAD7FF" />
              </Pressable>
            </View>
          ) : visibleItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="images-outline" size={25} color="#C3C0FF" />
              </View>
              <Text style={styles.emptyTitle}>Nessuna immagine salvata</Text>
              <Text style={styles.emptyText}>
                Le immagini generate localmente compariranno qui. Da questa pagina potrai salvarle nella galleria o condividerle come file dal telefono.
              </Text>
              <Pressable onPress={() => router.push("/generator-images" as Href)} style={styles.secondaryButton} accessibilityRole="button">
                <Text style={styles.secondaryButtonText}>Apri Generazione immagini</Text>
                <Ionicons name="arrow-forward" size={15} color="#DAD7FF" />
              </Pressable>
            </View>
          ) : (
            visibleItems.map((item) => (
              <View key={item.id} style={styles.mediaCard}>
                <Image source={{ uri: item.uri }} style={styles.preview} resizeMode="cover" />
                <View style={styles.metadata}>
                  <Text style={styles.mediaTitle}>Immagine generata · locale</Text>
                  <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
                  <Text style={styles.prompt} numberOfLines={4}>{item.prompt}</Text>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => void exportItem(item)}
                    disabled={busyId === item.id || Platform.OS === "web"}
                    style={[styles.actionButton, (busyId === item.id || Platform.OS === "web") && styles.disabled]}
                    accessibilityRole="button"
                    accessibilityLabel="Salva immagine nella galleria"
                  >
                    {busyId === item.id ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="download-outline" size={17} color="#FFFFFF" />}
                    <Text style={styles.actionText}>Salva nel telefono</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void shareItem(item)}
                    disabled={busyId === item.id}
                    style={[styles.actionButtonSecondary, busyId === item.id && styles.disabled]}
                    accessibilityRole="button"
                    accessibilityLabel="Condividi file immagine"
                  >
                    <Ionicons name="share-outline" size={17} color="#DAD7FF" />
                    <Text style={styles.actionTextSecondary}>Condividi file</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => deleteItem(item)}
                    disabled={busyId === item.id}
                    style={styles.deleteButton}
                    accessibilityRole="button"
                    accessibilityLabel="Elimina immagine dalla libreria"
                  >
                    <Ionicons name="trash-outline" size={17} color="#FFADB5" />
                  </Pressable>
                </View>
              </View>
            ))
          )}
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
  title: { color: "#F1F3F8", fontSize: 22, fontWeight: "700" as const, marginTop: 3 },
  refreshButton: { width: 39, height: 39, borderRadius: 14, borderWidth: 1, borderColor: "#273347", backgroundColor: "#111A28", alignItems: "center" as const, justifyContent: "center" as const },
  tabs: { flexDirection: "row" as const, gap: 8, paddingHorizontal: 18, paddingBottom: 12 },
  tab: { flex: 1, minHeight: 43, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, borderRadius: 13, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#111827" },
  tabSelected: { backgroundColor: "#302B63", borderColor: "#6B63D8" },
  tabText: { color: "#AAB2C2", fontSize: 11, fontWeight: "700" as const },
  tabTextSelected: { color: "#FFFFFF" },
  count: { color: "#C3C0FF", fontSize: 9, fontWeight: "800" as const },
  content: { paddingHorizontal: 18, gap: 13 },
  privacyCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: "#295244", backgroundColor: "#11241F" },
  privacyText: { flex: 1, color: "#B9DACB", fontSize: 10, lineHeight: 15 },
  error: { color: "#FFADB5", fontSize: 11, lineHeight: 16, padding: 11, borderRadius: 12, backgroundColor: "#321A24" },
  emptyCard: { minHeight: 300, alignItems: "center" as const, justifyContent: "center" as const, padding: 22, borderRadius: 19, borderWidth: 1, borderColor: "#343653", backgroundColor: "#15182A", gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#252342" },
  emptyTitle: { color: "#F0EEFF", fontSize: 16, fontWeight: "800" as const, textAlign: "center" as const },
  emptyText: { color: "#A9B1C1", fontSize: 11, lineHeight: 17, textAlign: "center" as const },
  secondaryButton: { minHeight: 42, alignSelf: "stretch" as const, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, marginTop: 3, borderRadius: 12, borderWidth: 1, borderColor: "#454267", backgroundColor: "#1D1C35" },
  secondaryButtonText: { color: "#DAD7FF", fontSize: 10, fontWeight: "700" as const },
  mediaCard: { overflow: "hidden" as const, borderRadius: 17, borderWidth: 1, borderColor: "#30394D", backgroundColor: "#111827" },
  preview: { width: "100%" as const, height: 250, backgroundColor: "#080D15" },
  metadata: { paddingHorizontal: 13, paddingTop: 12, gap: 4 },
  mediaTitle: { color: "#E9EAF2", fontSize: 12, fontWeight: "800" as const },
  date: { color: "#7F8BA0", fontSize: 9 },
  prompt: { color: "#A9B1C1", fontSize: 10, lineHeight: 15, marginTop: 3 },
  actions: { flexDirection: "row" as const, alignItems: "center" as const, gap: 7, padding: 11 },
  actionButton: { flex: 1, minHeight: 39, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 5, borderRadius: 11, backgroundColor: "#6259E8" },
  actionButtonSecondary: { flex: 1, minHeight: 39, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 5, borderRadius: 11, borderWidth: 1, borderColor: "#454267", backgroundColor: "#1D1C35" },
  actionText: { color: "#FFFFFF", fontSize: 9, fontWeight: "800" as const },
  actionTextSecondary: { color: "#DAD7FF", fontSize: 9, fontWeight: "700" as const },
  deleteButton: { width: 39, height: 39, alignItems: "center" as const, justifyContent: "center" as const, borderRadius: 11, borderWidth: 1, borderColor: "#58313B", backgroundColor: "#2C1B25" },
  disabled: { opacity: 0.45 },
};
