import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { startOAuthLogin } from "@/constants/oauth";
import { trpc } from "@/lib/trpc";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const refreshAuth = auth.refresh;
  const isAuthenticated = auth.isAuthenticated;
  const [loginBusy, setLoginBusy] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const usage = trpc.webSearch.usage.useQuery(undefined, {
    enabled: auth.isAuthenticated,
    retry: false,
    staleTime: 0,
  });
  const refetchUsage = usage.refetch;

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        void refreshAuth();
        void refetchUsage();
      }
    }, [isAuthenticated, refreshAuth, refetchUsage]),
  );

  const signIn = async () => {
    if (loginBusy) return;
    setAuthError("");
    setLoginBusy(true);
    try {
      await startOAuthLogin();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Non riesco ad aprire il login.");
    } finally {
      setLoginBusy(false);
    }
  };

  const signOut = async () => {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setAuthError("");
    try {
      await auth.logout();
      await usage.refetch();
    } catch {
      setAuthError("Non riesco a completare l’uscita. Riprova.");
    } finally {
      setLogoutBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>ACCOUNT E RICERCHE</Text>
            <Text style={styles.title}>Profilo</Text>
          </View>
          <View style={styles.avatar}>
            <Ionicons name="person-outline" size={20} color="#C3C0FF" />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
          {auth.loading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color="#A6A5F4" />
              <Text style={styles.loadingText}>Controllo dell’accesso…</Text>
            </View>
          ) : auth.isAuthenticated && auth.user ? (
            <View style={styles.accountCard}>
              <View style={styles.accountRow}>
                <View style={styles.accountIcon}>
                  <Ionicons name="person" size={22} color="#C3C0FF" />
                </View>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>{auth.user.name || "Account OrionORT"}</Text>
                  <Text style={styles.accountEmail}>{auth.user.email || "Accesso attivo"}</Text>
                </View>
                <View style={styles.signedInPill}>
                  <View style={styles.onlineDot} />
                  <Text style={styles.signedInText}>Attivo</Text>
                </View>
              </View>
              <Text style={styles.accountFootnote}>
                Le chat locali restano sul telefono. L’account viene usato per collegare la quota di ricerca web tra dispositivi.
              </Text>
              <Pressable onPress={() => void signOut()} disabled={logoutBusy} style={styles.signOutButton}>
                {logoutBusy ? <ActivityIndicator color="#D8DEEA" /> : <Ionicons name="log-out-outline" size={17} color="#D8DEEA" />}
                <Text style={styles.signOutText}>Esci dall’account</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.accountCard}>
              <View style={styles.accountRow}>
                <View style={styles.accountIcon}>
                  <Ionicons name="person-circle-outline" size={25} color="#C3C0FF" />
                </View>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>Nessun accesso</Text>
                  <Text style={styles.accountEmail}>La chat locale resta disponibile.</Text>
                </View>
              </View>
              <Text style={styles.accountFootnote}>
                Accedi con e-mail o Google tramite il portale OAuth per usare la ricerca web e collegare la quota Jina al tuo account.
              </Text>
              {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
              <Pressable onPress={() => void signIn()} disabled={loginBusy} style={styles.primaryButton}>
                {loginBusy ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="log-in-outline" size={17} color="#FFFFFF" />}
                <Text style={styles.primaryText}>Accedi con e-mail o Google</Text>
              </Pressable>
            </View>
          )}

          {auth.isAuthenticated ? (
            <View style={styles.quotaCard}>
              <View style={styles.quotaHeading}>
                <View style={styles.quotaIcon}>
                  <Ionicons name="search-outline" size={18} color="#C3C0FF" />
                </View>
                <View style={styles.quotaTitleWrap}>
                  <Text style={styles.cardTitle}>Ricerca sul web</Text>
                  <Text style={styles.cardSubtitle}>Quota giornaliera del tuo account</Text>
                </View>
                <Pressable onPress={() => void usage.refetch()} accessibilityLabel="Aggiorna quota">
                  <Ionicons name="refresh-outline" size={17} color="#9AA5B8" />
                </Pressable>
              </View>
              {usage.isFetching && !usage.data ? (
                <View style={styles.quotaLoading}>
                  <ActivityIndicator color="#A6A5F4" />
                  <Text style={styles.quotaMessage}>Caricamento quota…</Text>
                </View>
              ) : usage.data ? (
                <>
                  <View style={styles.quotaNumbers}>
                    <Text style={styles.quotaRemaining}>{usage.data.remaining}</Text>
                    <Text style={styles.quotaTotal}>di {usage.data.limit} ricerche rimanenti oggi</Text>
                  </View>
                  <View style={styles.quotaTrack}>
                    <View style={[styles.quotaFill, { width: `${Math.max(0, Math.min(100, (usage.data.used / usage.data.limit) * 100))}%` }]} />
                  </View>
                  <Text style={styles.quotaFootnote}>
                    {usage.data.used} usate · si rinnova a mezzanotte, ora italiana.
                  </Text>
                </>
              ) : (
                <Text style={styles.quotaMessage}>
                  {usage.error ? "Quota non disponibile in questo momento. Riprova tra poco." : "La quota verrà mostrata quando il server è raggiungibile."}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.quotaCard}>
              <View style={styles.quotaHeading}>
                <View style={styles.quotaIcon}>
                  <Ionicons name="search-outline" size={18} color="#C3C0FF" />
                </View>
                <View style={styles.quotaTitleWrap}>
                  <Text style={styles.cardTitle}>20 ricerche al giorno</Text>
                  <Text style={styles.cardSubtitle}>Per account autenticato</Text>
                </View>
              </View>
              <Text style={styles.quotaMessage}>
                Accedi per consultare e usare la tua quota. Le ricerche non consumano quota se non hai effettuato l’accesso.
              </Text>
            </View>
          )}

          {authError && auth.isAuthenticated ? <Text style={styles.errorText}>{authError}</Text> : null}
          <Text style={styles.sectionLabel}>PRIVACY E MEMORIA</Text>
          <Pressable onPress={() => router.push("/ai-memory")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="bulb-outline" size={18} color="#C3C0FF" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>Memoria AI</Text><Text style={styles.linkSubtitle}>Ricordi, note e riepiloghi solo sul telefono</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Text style={styles.sectionLabel}>ALTRE FUNZIONI</Text>
          <Pressable onPress={() => router.push("/additional")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="download-outline" size={18} color="#55D6AC" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>Aggiuntive</Text><Text style={styles.linkSubtitle}>Scarica e gestisci i modelli locali</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Pressable onPress={() => router.push("/online")} style={styles.linkCard}>
            <View style={styles.linkIcon}><Ionicons name="cloud-outline" size={18} color="#C3C0FF" /></View>
            <View style={styles.linkCopy}><Text style={styles.linkTitle}>Modalità online</Text><Text style={styles.linkSubtitle}>Annullata per ora · decisione a febbraio</Text></View>
            <Ionicons name="chevron-forward" size={17} color="#7F8BA0" />
          </Pressable>
          <Text style={styles.offlineNote}>
            L’accesso al profilo non blocca le conversazioni locali: con un modello installato, OrionORT può funzionare senza connessione.
          </Text>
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
  loadingCard: { minHeight: 105, padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29", flexDirection: "row" as const, alignItems: "center" as const, gap: 11 },
  loadingText: { color: "#A8B2C3", fontSize: 12 },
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
  primaryButton: { minHeight: 46, borderRadius: 14, backgroundColor: "#6259E8", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, marginTop: 15 },
  primaryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" as const },
  signOutButton: { minHeight: 42, borderRadius: 13, borderWidth: 1, borderColor: "#384459", backgroundColor: "#182235", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7, marginTop: 15 },
  signOutText: { color: "#D8DEEA", fontSize: 11, fontWeight: "600" as const },
  quotaCard: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: "#30334F", backgroundColor: "#121629" },
  quotaHeading: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
  quotaIcon: { width: 37, height: 37, borderRadius: 13, backgroundColor: "#211F3D", alignItems: "center" as const, justifyContent: "center" as const },
  quotaTitleWrap: { flex: 1 },
  cardTitle: { color: "#E9ECF4", fontSize: 12, fontWeight: "700" as const },
  cardSubtitle: { color: "#8792A7", fontSize: 9, marginTop: 3 },
  quotaNumbers: { flexDirection: "row" as const, alignItems: "baseline" as const, gap: 8, marginTop: 14 },
  quotaRemaining: { color: "#F2F2FF", fontSize: 28, fontWeight: "700" as const },
  quotaTotal: { color: "#A6AFC1", fontSize: 11 },
  quotaTrack: { height: 5, borderRadius: 3, backgroundColor: "#2B3347", overflow: "hidden" as const, marginTop: 8 },
  quotaFill: { height: 5, borderRadius: 3, backgroundColor: "#8B83FF" },
  quotaFootnote: { color: "#8590A4", fontSize: 9, marginTop: 7 },
  quotaLoading: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, marginTop: 15 },
  quotaMessage: { color: "#9BA6B8", fontSize: 11, lineHeight: 17, marginTop: 13 },
  errorText: { color: "#FF9EA9", fontSize: 11, lineHeight: 16, marginTop: 10 },
  sectionLabel: { color: "#7F8BA0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.4, marginTop: 8 },
  linkCard: { minHeight: 62, flexDirection: "row" as const, alignItems: "center" as const, gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 15, borderWidth: 1, borderColor: "#2C3547", backgroundColor: "#111A29" },
  linkIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#1B2637", alignItems: "center" as const, justifyContent: "center" as const },
  linkCopy: { flex: 1 },
  linkTitle: { color: "#E4E9F3", fontSize: 12, fontWeight: "700" as const },
  linkSubtitle: { color: "#8792A7", fontSize: 9, marginTop: 4 },
  offlineNote: { color: "#7F8BA0", fontSize: 10, lineHeight: 15, marginTop: 2 },
};
