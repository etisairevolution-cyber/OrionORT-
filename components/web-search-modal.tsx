import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/lib/i18n";
import {
  loadWebSearchConfig,
  saveWebSearchConfig,
  WEB_SEARCH_DEFAULTS,
  type WebSearchProvider,
} from "@/lib/web-search";

interface WebSearchModalProps {
  visible: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSearch: (question: string) => void;
}

export function WebSearchModal({
  visible,
  busy,
  error,
  onClose,
  onSearch,
}: WebSearchModalProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [question, setQuestion] = useState("");
  const [provider, setProvider] = useState<WebSearchProvider>("tavily");
  const [endpoint, setEndpoint] = useState(WEB_SEARCH_DEFAULTS.tavily);
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configError, setConfigError] = useState("");
  const canSearch = !!question.trim() && !busy && !saving;

  useEffect(() => {
    if (!visible) return;
    void loadWebSearchConfig().then((config) => {
      setProvider(config.provider);
      setEndpoint(config.endpoint);
      setHasApiKey(config.hasApiKey);
      setConfigError("");
    }).catch(() => setConfigError("Impossibile leggere la configurazione della ricerca."));
  }, [visible]);

  const changeProvider = (next: WebSearchProvider) => {
    setProvider(next);
    if (next !== "custom") setEndpoint(WEB_SEARCH_DEFAULTS[next]);
  };

  const saveConfig = async () => {
    setSaving(true);
    setConfigError("");
    try {
      const config = await saveWebSearchConfig(provider, endpoint, apiKey);
      setEndpoint(config.endpoint);
      setHasApiKey(true);
      setApiKey("");
    } catch (saveError) {
      setConfigError(saveError instanceof Error ? saveError.message : "Configurazione non salvata.");
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (busy || saving) return;
    setQuestion("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={close}
          accessibilityLabel={t("web.close")}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "padding"}
          style={[styles.card, { marginBottom: Math.max(insets.bottom, 12) }]}
        >
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons name="search" size={19} color="#C5C2FF" />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>{t("web.eyebrow")}</Text>
              <Text style={styles.title}>{t("web.title")}</Text>
            </View>
            <Pressable
              onPress={close}
              disabled={busy}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel={t("settings.close")}
            >
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          <Text style={styles.helper}>{t("web.helper")}</Text>
          <Text style={styles.fieldLabel}>Provider ricerca</Text>
          <View style={styles.providerRow}>
            {(["tavily", "brave", "custom"] as WebSearchProvider[]).map((item) => (
              <Pressable
                key={item}
                onPress={() => changeProvider(item)}
                style={[styles.providerButton, provider === item && styles.providerButtonActive]}
              >
                <Text style={[styles.providerText, provider === item && styles.providerTextActive]}>{item === "tavily" ? "Tavily" : item === "brave" ? "Brave" : "Custom"}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.fieldLabel}>Endpoint HTTPS</Text>
          <TextInput
            value={endpoint}
            onChangeText={setEndpoint}
            editable={!busy && !saving && provider === "custom"}
            style={[styles.smallInput, provider !== "custom" && styles.readonlyInput]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Text style={styles.fieldLabel}>La tua chiave API</Text>
          <TextInput
            value={apiKey}
            onChangeText={setApiKey}
            placeholder={hasApiKey ? "Chiave già configurata · inseriscine una nuova per cambiarla" : "Inserisci la tua chiave API"}
            placeholderTextColor="#758097"
            style={styles.smallInput}
            editable={!busy && !saving}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <View style={styles.keyStatusRow}>
            <Ionicons name={hasApiKey ? "shield-checkmark-outline" : "key-outline"} size={14} color={hasApiKey ? "#55D6AC" : "#F2C875"} />
            <Text style={[styles.keyStatus, hasApiKey && styles.keyConfigured]}>{hasApiKey ? "Chiave API configurata e conservata in SecureStore" : "Inserisci una chiave API per usare la ricerca"}</Text>
          </View>
          {!!configError && <Text style={styles.configError}>{configError}</Text>}
          <Pressable onPress={() => void saveConfig()} disabled={saving || !apiKey.trim()} style={[styles.saveButton, (saving || !apiKey.trim()) && styles.disabled]}>
            {saving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="lock-closed-outline" size={15} color="#FFFFFF" />}
            <Text style={styles.searchText}>Salva chiave in modo sicuro</Text>
          </Pressable>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder={t("web.placeholder")}
            placeholderTextColor="#758097"
            style={styles.input}
            multiline
            maxLength={1000}
            editable={!busy}
            autoFocus
            accessibilityLabel={t("web.questionLabel")}
          />
          <View style={styles.privacyRow}>
            <Ionicons name="cloud-outline" size={14} color="#8B96AA" />
<Text style={styles.privacyText}>{t("web.privacy")}</Text>
          </View>
          {!!error && (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={17} color="#FF9BA6" />
              <View style={styles.errorCopy}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            </View>
          )}
          <View style={styles.actions}>
            <Pressable
              onPress={close}
              disabled={busy}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>{t("web.cancel")}</Text>
            </Pressable>
            <Pressable
              onPress={() => canSearch && onSearch(question)}
              disabled={!canSearch}
              style={({ pressed }) => [
                styles.searchButton,
                !canSearch && styles.disabled,
                pressed && canSearch && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t("web.searchLabel")}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="search" size={17} color="#FFFFFF" />
              )}
              <Text style={styles.searchText}>
                {busy ? t("web.searching") : t("web.search")}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = {
  root: {
    flex: 1 as const,
    justifyContent: "center" as const,
    paddingHorizontal: 18,
  },
  backdrop: {
    position: "absolute" as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(1, 5, 13, 0.76)",
  },
  card: {
    width: "100%" as const,
    maxWidth: 500,
    alignSelf: "center" as const,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#303A51",
    backgroundColor: "#101827",
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 11,
    marginBottom: 13,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#252348",
    borderWidth: 1,
    borderColor: "#454273",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  headerCopy: { flex: 1 },
  eyebrow: {
    color: "#A6A5F4",
    fontSize: 9,
    fontWeight: "700" as const,
    letterSpacing: 1.5,
  },
  title: {
    color: "#F0F3FA",
    fontSize: 19,
    fontWeight: "700" as const,
    marginTop: 3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  helper: { color: "#AEB8CA", fontSize: 12, lineHeight: 18, marginBottom: 13 },
  fieldLabel: { color: "#8F9AB0", fontSize: 10, fontWeight: "700" as const, marginTop: 8, marginBottom: 5 },
  providerRow: { flexDirection: "row" as const, gap: 7 },
  providerButton: { flex: 1, minHeight: 35, borderRadius: 10, borderWidth: 1, borderColor: "#344158", backgroundColor: "#0B1320", alignItems: "center" as const, justifyContent: "center" as const },
  providerButtonActive: { borderColor: "#756CF1", backgroundColor: "#292651" },
  providerText: { color: "#8C98AC", fontSize: 11, fontWeight: "700" as const },
  providerTextActive: { color: "#F0EEFF" },
  smallInput: { minHeight: 40, paddingHorizontal: 11, borderRadius: 11, borderWidth: 1, borderColor: "#344158", backgroundColor: "#0B1320", color: "#F1F3F8", fontSize: 11 },
  readonlyInput: { opacity: 0.65 },
  keyStatusRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, marginTop: 8 },
  keyStatus: { flex: 1, color: "#F2C875", fontSize: 10, lineHeight: 14 },
  keyConfigured: { color: "#55D6AC" },
  configError: { color: "#FFB4BC", fontSize: 10, lineHeight: 14, marginTop: 7 },
  saveButton: { minHeight: 39, marginTop: 9, borderRadius: 11, backgroundColor: "#3D387E", flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 7 },
  input: {
    minHeight: 94,
    maxHeight: 150,
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#344158",
    backgroundColor: "#0B1320",
    color: "#F1F3F8",
    fontSize: 14,
    lineHeight: 21,
    textAlignVertical: "top" as const,
  },
  privacyRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 7,
    marginTop: 12,
  },
  privacyText: { flex: 1, color: "#8490A5", fontSize: 10, lineHeight: 15 },
  errorBox: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 8,
    marginTop: 11,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#69414B",
    backgroundColor: "#281A22",
  },
  errorCopy: { flex: 1 },
  errorText: { color: "#FFB4BC", fontSize: 11, lineHeight: 16 },
  profileLink: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 5,
    alignSelf: "flex-start" as const,
    marginTop: 7,
  },
  profileLinkText: { color: "#C3C0FF", fontSize: 11, fontWeight: "700" as const },
  actions: {
    flexDirection: "row" as const,
    justifyContent: "flex-end" as const,
    gap: 9,
    marginTop: 17,
  },
  cancelButton: {
    minHeight: 45,
    minWidth: 88,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "#1C2636",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  cancelText: { color: "#C7CFDD", fontSize: 13, fontWeight: "600" as const },
  searchButton: {
    minHeight: 45,
    minWidth: 112,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "#6259E8",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
  },
  searchText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" as const },
  disabled: { opacity: 0.48 },
  pressed: { opacity: 0.77 },
};
