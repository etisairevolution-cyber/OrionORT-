import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatMessageBubble } from "@/components/chat-message-bubble";
import { ChatSettingsModal } from "@/components/chat-settings-modal";
import { buildPromptWithinContext } from "@/lib/chat-context";
import {
  DEFAULT_CHAT_SETTINGS,
  normalizeChatSettings,
  type ChatSettings,
} from "@/lib/chat-settings";
import type { ChatMessage, LocalModelSession } from "@/lib/llama-runtime";
import { isNativeInferenceAvailable, loadLocalModel } from "@/lib/llama-runtime";

const HISTORY_KEY = "llama-chat.history.v1";
const SETTINGS_KEY = "llama-chat.settings.v1";
const SYSTEM_PROMPT =
  "Sei Llama, un assistente AI utile, chiaro e affidabile. Rispondi in italiano, a meno che l’utente chieda un’altra lingua. Mantieni le risposte concise ma complete. Se non sei sicuro, dichiaralo e non inventare fatti. Usa la cronologia della conversazione per contestualizzare ogni richiesta.";
const SUGGESTIONS = [
  "Riassumi un testo",
  "Spiegami un concetto",
  "Aiutami a scrivere un’idea",
];

type ModelStatus = "loading" | "ready" | "error" | "unsupported";

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseStoredMessages(raw: string | null): ChatMessage[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatMessage =>
          item &&
          typeof item === "object" &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          typeof item.id === "string",
      )
      .slice(-100);
  } catch {
    return [];
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Errore imprevisto durante l’uso del modello locale.";
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const modelRef = useRef<LocalModelSession | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const settingsRef = useRef<ChatSettings>(DEFAULT_CHAT_SETTINGS);
  const hydratedRef = useRef(false);
  const bootStartedRef = useRef(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<ChatSettings>(DEFAULT_CHAT_SETTINGS);
  const [inputValue, setInputValue] = useState("");
  const [modelStatus, setModelStatus] = useState<ModelStatus>(
    isNativeInferenceAvailable() ? "loading" : "unsupported",
  );
  const [modelProgress, setModelProgress] = useState(0);
  const [modelError, setModelError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  useEffect(() => {
    if (bootStartedRef.current) return;
    bootStartedRef.current = true;
    let cancelled = false;

    const boot = async () => {
      try {
        const [savedHistory, savedSettings] = await Promise.all([
          AsyncStorage.getItem(HISTORY_KEY),
          AsyncStorage.getItem(SETTINGS_KEY),
        ]);
        if (cancelled) return;

        const restoredMessages = parseStoredMessages(savedHistory);
        let restoredSettings = DEFAULT_CHAT_SETTINGS;
        if (savedSettings) {
          try {
            restoredSettings = normalizeChatSettings(JSON.parse(savedSettings));
          } catch {
            restoredSettings = DEFAULT_CHAT_SETTINGS;
          }
        }
        messagesRef.current = restoredMessages;
        settingsRef.current = restoredSettings;
        setMessages(restoredMessages);
        setSettings(restoredSettings);
        hydratedRef.current = true;

        if (!isNativeInferenceAvailable()) {
          setModelStatus("unsupported");
          return;
        }

        setModelStatus("loading");
        setModelError("");
        setModelProgress(0);
        const session = await loadLocalModel(restoredSettings.contextSize, (progress) => {
          if (cancelled) return;
          const percent = Math.round(progress <= 1 ? progress * 100 : progress);
          setModelProgress(Math.max(0, Math.min(100, percent)));
        });
        if (cancelled) {
          await session.release();
          return;
        }
        modelRef.current = session;
        setModelStatus("ready");
        setModelProgress(100);
      } catch (error) {
        if (cancelled) return;
        setModelStatus("error");
        setModelError(errorMessage(error));
      }
    };

    void boot();
    return () => {
      cancelled = true;
      const session = modelRef.current;
      modelRef.current = null;
      if (session) void session.release().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = setTimeout(() => {
      void AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(messages)).catch(() => undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, isGenerating]);

  const replaceMessages = (next: ChatMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  };

  const reloadModel = async (contextSize: number) => {
    if (!isNativeInferenceAvailable()) return;
    const previousSession = modelRef.current;
    modelRef.current = null;
    if (previousSession) {
      try {
        await previousSession.release();
      } catch {
        // Continue: a fresh context is still preferable to reusing stale settings.
      }
    }

    setModelStatus("loading");
    setModelError("");
    setModelProgress(0);
    try {
      const session = await loadLocalModel(contextSize, (progress) => {
        const percent = Math.round(progress <= 1 ? progress * 100 : progress);
        setModelProgress(Math.max(0, Math.min(100, percent)));
      });
      modelRef.current = session;
      setModelStatus("ready");
      setModelProgress(100);
    } catch (error) {
      setModelStatus("error");
      setModelError(errorMessage(error));
    }
  };

  const sendMessage = async (text = inputValue) => {
    const content = text.trim();
    const session = modelRef.current;
    if (!content || isGenerating) return;
    if (!session && modelStatus !== "unsupported") return;

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: "user",
      content,
    };
    const assistantId = createMessageId();
    const beforeMessages = messagesRef.current;
    if (!session) {
      const previewNotice: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content:
          "Anteprima Web: il modello GGUF non viene eseguito nel browser, quindi questa non è una risposta generata. Nell’APK Android il messaggio verrà elaborato localmente.",
      };
      replaceMessages([...beforeMessages, userMessage, previewNotice]);
      setInputValue("");
      return;
    }

    const pendingMessages = [
      ...beforeMessages,
      userMessage,
      { id: assistantId, role: "assistant" as const, content: "" },
    ];
    replaceMessages(pendingMessages);
    setInputValue("");
    setIsGenerating(true);

    let streamedText = "";
    try {
      const currentSettings = settingsRef.current;
      const prompt = await buildPromptWithinContext(
        session,
        beforeMessages,
        userMessage,
        SYSTEM_PROMPT,
        currentSettings.contextSize,
        currentSettings.maxTokens,
      );
      const response = await session.complete(
        prompt,
        {
          maxTokens: currentSettings.maxTokens,
          temperature: currentSettings.temperature,
          topP: currentSettings.topP,
        },
        (token) => {
          streamedText += token;
          const next = messagesRef.current.map((message) =>
            message.id === assistantId ? { ...message, content: streamedText } : message,
          );
          replaceMessages(next);
        },
      );
      const finalText = response.trim() || streamedText.trim();
      const next = messagesRef.current.map((message) =>
        message.id === assistantId
          ? { ...message, content: finalText || "Non è stata generata una risposta." }
          : message,
      );
      replaceMessages(next);
    } catch (error) {
      const message = `Non riesco a completare la risposta. ${errorMessage(error)}`;
      const next = messagesRef.current.map((item) =>
        item.id === assistantId ? { ...item, content: message, failed: true } : item,
      );
      replaceMessages(next);
    } finally {
      setIsGenerating(false);
    }
  };

  const stopGeneration = async () => {
    try {
      await modelRef.current?.stop();
    } catch {
      // The active completion may already have ended.
    }
  };

  const saveSettings = (nextSettings: ChatSettings) => {
    const oldContextSize = settingsRef.current.contextSize;
    settingsRef.current = nextSettings;
    setSettings(nextSettings);
    setSettingsVisible(false);
    void AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings)).catch(() => undefined);
    if (nextSettings.contextSize !== oldContextSize) {
      void reloadModel(nextSettings.contextSize);
    }
  };

  const clearConversation = () => {
    replaceMessages([]);
    void AsyncStorage.removeItem(HISTORY_KEY).catch(() => undefined);
  };

  const confirmNewChat = () => {
    if (messages.length === 0 || isGenerating) return;
    if (Platform.OS === "web") {
      if (window.confirm("Vuoi cancellare la cronologia salvata su questo dispositivo?")) {
        clearConversation();
      }
      return;
    }
    Alert.alert(
      "Nuova chat",
      "Vuoi cancellare la cronologia salvata su questo dispositivo?",
      [
        { text: "Annulla", style: "cancel" },
        { text: "Cancella", style: "destructive", onPress: clearConversation },
      ],
    );
  };

  const statusText =
    modelStatus === "ready"
      ? "Pronto · inferenza sul dispositivo"
      : modelStatus === "loading"
        ? modelProgress > 0
          ? `Caricamento modello · ${modelProgress}%`
          : "Preparazione del modello incluso…"
        : modelStatus === "unsupported"
          ? "Anteprima Web · installa l’APK Android"
          : "Modello non avviato";
  const statusColor =
    modelStatus === "ready"
      ? "#45D5A1"
      : modelStatus === "error"
        ? "#FF8290"
        : modelStatus === "unsupported"
          ? "#F6C66A"
          : "#A6A5F4";
  const canSendMessage = modelStatus === "ready" || modelStatus === "unsupported";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Ionicons name="chatbubbles" size={20} color="#E4E2FF" />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandTitle}>Llama Chat</Text>
            <Text style={styles.brandSubtitle}>Built with Llama · 3.2 1B Instruct</Text>
          </View>
          <Pressable
            onPress={() => setSettingsVisible(true)}
            disabled={isGenerating || modelStatus === "loading"}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
            accessibilityLabel="Apri impostazioni chat"
          >
            <Ionicons name="settings-outline" size={20} color="#D7DCEC" />
          </Pressable>
          <Pressable
            onPress={confirmNewChat}
            disabled={messages.length === 0 || isGenerating}
            style={({ pressed }) => [
              styles.headerButton,
              (messages.length === 0 || isGenerating) && styles.headerButtonDisabled,
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Nuova chat"
          >
            <Ionicons name="add" size={23} color="#D7DCEC" />
          </Pressable>
        </View>

        <View style={styles.statusWrap}>
          <View
            style={[
              styles.statusBanner,
              modelStatus === "error" && styles.errorStatusBanner,
              modelStatus === "unsupported" && styles.unsupportedStatusBanner,
            ]}
          >
            {modelStatus === "loading" ? (
              <ActivityIndicator size="small" color={statusColor} />
            ) : (
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            )}
            <Text style={[styles.statusText, { color: statusColor }]} numberOfLines={1}>
              {statusText}
            </Text>
            {modelStatus === "error" && (
              <Pressable onPress={() => void reloadModel(settingsRef.current.contextSize)}>
                <Text style={styles.retryText}>Riprova</Text>
              </Pressable>
            )}
          </View>
          {modelStatus === "error" && !!modelError && (
            <Text style={styles.errorDetail} numberOfLines={2}>
              {modelError}
            </Text>
          )}
          {modelStatus === "unsupported" && (
            <Text style={styles.errorDetail}>
              Puoi provare la chat qui; le risposte reali con il modello GGUF sono disponibili solo nell’APK Android.
            </Text>
          )}
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messagesScroll}
          contentContainerStyle={messages.length === 0 ? styles.emptyContent : styles.messagesContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.heroMark}>
                <Ionicons name="sparkles" size={26} color="#DDDBFF" />
              </View>
              <Text style={styles.heroTitle}>Ciao, sono Llama.</Text>
              <Text style={styles.heroDescription}>
                Una chat AI privata, con il modello sul tuo telefono. Scrivi quello che vuoi fare.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((suggestion, index) => (
                  <Pressable
                    key={suggestion}
                    onPress={() => setInputValue(suggestion)}
                    style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}
                  >
                    <Ionicons
                      name={index === 0 ? "document-text-outline" : index === 1 ? "bulb-outline" : "create-outline"}
                      size={16}
                      color="#AFAEF2"
                    />
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                    <Ionicons name="arrow-up-outline" size={15} color="#737D94" />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.messageList}>
              {messages.map((message) => (
                <ChatMessageBubble key={message.id} message={message} />
              ))}
              {isGenerating && (
                <View style={styles.typingRow}>
                  <View style={styles.assistantMark}>
                    <Ionicons name="sparkles" size={14} color="#D7D9FF" />
                  </View>
                  <View style={styles.typingBubble}>
                    <ActivityIndicator size="small" color="#A6A5F4" />
                    <Text style={styles.typingText}>
                      {messages[messages.length - 1]?.content ? "Sto continuando…" : "Sto pensando…"}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        <View style={[styles.composerArea, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={styles.composer}>
            <TextInput
              value={inputValue}
              onChangeText={setInputValue}
              placeholder={modelStatus === "unsupported" ? "Scrivi per provare l’anteprima…" : "Scrivi un messaggio…"}
              placeholderTextColor="#758097"
              style={styles.input}
              multiline
              maxLength={12000}
              editable={!isGenerating}
              returnKeyType="send"
              blurOnSubmit
              onSubmitEditing={() => void sendMessage()}
              accessibilityLabel="Messaggio"
            />
            <Pressable
              onPress={() => (isGenerating ? void stopGeneration() : void sendMessage())}
              disabled={!isGenerating && (!canSendMessage || !inputValue.trim())}
              style={({ pressed }) => [
                styles.sendButton,
                !isGenerating && (!canSendMessage || !inputValue.trim()) && styles.sendButtonDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityLabel={isGenerating ? "Ferma la risposta" : "Invia messaggio"}
            >
              <Ionicons name={isGenerating ? "stop" : "arrow-up"} size={20} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={styles.footerRow}>
            <Ionicons name="phone-portrait-outline" size={12} color="#69758A" />
            <Text style={styles.footerText}>Offline per progettazione · cronologia solo su questo dispositivo</Text>
            <Pressable
              onPress={() => setSettingsVisible(true)}
              disabled={isGenerating || modelStatus === "loading"}
              style={styles.footerSettings}
            >
              <Text style={styles.footerSettingsText}>Impostazioni</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      {settingsVisible && (
        <ChatSettingsModal
        visible={settingsVisible}
        settings={settings}
        systemPrompt={SYSTEM_PROMPT}
        onClose={() => setSettingsVisible(false)}
        onSave={saveSettings}
      />
      )}
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#090F1B" },
  screen: { flex: 1 as const, backgroundColor: "#090F1B" },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 18,
    paddingTop: 7,
    paddingBottom: 13,
    gap: 9,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#353163",
    borderWidth: 1,
    borderColor: "#5956A6",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  brandCopy: { flex: 1 },
  brandTitle: { color: "#F1F3F8", fontSize: 18, fontWeight: "700" as const, letterSpacing: 0.1 },
  brandSubtitle: { color: "#929BB0", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.1, marginTop: 2 },
  headerButton: {
    width: 39,
    height: 39,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#273347",
    backgroundColor: "#111A28",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  headerButtonDisabled: { opacity: 0.35 },
  statusWrap: { paddingHorizontal: 18, paddingBottom: 8 },
  statusBanner: {
    minHeight: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#243346",
    backgroundColor: "#111B29",
    paddingHorizontal: 11,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  errorStatusBanner: { borderColor: "#57333D", backgroundColor: "#24171F" },
  unsupportedStatusBanner: { borderColor: "#59472A", backgroundColor: "#211D16" },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 12, fontWeight: "600" as const },
  retryText: { color: "#FFB7BE", fontSize: 12, fontWeight: "700" as const, paddingVertical: 7 },
  errorDetail: { color: "#9BA6B9", fontSize: 11, lineHeight: 16, paddingHorizontal: 3, paddingTop: 6 },
  messagesScroll: { flex: 1 as const },
  emptyContent: { flexGrow: 1, justifyContent: "center" as const, paddingHorizontal: 23, paddingVertical: 30 },
  messagesContent: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18 },
  emptyState: { alignItems: "center" as const, width: "100%" as const, maxWidth: 440, alignSelf: "center" as const },
  heroMark: {
    width: 58,
    height: 58,
    borderRadius: 21,
    backgroundColor: "#252348",
    borderWidth: 1,
    borderColor: "#4A477C",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 19,
  },
  heroTitle: { color: "#F1F3F9", fontSize: 26, lineHeight: 33, fontWeight: "700" as const, letterSpacing: -0.4 },
  heroDescription: { color: "#929DB2", fontSize: 14, lineHeight: 21, textAlign: "center" as const, marginTop: 8, maxWidth: 320 },
  suggestions: { width: "100%" as const, gap: 9, marginTop: 28 },
  suggestion: {
    minHeight: 49,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#263247",
    backgroundColor: "#111A28",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 11,
  },
  suggestionText: { color: "#C9D1E1", flex: 1, fontSize: 13, fontWeight: "500" as const },
  messageList: { width: "100%" as const, maxWidth: 720, alignSelf: "center" as const },
  assistantMark: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: "#262543",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  typingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 9, marginBottom: 18 },
  typingBubble: {
    minHeight: 40,
    minWidth: 142,
    paddingHorizontal: 13,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#283247",
    backgroundColor: "#151D2B",
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
  },
  typingText: { color: "#A7B1C3", fontSize: 12 },
  composerArea: { paddingTop: 10, paddingHorizontal: 15, backgroundColor: "#090F1B" },
  composer: {
    flexDirection: "row" as const,
    alignItems: "flex-end" as const,
    minHeight: 54,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#2A3448",
    backgroundColor: "#121A28",
    paddingLeft: 15,
    paddingRight: 7,
    paddingTop: 6,
    paddingBottom: 6,
  },
  input: { flex: 1, maxHeight: 120, minHeight: 38, paddingTop: 9, paddingBottom: 7, color: "#F1F3F8", fontSize: 15, lineHeight: 21 },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#6259E8",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginLeft: 8,
  },
  sendButtonDisabled: { backgroundColor: "#32384A" },
  footerRow: { minHeight: 25, flexDirection: "row" as const, alignItems: "center" as const, gap: 5, paddingTop: 7, paddingHorizontal: 2 },
  footerText: { flex: 1, color: "#68758A", fontSize: 10 },
  footerSettings: { paddingVertical: 4, paddingLeft: 4 },
  footerSettingsText: { color: "#979DB6", fontSize: 10, fontWeight: "600" as const },
  pressed: { opacity: 0.74 },
};
