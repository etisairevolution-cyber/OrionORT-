import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";

import type { VoiceInputButtonProps } from "./voice-input-button.types";

export function VoiceInputButton({
  disabled,
  onStatusChange,
}: VoiceInputButtonProps) {
  return (
    <Pressable
      onPress={() =>
        onStatusChange(
          "La trascrizione vocale offline è disponibile nell’app Android.",
        )
      }
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Dettatura disponibile nell’app Android"
      accessibilityHint="La Preview Web non simula la registrazione o la trascrizione locale."
    >
      <Ionicons name="mic-outline" size={19} color="#727E94" />
    </Pressable>
  );
}

const styles = {
  button: {
    width: 40,
    height: 40,
    borderRadius: 14,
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
