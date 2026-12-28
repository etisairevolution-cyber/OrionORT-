import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { ChatConversation } from "@/lib/chat-history";
import { useLanguage } from "@/lib/i18n";

interface ChatHistoryModalProps {
  visible: boolean;
  conversations: ChatConversation[];
  activeConversationId: string;
  disabled?: boolean;
  onClose: () => void;
  onSelect: (conversationId: string) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  settingsDisabled?: boolean;
  onDelete: (conversationId: string) => void;
}

function conversationPreview(conversation: ChatConversation): string {
  const latest = [...conversation.messages]
    .reverse()
    .find((message) => message.content.trim().length > 0);
  return latest?.content.replace(/\s+/g, " ").trim() ?? "";
}

function formatUpdatedAt(value: number): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleDateString("it-IT", { day: "numeric", month: "short" });
}

export function ChatHistoryModal({
  visible,
  conversations,
  activeConversationId,
  disabled = false,
  onClose,
  onSelect,
  onNewChat,
  onOpenSettings,
  settingsDisabled = false,
  onDelete,
}: ChatHistoryModalProps) {
  const { t } = useLanguage();
  const sortedConversations = [...conversations].sort(
    (left, right) => right.updatedAt - left.updatedAt,
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{t("history.eyebrow")}</Text>
            <Text style={styles.title}>{t("history.title")}</Text>
          </View>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={t("history.close")}
          >
            <Ionicons name="close" size={21} color="#D9DEEA" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        >
          {sortedConversations.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={28} color="#A6A5F4" />
              <Text style={styles.emptyTitle}>{t("history.emptyTitle")}</Text>
<Text style={styles.emptyDescription}>{t("history.emptyDesc")}</Text>
            </View>
          ) : (
            sortedConversations.map((conversation) => {
              const selected = conversation.id === activeConversationId;
              return (
                <View
                  key={conversation.id}
                  style={[styles.row, selected && styles.rowSelected]}
                >
                  <Pressable
                    onPress={() => onSelect(conversation.id)}
                    disabled={disabled}
                    style={({ pressed }) => [
                      styles.rowMain,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={t("history.openChat", { title: conversation.title })}
                    accessibilityState={{ selected, disabled }}
                  >
                    <View style={styles.rowText}>
                      <Text
                        style={styles.chatTitle}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {conversation.title}
                      </Text>
                      <Text
                        style={styles.preview}
                        numberOfLines={2}
                        ellipsizeMode="tail"
                      >
                        {conversationPreview(conversation) || t("history.noMessage")}
                      </Text>
                      <Text style={styles.date}>
                        {formatUpdatedAt(conversation.updatedAt)}
                      </Text>
                    </View>
                    {selected && <View style={styles.activeDot} />}
                  </Pressable>
                  <Pressable
                    onPress={() => onDelete(conversation.id)}
                    disabled={disabled}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={t("history.deleteChat", { title: conversation.title })}
                  >
                    <Ionicons name="trash-outline" size={17} color="#8C96AA" />
                  </Pressable>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={styles.menuActions}>
          <Pressable
            onPress={onNewChat}
            disabled={disabled}
            style={({ pressed }) => [
              styles.newChatButton,
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t("history.newChatLabel")}
          >
            <Ionicons name="create-outline" size={19} color="#11131A" />
            <Text style={styles.newChatText}>{t("history.newChat")}</Text>
          </Pressable>
          <Pressable
            onPress={onOpenSettings}
            disabled={disabled || settingsDisabled}
            style={({ pressed }) => [
              styles.settingsButton,
              (disabled || settingsDisabled) && styles.disabled,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t("history.settingsLabel")}
          >
            <Ionicons name="settings-outline" size={18} color="#D9DEEA" />
            <Text style={styles.settingsText}>{t("history.settings")}</Text>
          </Pressable>
        </View>
        <View style={styles.footer}>
          <Ionicons name="phone-portrait-outline" size={13} color="#657188" />
<Text style={styles.footerText}>{t("history.footer")}</Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = {
  screen: {
    flex: 1 as const,
    backgroundColor: "#090F1B",
    paddingHorizontal: 22,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingTop: 15,
    paddingBottom: 15,
  },
  headerCopy: { flex: 1 },
  eyebrow: {
    color: "#858CA2",
    fontSize: 9,
    fontWeight: "700" as const,
    letterSpacing: 1.8,
  },
  title: {
    color: "#F3F5FA",
    fontSize: 30,
    fontWeight: "700" as const,
    marginTop: 3,
  },
  closeButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: "#141E2E",
    borderWidth: 1,
    borderColor: "#2B3548",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  scroll: { flex: 1 as const },
  list: { flexGrow: 1, paddingTop: 8, paddingBottom: 18, gap: 7 },
  row: {
    minHeight: 88,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "#101827",
    paddingLeft: 14,
    paddingRight: 8,
  },
  rowSelected: { backgroundColor: "#151C2A", borderColor: "#343A50" },
  rowMain: {
    flex: 1,
    minHeight: 84,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingVertical: 11,
  },
  rowText: { flex: 1, paddingRight: 10 },
  chatTitle: { color: "#E8ECF4", fontSize: 16, fontWeight: "600" as const },
  preview: { color: "#949EB1", fontSize: 12, lineHeight: 17, marginTop: 4 },
  date: { color: "#69758A", fontSize: 10, marginTop: 5 },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FFD43B",
    marginHorizontal: 8,
  },
  deleteButton: {
    width: 38,
    height: 42,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  emptyState: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: 24,
  },
  emptyTitle: {
    color: "#E8ECF4",
    fontSize: 17,
    fontWeight: "600" as const,
    marginTop: 12,
  },
  emptyDescription: {
    color: "#8C96AA",
    fontSize: 12,
    textAlign: "center" as const,
    marginTop: 6,
  },
  menuActions: { flexDirection: "row" as const, gap: 9, marginTop: 12 },
  newChatButton: {
    minHeight: 54,
    flex: 1,
    borderRadius: 20,
    backgroundColor: "#FFD43B",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 11,
  },
  newChatText: { color: "#11131A", fontSize: 14, fontWeight: "700" as const },
  settingsButton: {
    minHeight: 54,
    flex: 1,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#344056",
    backgroundColor: "#182235",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
  },
  settingsText: { color: "#D9DEEA", fontSize: 13, fontWeight: "700" as const },
  disabled: { opacity: 0.4 },
  footer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
    paddingTop: 12,
  },
  footerText: { color: "#657188", fontSize: 10 },
  pressed: { opacity: 0.75 },
};
