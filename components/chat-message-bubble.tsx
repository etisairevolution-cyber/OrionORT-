import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { splitThinkingContent } from "@/lib/chat-reasoning";
import type { ChatMessage } from "@/lib/llama-runtime";

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const [reasoningExpanded, setReasoningExpanded] = useState(true);
  const parsedContent = isUser
    ? { content: message.content }
    : splitThinkingContent(message.content);
  const content = parsedContent.content;
  const reasoning =
    message.reasoningContent?.trim() || parsedContent.reasoningContent;

  if (
    message.role === "assistant" &&
    !content &&
    !reasoning &&
    !message.failed
  ) {
    return null;
  }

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
          reasoning && styles.assistantBubbleWithReasoning,
          message.failed && styles.errorBubble,
        ]}
      >
        {reasoning ? (
          <View style={[
            styles.reasoningCard,
            content.trim() ? styles.reasoningCardWithAnswer : undefined,
          ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: reasoningExpanded }}
              onPress={() => setReasoningExpanded((expanded) => !expanded)}
              style={styles.reasoningHeader}
            >
              <Ionicons name="bulb-outline" size={15} color="#C6BFFF" />
              <Text style={styles.reasoningTitle} numberOfLines={1}>Processo di ragionamento</Text>
              <Ionicons
                name={reasoningExpanded ? "chevron-up" : "chevron-down"}
                size={16}
                color="#AFAEF2"
              />
            </Pressable>
            {reasoningExpanded && (
              <ScrollView
                style={styles.reasoningScroll}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                <Text style={styles.reasoningText}>{reasoning}</Text>
              </ScrollView>
            )}
          </View>
        ) : null}
        {content ? (
          <Text style={[styles.message, isUser && styles.userMessage]}>
            {content}
          </Text>
        ) : null}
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
  assistantBubbleWithReasoning: { flex: 1 as const, minWidth: 0 },
  errorBubble: { borderColor: "#8F4B56" },
  reasoningCard: {
    width: "100%" as const,
    alignSelf: "stretch" as const,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#211F37",
    borderColor: "#49436F",
    borderWidth: 1,
  },
  reasoningCardWithAnswer: { marginBottom: 10 },
  reasoningScroll: { maxHeight: 220, flexGrow: 0 },
  reasoningHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 7,
    minHeight: 22,
    width: "100%" as const,
  },
  reasoningTitle: {
    flex: 1,
    color: "#D6D1FF",
    fontSize: 12,
    fontWeight: "600" as const,
  },
  reasoningText: {
    color: "#D2D0E5",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  message: {
    color: "#E8ECF5",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.1,
  },
  userMessage: { color: "#FFFFFF" },
  errorCaption: { color: "#FFADB5", fontSize: 11, marginTop: 7 },
};
