import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

interface AccountPromptModalProps {
  visible: boolean;
  error?: string;
  onSignIn: () => Promise<void>;
  onContinueOffline: () => void;
}

export function AccountPromptModal({
  visible,
  error,
  onSignIn,
  onContinueOffline,
}: AccountPromptModalProps) {
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSignIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="person-circle-outline" size={31} color="#C3C0FF" />
          </View>
          <Text style={styles.eyebrow}>IL TUO PROFILO ORIONORT</Text>
          <Text style={styles.title}>Accedi quando vuoi.</Text>
          <Text style={styles.description}>
            Accedi con e-mail o Google per usare la ricerca web e tenere la quota
            Jina collegata al tuo account. Puoi continuare subito con la chat
            locale: dopo il download, i modelli funzionano anche offline.
          </Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            onPress={() => void signIn()}
            disabled={busy}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryText}>Accedi con e-mail o Google</Text>
              </>
            )}
          </Pressable>
          <Pressable
            onPress={onContinueOffline}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryText}>Continua offline</Text>
          </Pressable>
          <Text style={styles.footnote}>
            L’accesso non è necessario per le chat locali.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = {
  overlay: {
    flex: 1 as const,
    justifyContent: "center" as const,
    paddingHorizontal: 22,
    backgroundColor: "rgba(3, 6, 15, 0.82)",
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#35345A",
    backgroundColor: "#111827",
    padding: 22,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#211F3D",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 17,
  },
  eyebrow: {
    color: "#A6A5F4",
    fontSize: 10,
    fontWeight: "700" as const,
    letterSpacing: 1.3,
  },
  title: {
    color: "#F2F4FA",
    fontSize: 25,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  description: {
    color: "#A7B0C0",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
  error: { color: "#FF9AA5", fontSize: 12, lineHeight: 17, marginTop: 12 },
  primaryButton: {
    height: 51,
    borderRadius: 16,
    backgroundColor: "#6259E8",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    marginTop: 20,
  },
  primaryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" as const },
  secondaryButton: {
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#384459",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 9,
  },
  secondaryText: { color: "#D8DEEA", fontSize: 13, fontWeight: "600" as const },
  footnote: { color: "#7F8AA0", fontSize: 10, textAlign: "center" as const, marginTop: 13 },
  pressed: { opacity: 0.78 },
};
