import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";

import type { VoiceInputButtonProps } from "./voice-input-button.types";
import { useLanguage } from "@/lib/i18n";

export function VoiceInputButton({
  disabled,
  onStatusChange,
}: VoiceInputButtonProps) {
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={() =>
        onStatusChange(
          t("chat.voiceWebOnly"),
        )
      }
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={t("chat.voiceWebLabel")}
      accessibilityHint={t("chat.voiceWebHint")}
    >
      <Ionicons name="mic-outline" size={19} color="#727E94" />
    </Pressable>
  );
}

const styles = {
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#344158",
    backgroundColor: "#1A2434",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginRight: 7,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.74 },
};
