import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { splitThinkingContent } from "@/lib/chat-reasoning";
import { markdownToPlainText, parseInlineMarkdown, parseMarkdownBlocks } from "@/lib/chat-markdown";
import type { ChatMessage } from "@/lib/llama-runtime";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  showActions?: boolean;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
}

export function ChatMessageBubble({
  message,
  showActions = false,
  canRegenerate = false,
  onRegenerate,
}: ChatMessageBubbleProps) {
  const isUser = message.role === "user";
  const [reasoningExpanded, setReasoningExpanded] = useState(true);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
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

  const copy = async (value: string, target: string) => {
    try {
      await Clipboard.setStringAsync(value);
      setCopyError(false);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget((current) => current === target ? null : current), 1600);
    } catch {
      setCopyError(true);
    }
  };

  const renderMarkdown = () => parseMarkdownBlocks(content).map((block, index) => {
    const key = `block-${index}`;
    if (block.type === "code") {
      const target = `code-${index}`;
      return (
        <View key={key} style={styles.codeBlock}>
          <View style={styles.codeHeader}>
            <Text style={styles.codeLanguage}>{block.language || "Codice"}</Text>
            <Pressable
              onPress={() => void copy(block.text, target)}
              style={styles.codeCopyButton}
              accessibilityRole="button"
              accessibilityLabel="Copia blocco di codice"
            >
              <Ionicons name={copiedTarget === target ? "checkmark" : "copy-outline"} size={13} color="#C6C3FF" />
              <Text style={styles.codeCopyText}>{copiedTarget === target ? "Copiato" : "Copia codice"}</Text>
            </Pressable>
          </View>
          <Text selectable style={styles.codeText}>{block.text}</Text>
        </View>
      );
    }

    if (block.type === "list") {
      return (
        <View key={key} style={styles.listBlock}>
          {block.items.map((item, itemIndex) => (
            <View key={`${key}-${itemIndex}`} style={styles.listItem}>
              <Text style={styles.listMarker}>
                {block.ordered ? `${itemIndex + 1}.` : "•"}
              </Text>
              <InlineMarkdownText text={item} style={styles.message} />
            </View>
          ))}
        </View>
      );
    }

    if (block.type === "heading") {
      return (
        <InlineMarkdownText
          key={key}
          text={block.text}
          style={[styles.message, block.level <= 2 ? styles.headingLarge : styles.headingSmall]}
        />
      );
    }

    return <InlineMarkdownText key={key} text={block.text} style={styles.message} />;
  });

  return (
    <View style={[styles.row, isUser ? styles.userRow : styles.assistantRow]}>
      {!isUser && (
        <View style={styles.assistantMark} accessibilityLabel="OrionORT">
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
          isUser
            ? <Text style={[styles.message, styles.userMessage]}>{content}</Text>
            : <View style={styles.markdownMessage}>{renderMarkdown()}</View>
        ) : null}
        {message.failed && <Text style={styles.errorCaption}>Risposta non completata</Text>}
        {showActions && !isUser && content.trim() && !message.failed ? (
          <View style={styles.messageActions}>
            <Pressable
              onPress={() => void copy(markdownToPlainText(content), "answer")}
              style={styles.messageAction}
              accessibilityRole="button"
              accessibilityLabel="Copia risposta"
            >
              <Ionicons name={copiedTarget === "answer" ? "checkmark" : "copy-outline"} size={14} color="#AFAEF2" />
              <Text style={styles.messageActionText}>{copiedTarget === "answer" ? "Copiato" : "Copia"}</Text>
            </Pressable>
            <Pressable
              onPress={onRegenerate}
              disabled={!canRegenerate}
              style={[styles.messageAction, !canRegenerate && styles.actionDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Rigenera ultima risposta"
              accessibilityState={{ disabled: !canRegenerate }}
            >
              <Ionicons name="refresh-outline" size={15} color={canRegenerate ? "#AFAEF2" : "#596276"} />
              <Text style={[styles.messageActionText, !canRegenerate && styles.actionTextDisabled]}>Rigenera</Text>
            </Pressable>
            {copyError ? <Text style={styles.copyError}>Copia non riuscita</Text> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function InlineMarkdownText({
  text,
  style,
}: {
  text: string;
  style: object | object[];
}) {
  return (
    <Text style={style as never}>
      {parseInlineMarkdown(text).map((part, index) => (
        <Text
          key={`inline-${index}`}
          style={part.style === "bold"
            ? styles.bold
            : part.style === "italic"
              ? styles.italic
              : part.style === "code"
                ? styles.inlineCode
                : undefined}
        >
          {part.text}
        </Text>
      ))}
    </Text>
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
  markdownMessage: { gap: 8 },
  headingLarge: { fontSize: 17, fontWeight: "700" as const, lineHeight: 24 },
  headingSmall: { fontSize: 15, fontWeight: "700" as const, lineHeight: 22 },
  bold: { fontWeight: "700" as const },
  italic: { fontStyle: "italic" as const },
  inlineCode: {
    color: "#DDD9FF",
    backgroundColor: "#24243A",
    fontFamily: "monospace" as const,
    fontSize: 13,
  },
  listBlock: { gap: 5, paddingLeft: 2 },
  listItem: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8 },
  listMarker: { color: "#AFAEF2", fontSize: 15, lineHeight: 22, minWidth: 15 },
  codeBlock: {
    overflow: "hidden" as const,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#343953",
    backgroundColor: "#0B1020",
  },
  codeHeader: {
    minHeight: 34,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#252B40",
    backgroundColor: "#171B2B",
  },
  codeLanguage: { color: "#919CB1", fontSize: 10, fontWeight: "600" as const },
  codeCopyButton: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5, paddingVertical: 7 },
  codeCopyText: { color: "#C6C3FF", fontSize: 10, fontWeight: "600" as const },
  codeText: {
    color: "#D8E2F4",
    fontFamily: "monospace" as const,
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
  },
  messageActions: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#283247",
  },
  messageAction: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5, minHeight: 26 },
  messageActionText: { color: "#AFAEF2", fontSize: 10, fontWeight: "600" as const },
  actionDisabled: { opacity: 0.72 },
  actionTextDisabled: { color: "#596276" },
  copyError: { color: "#FFADB5", fontSize: 9 },
  userMessage: { color: "#FFFFFF" },
  errorCaption: { color: "#FFADB5", fontSize: 11, marginTop: 7 },
};
