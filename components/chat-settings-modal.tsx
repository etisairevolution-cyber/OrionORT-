import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

interface ChatSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChatSettingsModal({
  visible,
  onClose,
}: ChatSettingsModalProps) {
  const [licenseExpanded, setLicenseExpanded] = useState(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Chiudi impostazioni"
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheet}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>LLAMA CHAT</Text>
              <Text style={styles.title}>Impostazioni</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityLabel="Chiudi"
            >
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.managedCard}>
              <Ionicons name="sparkles-outline" size={19} color="#A6A5F4" />
              <View style={styles.managedCopy}>
                <Text style={styles.sectionTitle}>
                  Configurazione automatica
                </Text>
                <Text style={styles.helper}>
                  La chat adatta il contesto e la lunghezza delle risposte alla
                  conversazione. Le impostazioni sono gestite dall’app e non
                  sono modificabili; il prompt di sistema resta interno.
                </Text>
              </View>
            </View>
            <Text style={styles.privacyNote}>
              Chat e sintesi di memoria restano salvate solo su questo
              dispositivo.
            </Text>

            <Pressable
              onPress={() => setLicenseExpanded((expanded) => !expanded)}
              style={styles.licenseToggle}
              accessibilityRole="button"
              accessibilityState={{ expanded: licenseExpanded }}
            >
              <View style={styles.licenseHeading}>
                <Ionicons
                  name="information-circle-outline"
                  size={19}
                  color="#A6A5F4"
                />
                <Text style={styles.licenseTitle}>
                  Informazioni sul modello AI
                </Text>
              </View>
              <Ionicons
                name={licenseExpanded ? "chevron-up" : "chevron-down"}
                size={17}
                color="#AEB6C7"
              />
            </Pressable>
            {licenseExpanded && (
              <View style={styles.licenseCard}>
                <Text style={styles.licenseBody}>
                  Questa applicazione utilizza il modello Llama 3.2 (1B
                  Instruct) di Meta.
                </Text>
                <Text style={styles.licenseBuiltWith}>Built with Llama.</Text>
                <Text style={styles.licenseSubheading}>
                  Attribuzione e Copyright
                </Text>
                <Text style={styles.licenseBody}>
                  Llama 3.2 is licensed under the Llama 3.2 Community License,
                  Copyright © Meta Platforms, Inc. All Rights Reserved.
                </Text>
                <Text style={styles.licenseSubheading}>
                  Condizioni d&apos;uso
                </Text>
                <Text style={styles.licenseBody}>
                  L&apos;utilizzo del modello è soggetto ai termini della Llama
                  3.2 Community License Agreement e alla Acceptable Use Policy
                  di Meta. Per consultare il testo integrale della licenza,
                  visita:
                </Text>
                <Pressable
                  onPress={() =>
                    void Linking.openURL("https://llama.com").catch(
                      () => undefined,
                    )
                  }
                  accessibilityRole="link"
                  accessibilityLabel="Apri llama.com"
                >
                  <Text style={styles.licenseLink}>https://llama.com</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeAction,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.closeActionText}>Chiudi</Text>
          </Pressable>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = {
  modalRoot: { flex: 1 as const, justifyContent: "flex-end" as const },
  backdrop: {
    ...({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    } as const),
    backgroundColor: "rgba(1, 5, 13, 0.68)",
  },
  sheet: {
    maxHeight: "91%" as const,
    backgroundColor: "#101827",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderColor: "#2A3446",
    borderWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 22,
    paddingBottom: Platform.OS === "web" ? 24 : 30,
  },
  sheetHandle: {
    alignSelf: "center" as const,
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3B4659",
    marginBottom: 17,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginBottom: 14,
  },
  eyebrow: {
    color: "#8F95AC",
    fontSize: 10,
    fontWeight: "700" as const,
    letterSpacing: 1.6,
  },
  title: {
    color: "#F0F3FA",
    fontSize: 23,
    fontWeight: "700" as const,
    marginTop: 3,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: { paddingBottom: 14 },
  managedCard: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 11,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
    marginTop: 8,
  },
  managedCopy: { flex: 1 },
  sectionTitle: { color: "#E8ECF5", fontSize: 14, fontWeight: "700" as const },
  helper: { color: "#8E98AB", fontSize: 12, lineHeight: 18, marginTop: 6 },
  privacyNote: {
    color: "#737E93",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 12,
  },
  licenseToggle: {
    minHeight: 48,
    marginTop: 18,
    paddingHorizontal: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#151F2E",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
  },
  licenseHeading: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
  },
  licenseTitle: { color: "#E8ECF5", fontSize: 12, fontWeight: "600" as const },
  licenseCard: {
    marginTop: 8,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
  },
  licenseBody: { color: "#ADB4C8", fontSize: 11, lineHeight: 17 },
  licenseBuiltWith: {
    color: "#E8ECF5",
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  licenseSubheading: {
    color: "#E8ECF5",
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 12,
    marginBottom: 4,
  },
  licenseLink: {
    color: "#A6A5F4",
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  closeAction: {
    height: 52,
    borderRadius: 17,
    backgroundColor: "#6259E8",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 8,
  },
  closeActionText: {
    color: "#FFFFFF",
    fontWeight: "700" as const,
    fontSize: 15,
  },
  pressed: { opacity: 0.76 },
};
