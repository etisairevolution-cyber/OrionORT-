import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import type { ChatMessage } from "@/lib/llama-runtime";

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  if (message.role === "assistant" && !message.content && !message.failed) return null;

  return (
    <View style={[styles.row, isUser ? styles.userRow : styles.assistantRow]}>
      {!isUser && (
        <View style={styles.assistantMark} accessibilityLabel="Llama">
          <Ionicons name="sparkles" size={14} color="#D7D9FF" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
          message.failed && styles.errorBubble,
        ]}
      >
        <Text style={[styles.message, isUser && styles.userMessage]}>{message.content}</Text>
        {message.failed && <Text style={styles.errorCaption}>Risposta non completata</Text>}
      </View>
    </View>
  );
}

const styles = {
  row: {
    width: "100%" as const,
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    marginBottom: 18,
  },
  userRow: { justifyContent: "flex-end" as const },
  assistantRow: { justifyContent: "flex-start" as const },
  assistantMark: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: "#262543",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginRight: 9,
    marginTop: 2,
  },
  bubble: {
    maxWidth: "86%" as const,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: "#6259E8",
    borderBottomRightRadius: 6,
  },
  assistantBubble: {
    backgroundColor: "#151D2B",
    borderColor: "#283247",
    borderWidth: 1,
    borderBottomLeftRadius: 6,
  },
  errorBubble: { borderColor: "#8F4B56" },
  message: {
    color: "#E8ECF5",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.1,
  },
  userMessage: { color: "#FFFFFF" },
  errorCaption: { color: "#FFADB5", fontSize: 11, marginTop: 7 },
};
