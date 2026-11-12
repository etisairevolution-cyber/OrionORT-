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
  TextInput,
  View,
} from "react-native";

import type { ChatSettings } from "@/lib/chat-settings";

const CONTEXT_CHOICES: ChatSettings["contextSize"][] = [1024, 2048, 4096];
const OUTPUT_CHOICES: ChatSettings["maxTokens"][] = [128, 256, 512];

interface ChatSettingsModalProps {
  visible: boolean;
  settings: ChatSettings;
  systemPrompt: string;
  onClose: () => void;
  onSave: (settings: ChatSettings) => void;
}

export function ChatSettingsModal({
  visible,
  settings,
  systemPrompt,
  onClose,
  onSave,
}: ChatSettingsModalProps) {
  const [contextSize, setContextSize] = useState<ChatSettings["contextSize"]>(settings.contextSize);
  const [maxTokens, setMaxTokens] = useState<ChatSettings["maxTokens"]>(settings.maxTokens);
  const [temperature, setTemperature] = useState(String(settings.temperature));
  const [topP, setTopP] = useState(String(settings.topP));
  const [licenseExpanded, setLicenseExpanded] = useState(false);

  const save = () => {
    const parsedTemperature = Number(temperature.replace(",", "."));
    const parsedTopP = Number(topP.replace(",", "."));
    onSave({
      contextSize,
      maxTokens,
      temperature: Number.isFinite(parsedTemperature)
        ? Math.max(0, Math.min(2, parsedTemperature))
        : settings.temperature,
      topP: Number.isFinite(parsedTopP) ? Math.max(0.1, Math.min(1, parsedTopP)) : settings.topP,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Chiudi impostazioni" />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheet}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>PERSONALIZZA</Text>
              <Text style={styles.title}>Impostazioni chat</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton} accessibilityLabel="Chiudi">
              <Ionicons name="close" size={20} color="#D6DCEE" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.sectionTitle}>Finestra di contesto</Text>
            <Text style={styles.helper}>Più contesto conserva più cronologia, ma usa più memoria.</Text>
            <View style={styles.choiceRow}>
              {CONTEXT_CHOICES.map((choice) => (
                <ChoiceButton
                  key={choice}
                  label={choice === 1024 ? "1k" : choice === 2048 ? "2k" : "4k"}
                  selected={contextSize === choice}
                  onPress={() => setContextSize(choice)}
                />
              ))}
            </View>

            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <Text style={styles.sectionTitle}>Temperatura</Text>
                <Text style={styles.helper}>Creatività · da 0 a 2</Text>
                <TextInput
                  value={temperature}
                  onChangeText={setTemperature}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                  style={styles.valueInput}
                  accessibilityLabel="Temperatura"
                />
              </View>
              <View style={styles.column}>
                <Text style={styles.sectionTitle}>Top-p</Text>
                <Text style={styles.helper}>Campionamento · da 0,1 a 1</Text>
                <TextInput
                  value={topP}
                  onChangeText={setTopP}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                  style={styles.valueInput}
                  accessibilityLabel="Top-p"
                />
              </View>
            </View>

            <Text style={styles.sectionTitle}>Lunghezza massima risposta</Text>
            <Text style={styles.helper}>Token massimi generati per ogni messaggio.</Text>
            <View style={styles.choiceRow}>
              {OUTPUT_CHOICES.map((choice) => (
                <ChoiceButton
                  key={choice}
                  label={`${choice}`}
                  selected={maxTokens === choice}
                  onPress={() => setMaxTokens(choice)}
                />
              ))}
            </View>

            <Text style={styles.sectionTitle}>Prompt di sistema</Text>
            <View style={styles.promptCard}>
              <Ionicons name="lock-closed-outline" size={15} color="#A6A5F4" />
              <Text style={styles.promptText}>{systemPrompt}</Text>
            </View>
            <Text style={styles.privacyNote}>Impostazioni e conversazioni restano su questo dispositivo.</Text>

            <Pressable
              onPress={() => setLicenseExpanded((expanded) => !expanded)}
              style={styles.licenseToggle}
              accessibilityRole="button"
              accessibilityState={{ expanded: licenseExpanded }}
            >
              <View style={styles.licenseHeading}>
                <Ionicons name="information-circle-outline" size={19} color="#A6A5F4" />
                <Text style={styles.licenseTitle}>Informazioni sul modello AI</Text>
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
                  Questa applicazione utilizza il modello Llama 3.2 (1B Instruct) di Meta.
                </Text>
                <Text style={styles.licenseBuiltWith}>Built with Llama.</Text>
                <Text style={styles.licenseSubheading}>Attribuzione e Copyright</Text>
                <Text style={styles.licenseBody}>
                  Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta
                  Platforms, Inc. All Rights Reserved.
                </Text>
                <Text style={styles.licenseSubheading}>Condizioni d&apos;uso</Text>
                <Text style={styles.licenseBody}>
                  L&apos;utilizzo del modello è soggetto ai termini della Llama 3.2 Community License
                  Agreement e alla Acceptable Use Policy di Meta. Per consultare il testo integrale
                  della licenza, visita:
                </Text>
                <Pressable
                  onPress={() => void Linking.openURL("https://llama.com").catch(() => undefined)}
                  accessibilityRole="link"
                  accessibilityLabel="Apri llama.com"
                >
                  <Text style={styles.licenseLink}>https://llama.com</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>

          <Pressable onPress={save} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
            <Text style={styles.saveText}>Salva impostazioni</Text>
            <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          </Pressable>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function ChoiceButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = {
  modalRoot: { flex: 1 as const, justifyContent: "flex-end" as const },
  backdrop: {
    ...({ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const),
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
  header: { flexDirection: "row" as const, alignItems: "center" as const, marginBottom: 14 },
  eyebrow: { color: "#8F95AC", fontSize: 10, fontWeight: "700" as const, letterSpacing: 1.6 },
  title: { color: "#F0F3FA", fontSize: 23, fontWeight: "700" as const, marginTop: 3 },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: { paddingBottom: 14 },
  sectionTitle: { color: "#E8ECF5", fontSize: 14, fontWeight: "700" as const, marginTop: 16 },
  helper: { color: "#8E98AB", fontSize: 12, lineHeight: 17, marginTop: 4 },
  choiceRow: { flexDirection: "row" as const, gap: 9, marginTop: 11 },
  choice: {
    flex: 1,
    minHeight: 43,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#151F2E",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  choiceSelected: { backgroundColor: "#34356A", borderColor: "#8283F3" },
  choiceText: { color: "#AEB6C7", fontSize: 14, fontWeight: "600" as const },
  choiceTextSelected: { color: "#FFFFFF" },
  twoColumns: { flexDirection: "row" as const, gap: 14 },
  column: { flex: 1 },
  valueInput: {
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303B4E",
    backgroundColor: "#151F2E",
    color: "#F3F5FA",
    paddingHorizontal: 13,
    marginTop: 10,
    fontSize: 15,
  },
  promptCard: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 9,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#30334F",
    backgroundColor: "#17182B",
    marginTop: 10,
  },
  promptText: { flex: 1, color: "#ADB4C8", fontSize: 12, lineHeight: 18 },
  privacyNote: { color: "#737E93", fontSize: 11, lineHeight: 16, marginTop: 12 },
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
  licenseHeading: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9 },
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
  licenseBuiltWith: { color: "#E8ECF5", fontSize: 11, fontWeight: "700" as const, marginTop: 8 },
  licenseSubheading: {
    color: "#E8ECF5",
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 12,
    marginBottom: 4,
  },
  licenseLink: { color: "#A6A5F4", fontSize: 11, fontWeight: "700" as const, marginTop: 8 },
  saveButton: {
    height: 52,
    borderRadius: 17,
    backgroundColor: "#6259E8",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 9,
    marginTop: 8,
  },
  saveText: { color: "#FFFFFF", fontWeight: "700" as const, fontSize: 15 },
  pressed: { opacity: 0.76 },
};
