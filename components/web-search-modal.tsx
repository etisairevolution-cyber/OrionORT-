import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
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

interface WebSearchModalProps {
  visible: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSearch: (question: string) => void;
  onOpenProfile: () => void;
}

export function WebSearchModal({
  visible,
  busy,
  error,
  onClose,
  onSearch,
  onOpenProfile,
}: WebSearchModalProps) {
  const insets = useSafeAreaInsets();
  const [question, setQuestion] = useState("");
  const canSearch = !!question.trim() && !busy;

  const close = () => {
    if (busy) return;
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
          accessibilityLabel="Chiudi ricerca web"
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={[styles.card, { marginBottom: Math.max(insets.bottom, 12) }]}
        >
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons name="search" size={19} color="#C5C2FF" />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>RICERCA ONLINE</Text>
              <Text style={styles.title}>Cosa vuoi cercare?</Text>
            </View>
            <Pressable
              onPress={close}
              disabled={busy}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Chiudi"
            >
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          <Text style={styles.helper}>
            La domanda viene cercata esattamente come la scrivi. OrionORT
            recupera fino a 5 risultati e poi formula la risposta sul
            dispositivo.
          </Text>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Es. com’è si fa la pasta?"
            placeholderTextColor="#758097"
            style={styles.input}
            multiline
            maxLength={1000}
            editable={!busy}
            autoFocus
            accessibilityLabel="Domanda da cercare sul web"
          />
          <View style={styles.privacyRow}>
            <Ionicons name="cloud-outline" size={14} color="#8B96AA" />
            <Text style={styles.privacyText}>
              Per la ricerca serve Internet. La domanda e i risultati passano
              dal servizio Jina; la generazione della risposta resta locale.
            </Text>
          </View>
          {!!error && (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={17} color="#FF9BA6" />
              <View style={styles.errorCopy}>
                <Text style={styles.errorText}>{error}</Text>
                {/accedere|accedi/i.test(error) && (
                  <Pressable
                    onPress={onOpenProfile}
                    style={styles.profileLink}
                    accessibilityRole="link"
                    accessibilityLabel="Apri il profilo per accedere"
                  >
                    <Text style={styles.profileLinkText}>Apri il profilo</Text>
                    <Ionicons name="arrow-forward" size={13} color="#C3C0FF" />
                  </Pressable>
                )}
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
              <Text style={styles.cancelText}>Annulla</Text>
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
              accessibilityLabel="Cerca sul web e chiedi al modello locale"
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="search" size={17} color="#FFFFFF" />
              )}
              <Text style={styles.searchText}>
                {busy ? "Ricerca…" : "Cerca"}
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
