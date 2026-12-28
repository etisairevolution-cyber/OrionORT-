import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ComponentRef } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import type { ChatMessage } from "@/lib/llama-runtime";
import {
  deleteOnlineConnection,
  fetchProviderModels,
  generateOnlineReply,
  getOnlineAPIKey,
  getOnlineConnections,
  ONLINE_PROVIDERS,
  saveOnlineConnection,
  type APIConnection,
  type APIModel,
  type APIProvider,
  type OnlineChatMessage,
} from "@/lib/online-api";
import { getReplyLanguageInstruction, useLanguage } from "@/lib/i18n";
import {
  CREDITS_STORAGE_KEY,
  estimateCreditCost,
  getCreditBalance,
  restoreCreditUsage,
  spendCredits,
  type CreditUsageState,
} from "@/lib/credits";
import {
  AI_MEMORY_STORAGE_KEY,
  CHAT_HISTORY_STORAGE_KEY,
  addManualMemoryNote,
  buildAIMemoryContext,
  createEmptyAIMemory,
  extractExplicitRememberNote,
  loadAIMemory,
  type AIMemoryState,
} from "@/lib/ai-memory";
import {
  deserializeChatHistoryCompact,
  restoreChatHistory,
  type ChatConversation,
} from "@/lib/chat-history";

const WELCOME_SEEN_KEY = "orionort.online-welcome-seen.v1";
type Stage = "boot" | "welcome" | "connections" | "connect" | "chat";

function idFor(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Richiesta non riuscita. Riprova.";
}

export default function OnlineModeScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useLanguage();
  const [creditUsage, setCreditUsage] = useState<CreditUsageState>(() => restoreCreditUsage(null));
  const creditUsageRef = useRef<CreditUsageState>(creditUsage);
  const [animation] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [stage, setStage] = useState<Stage>("boot");
  const [connections, setConnections] = useState<APIConnection[]>([]);
  const [provider, setProvider] = useState<APIProvider>("openai");
  const [label, setLabel] = useState("OpenAI personale");
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<APIModel[]>([]);
  const [modelId, setModelId] = useState("");
  const [selectedModelOutputLimit, setSelectedModelOutputLimit] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [saving, setSaving] = useState(false);
  const [screenError, setScreenError] = useState("");
  const [activeConnection, setActiveConnection] = useState<APIConnection | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [aiMemory, setAIMemory] = useState<AIMemoryState>(createEmptyAIMemory());
  const [localConversations, setLocalConversations] = useState<ChatConversation[]>([]);

  const providerInfo = useMemo(
    () => ONLINE_PROVIDERS.find((item) => item.id === provider) ?? ONLINE_PROVIDERS[0],
    [provider],
  );

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(CREDITS_STORAGE_KEY).then((saved) => {
      if (!active) return;
      const restored = restoreCreditUsage(saved);
      creditUsageRef.current = restored;
      setCreditUsage(restored);
    }).catch(() => undefined);
    void Promise.all([
      AsyncStorage.getItem(WELCOME_SEEN_KEY),
      getOnlineConnections(),
    ]).then(([seen, savedConnections]) => {
      if (!active) return;
      setConnections(savedConnections);
      setStage(seen === "true" ? "connections" : "welcome");
    }).catch(() => {
      if (active) setStage("welcome");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      loadAIMemory((key) => AsyncStorage.getItem(key)),
      AsyncStorage.getItem(CHAT_HISTORY_STORAGE_KEY),
    ])
      .then(([memory, rawHistory]) => {
        if (!active) return;
        setAIMemory(memory);
        if (rawHistory) {
          try {
            const restored =
              deserializeChatHistoryCompact(rawHistory) ??
              restoreChatHistory(rawHistory, null);
            setLocalConversations(restored.conversations);
          } catch {
            setLocalConversations([]);
          }
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (stage !== "welcome") return;
    animation.setValue(0);
    Animated.parallel([
      Animated.timing(animation, { toValue: 1, duration: 720, useNativeDriver: true }),
    ]).start();
  }, [animation, stage]);

  useEffect(() => {
    if (stage === "chat" && activeConnection) {
      let active = true;
      const storageKey = `orionort.online-chat.v1.${activeConnection.id}`;
      void AsyncStorage.getItem(storageKey).then((raw) => {
        if (!active || !raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setChatMessages(parsed as ChatMessage[]);
      }).catch(() => undefined);
      return () => { active = false; };
    }
    return undefined;
  }, [activeConnection, stage]);

  useEffect(() => {
    if (stage === "chat") scrollRef.current?.scrollToEnd({ animated: true });
  }, [chatMessages, stage]);

  const continueWelcome = async () => {
    await AsyncStorage.setItem(WELCOME_SEEN_KEY, "true").catch(() => undefined);
    setStage("connections");
  };

  const openNewConnection = () => {
    setScreenError("");
    setEditingId(null);
    setProvider("openai");
    setLabel("OpenAI personale");
    setBaseUrl("https://api.openai.com/v1");
    setApiKey("");
    setModels([]);
    setModelId("");
    setSelectedModelOutputLimit(null);
    setStage("connect");
  };

  const editConnection = async (connection: APIConnection) => {
    setScreenError("");
    setEditingId(connection.id);
    setProvider(connection.provider);
    setLabel(connection.label);
    setBaseUrl(connection.baseUrl ?? "");
    setApiKey((await getOnlineAPIKey(connection.id)) ?? "");
    setModels([]);
    setModelId(connection.modelId);
    setSelectedModelOutputLimit(connection.maxOutputTokens ?? null);
    setStage("connect");
  };

  const loadModels = async () => {
    setLoadingModels(true);
    setScreenError("");
    setModels([]);
    setModelId("");
    setSelectedModelOutputLimit(null);
    try {
      const result = await fetchProviderModels(provider, apiKey, baseUrl);
      if (!result.length) throw new Error("Il provider non ha restituito modelli utilizzabili con questa API.");
      setModels(result);
      setModelId(result[0].id);
      setSelectedModelOutputLimit(result[0].maxOutputTokens ?? null);
    } catch (error) {
      setScreenError(errorText(error));
    } finally {
      setLoadingModels(false);
    }
  };

  const saveConnection = async () => {
    if (saving) return;
    setSaving(true);
    setScreenError("");
    const connection: APIConnection = {
      id: editingId ?? idFor("connection"),
      provider,
      label: label.trim() || providerInfo.label,
      ...(provider === "gemini" || provider === "anthropic" ? {} : { baseUrl: baseUrl.trim() }),
      modelId,
      ...(selectedModelOutputLimit !== null ? { maxOutputTokens: selectedModelOutputLimit } : {}),
      createdAt: Date.now(),
    };
    try {
      await saveOnlineConnection(connection, apiKey);
      setConnections(await getOnlineConnections());
      setStage("connections");
    } catch (error) {
      setScreenError(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const removeConnection = (connection: APIConnection) => {
    const remove = async () => {
      await deleteOnlineConnection(connection.id);
      setConnections(await getOnlineConnections());
    };
    if (Platform.OS === "web") {
      if (window.confirm(`Rimuovere “${connection.label}” e cancellare la chiave API salvata su questo dispositivo?`)) void remove();
      return;
    }
    Alert.alert("Rimuovi API", `Rimuovere “${connection.label}” e cancellare la chiave salvata?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Rimuovi", style: "destructive", onPress: () => void remove() },
    ]);
  };

  const openChat = (connection: APIConnection) => {
    setActiveConnection(connection);
    setChatMessages([]);
    setChatInput("");
    setScreenError("");
    setStage("chat");
  };

  const sendOnlineMessage = async () => {
    const content = chatInput.trim();
    if (!content || chatBusy || !activeConnection) return;
    const userMessage: ChatMessage = { id: idFor("user"), role: "user", content };
    const nextMessages = [...chatMessages, userMessage];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatBusy(true);
    setScreenError("");
    const storageKey = `orionort.online-chat.v1.${activeConnection.id}`;
    try {
      const history: OnlineChatMessage[] = nextMessages.map(({ role, content: text }) => ({ role, content: text }));
      // "Ricordati che …": solo su richiesta esplicita diventa nota manuale,
      // e vale già per questa stessa risposta.
      let memoryForRequest = aiMemory;
      if (aiMemory.apiEnabled) {
        const explicitNote = extractExplicitRememberNote(content);
        if (explicitNote) {
          memoryForRequest = addManualMemoryNote(aiMemory, explicitNote);
          if (memoryForRequest !== aiMemory) {
            setAIMemory(memoryForRequest);
            void AsyncStorage.setItem(AI_MEMORY_STORAGE_KEY, JSON.stringify(memoryForRequest)).catch(() => undefined);
          }
        }
      }
      // Memoria API (se attiva): identità/personalità/note a ogni messaggio;
      // vecchie chat locali solo su richiamo esplicito dell'utente.
      const memoryContext = buildAIMemoryContext(memoryForRequest, content, localConversations, "", "api");
      const balanceNow = getCreditBalance(creditUsageRef.current);
      if (!balanceNow.canUse) {
        throw new Error(balanceNow.exhaustedMonth ? t("credits.exhaustedMonth") : t("credits.exhausted"));
      }
      const promptWithLanguage = `${memoryContext}\n\n${getReplyLanguageInstruction(locale)}`;
      const answer = await generateOnlineReply(activeConnection, history, promptWithLanguage);
      const creditCost = estimateCreditCost({ userText: content, assistantText: answer, channel: "api" });
      const nextCreditUsage = spendCredits(creditUsageRef.current, creditCost);
      creditUsageRef.current = nextCreditUsage;
      setCreditUsage(nextCreditUsage);
      void AsyncStorage.setItem(CREDITS_STORAGE_KEY, JSON.stringify(nextCreditUsage)).catch(() => undefined);
      const assistantMessage: ChatMessage = { id: idFor("assistant"), role: "assistant", content: answer };
      const completed = [...nextMessages, assistantMessage];
      setChatMessages(completed);
      await AsyncStorage.setItem(storageKey, JSON.stringify(completed)).catch(() => undefined);
    } catch (error) {
      setScreenError(errorText(error));
      await AsyncStorage.setItem(storageKey, JSON.stringify(nextMessages)).catch(() => undefined);
    } finally {
      setChatBusy(false);
    }
  };

  const backFromChat = () => {
    if (chatBusy) return;
    setStage("connections");
    setActiveConnection(null);
  };

  const goBack = () => {
    if (stage === "chat") backFromChat();
    else if (stage === "connect") setStage("connections");
    else router.back();
  };

  if (stage === "boot") {
    return <SafeAreaView style={styles.safeArea}><View style={styles.loading}><ActivityIndicator color="#AFA8FF" /></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={goBack} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Indietro">
            <Ionicons name="arrow-back" size={20} color="#E7EAF4" />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>ORIONORT · API PERSONALI</Text>
            <Text style={styles.headerTitle}>{stage === "chat" ? activeConnection?.label : stage === "connect" ? "Collega un’API" : "Modalità online"}</Text>
          </View>
          {stage === "connections" ? (
            <Pressable onPress={openNewConnection} style={[styles.iconButton, styles.addButton]} accessibilityRole="button" accessibilityLabel="Aggiungi API">
              <Ionicons name="add" size={23} color="#111522" />
            </Pressable>
          ) : null}
        </View>

        {stage === "welcome" ? (
          <ScrollView contentContainerStyle={styles.welcomeContent}>
            <Animated.View style={[styles.heroOrb, { opacity: animation, transform: [{ scale: animation.interpolate({ inputRange: [0, 1], outputRange: [0.78, 1] }) }] }]}>
              <View style={styles.heroOrbInner}><Ionicons name="sparkles" size={39} color="#DDD9FF" /></View>
              <View style={styles.orbitDot} />
            </Animated.View>
            <Animated.View style={{ opacity: animation, transform: [{ translateY: animation.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
              <Text style={styles.welcomeKicker}>UN NUOVO SPAZIO, LE TUE REGOLE</Text>
              <Text style={styles.welcomeTitle}>Collega l’AI che preferisci.</Text>
              <Text style={styles.welcomeDescription}>Usa le tue chiavi API, scegli tra i modelli disponibili nel tuo account e chatta senza inviare credenziali ai server OrionORT.</Text>
            </Animated.View>
            <View style={styles.infoCard}>
              <Ionicons name="lock-closed-outline" size={20} color="#62D9B0" />
              <Text style={styles.infoCopy}>La chiave resta sul dispositivo: in Android viene salvata nell’archivio sicuro del telefono. Le richieste vanno direttamente al provider scelto.</Text>
            </View>
            <View style={styles.warningCard}>
              <Ionicons name="alert-circle-outline" size={19} color="#F1C978" />
              <Text style={styles.warningCopy}>Quote, prezzi, limiti di contesto e trattamento dei dati dipendono dal tuo piano e dal provider. La modalità online richiede Internet e può comportare costi API.</Text>
            </View>
            <Pressable onPress={() => void continueWelcome()} style={styles.primaryButton} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>Configura le mie API</Text>
              <Ionicons name="arrow-forward" size={17} color="#121522" />
            </Pressable>
          </ScrollView>
        ) : null}

        {stage === "connections" ? (
          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 26, 32) }]}>
            <View style={styles.introCard}>
              <View style={styles.roundIcon}><Ionicons name="cloud-done-outline" size={20} color="#C6BEFF" /></View>
              <View style={styles.introCopy}>
                <Text style={styles.sectionTitle}>API collegate</Text>
                <Text style={styles.bodyText}>Aggiungi una connessione, carica i modelli accessibili al tuo account e scegli quale usare per ogni chat.</Text>
              </View>
            </View>
            <View style={styles.privacyCard}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#69D7B0" />
              <Text style={styles.privacyText}>{Platform.OS === "web" ? "Nel browser la chiave è salvata solo in questo profilo locale; per maggiore protezione usa l’APK Android." : "Le chiavi API sono salvate nell’archivio sicuro locale del dispositivo e non vengono inviate al backend OrionORT."}</Text>
            </View>
            {connections.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={[styles.roundIcon, styles.emptyIcon]}><Ionicons name="link-outline" size={22} color="#BDB8FF" /></View>
                <Text style={styles.emptyTitle}>Nessuna API collegata</Text>
                <Text style={styles.emptyText}>Collega un provider con la tua chiave e seleziona un modello del tuo account.</Text>
                <Pressable onPress={openNewConnection} style={styles.primaryButton} accessibilityRole="button"><Text style={styles.primaryButtonText}>Aggiungi la prima API</Text><Ionicons name="add" size={20} color="#121522" /></Pressable>
              </View>
            ) : connections.map((connection) => {
              const providerLabel = ONLINE_PROVIDERS.find((item) => item.id === connection.provider)?.label ?? connection.provider;
              return (
                <View key={connection.id} style={styles.connectionCard}>
                  <View style={styles.connectionTop}>
                    <View style={styles.roundIcon}><Ionicons name="cloud-outline" size={19} color="#C6BEFF" /></View>
                    <View style={styles.connectionCopy}>
                      <Text style={styles.connectionTitle}>{connection.label}</Text>
                      <Text style={styles.connectionSub}>{providerLabel} · {connection.modelId}</Text>
                    </View>
                    <View style={styles.connectedPill}><View style={styles.connectedDot} /><Text style={styles.connectedText}>Locale</Text></View>
                  </View>
                  <View style={styles.connectionActions}>
                    <Pressable onPress={() => openChat(connection)} style={styles.primaryButtonSmall} accessibilityRole="button"><Ionicons name="chatbubble-ellipses-outline" size={15} color="#121522" /><Text style={styles.primaryButtonText}>Chatta</Text></Pressable>
                    <Pressable onPress={() => void editConnection(connection)} style={styles.roundAction} accessibilityRole="button" accessibilityLabel={`Modifica ${connection.label}`}><Ionicons name="settings-outline" size={17} color="#C8C4FF" /></Pressable>
                    <Pressable onPress={() => removeConnection(connection)} style={styles.roundAction} accessibilityRole="button" accessibilityLabel={`Rimuovi ${connection.label}`}><Ionicons name="trash-outline" size={17} color="#E9A1A9" /></Pressable>
                  </View>
                </View>
              );
            })}
            <View style={styles.providerLimitsCard}>
              <Ionicons name="information-circle-outline" size={18} color="#F1C978" />
              <Text style={styles.warningCopy}>OrionORT non aumenta né aggira quote, limiti, contesto o tariffe del tuo provider. Controlla il piano API e il costo per token prima di inviare richieste.</Text>
            </View>
          </ScrollView>
        ) : null}

        {stage === "connect" ? (
          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 28, 32) }]} keyboardShouldPersistTaps="handled">
            <Text style={styles.formHeading}>Seleziona il provider</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.providerList}>
              {ONLINE_PROVIDERS.map((item) => (
                <Pressable key={item.id} onPress={() => { setProvider(item.id); setBaseUrl(item.defaultBaseUrl ?? ""); setModels([]); setModelId(""); setSelectedModelOutputLimit(null); setScreenError(""); }} style={[styles.providerChip, provider === item.id && styles.providerChipSelected]} accessibilityRole="radio" accessibilityState={{ selected: provider === item.id }}>
                  <Text style={[styles.providerChipText, provider === item.id && styles.providerChipTextSelected]}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>{providerInfo.label}</Text>
              <Text style={styles.bodyText}>{providerInfo.description}</Text>
              <Text style={styles.fieldLabel}>Nome della connessione</Text>
              <TextInput value={label} onChangeText={setLabel} placeholder="Es. Il mio Gemini" placeholderTextColor="#748097" style={styles.field} autoCapitalize="sentences" />
              {provider !== "gemini" && provider !== "anthropic" ? (
                <>
                  <Text style={styles.fieldLabel}>URL base HTTPS</Text>
                  <TextInput value={baseUrl} onChangeText={setBaseUrl} placeholder="https://api.example.com/v1" placeholderTextColor="#748097" style={styles.field} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
                </>
              ) : null}
              <Text style={styles.fieldLabel}>Chiave API personale</Text>
              <TextInput value={apiKey} onChangeText={setApiKey} placeholder="Incolla la chiave API" placeholderTextColor="#748097" style={styles.field} autoCapitalize="none" autoCorrect={false} secureTextEntry />
              <Text style={styles.keyHint}>La chiave viene usata solo per contattare direttamente {providerInfo.label}; non inserirla in chat o in un messaggio.</Text>
              <Pressable onPress={() => void loadModels()} disabled={loadingModels || !apiKey.trim()} style={[styles.secondaryButton, (!apiKey.trim() || loadingModels) && styles.disabledButton]} accessibilityRole="button">
                {loadingModels ? <ActivityIndicator size="small" color="#D6D2FF" /> : <Ionicons name="list-outline" size={17} color="#D6D2FF" />}
                <Text style={styles.secondaryButtonText}>{loadingModels ? "Caricamento modelli…" : "Carica i modelli disponibili"}</Text>
              </Pressable>
              {models.length > 0 ? (
                <>
                  <Text style={styles.fieldLabel}>Modello per la chat</Text>
                  <View style={styles.modelList}>
                    {models.slice(0, 100).map((model) => (
                      <Pressable key={model.id} onPress={() => { setModelId(model.id); setSelectedModelOutputLimit(model.maxOutputTokens ?? null); }} style={[styles.modelChoice, modelId === model.id && styles.modelChoiceSelected]} accessibilityRole="radio" accessibilityState={{ selected: modelId === model.id }}>
                        <View style={styles.modelCopy}><Text style={styles.modelLabel} numberOfLines={1}>{model.label}</Text><Text style={styles.modelId} numberOfLines={1}>{model.id}</Text></View>
                        <Ionicons name={modelId === model.id ? "radio-button-on" : "radio-button-off"} size={20} color={modelId === model.id ? "#BDB8FF" : "#6E7890"} />
                      </Pressable>
                    ))}
                  </View>
                  {models.length > 100 ? <Text style={styles.keyHint}>Sono mostrati i primi 100 modelli restituiti dal provider.</Text> : null}
                </>
              ) : null}
              {!!screenError ? <Text style={styles.errorText} accessibilityRole="alert">{screenError}</Text> : null}
              <View style={styles.warningCard}>
                <Ionicons name="wallet-outline" size={17} color="#F1C978" />
                <Text style={styles.warningCopy}>Il provider applica i propri limiti, prezzi e policy dati. L’elenco modelli riflette ciò che l’API restituisce, ma non garantisce disponibilità o quota.</Text>
              </View>
              {providerInfo.pricingUrl ? <Text style={styles.linkHint}>Tariffe e condizioni: {providerInfo.pricingUrl}</Text> : null}
              <Pressable onPress={() => void saveConnection()} disabled={saving || !modelId || !apiKey.trim()} style={[styles.primaryButton, (saving || !modelId || !apiKey.trim()) && styles.disabledButton]} accessibilityRole="button">
                {saving ? <ActivityIndicator size="small" color="#121522" /> : <Ionicons name="shield-checkmark-outline" size={17} color="#121522" />}
                <Text style={styles.primaryButtonText}>{saving ? "Salvataggio…" : editingId ? "Aggiorna collegamento" : "Salva API sul dispositivo"}</Text>
              </Pressable>
            </View>
          </ScrollView>
        ) : null}

        {stage === "chat" && activeConnection ? (
          <View style={styles.chatScreen}>
            <View style={styles.chatInfo}>
              <Ionicons name="cloud-outline" size={15} color="#C6BEFF" />
              <Text style={styles.chatInfoText} numberOfLines={1}>{activeConnection.modelId} · richiesta diretta al provider</Text>
            </View>
            <ScrollView ref={scrollRef} style={styles.chatScroll} contentContainerStyle={chatMessages.length ? styles.chatList : styles.chatEmptyContent} keyboardShouldPersistTaps="handled">
              {chatMessages.length ? chatMessages.map((message, index) => (
                <ChatMessageBubble key={message.id} message={message} showActions={message.role === "assistant" && !message.failed} canRegenerate={false} />
              )) : (
                <View style={styles.chatEmpty}>
                  <View style={styles.chatHeroIcon}><Ionicons name="sparkles" size={23} color="#DDD9FF" /></View>
                  <Text style={styles.chatEmptyTitle}>Chat online</Text>
                  <Text style={styles.chatEmptyText}>Le risposte arrivano dall’API selezionata. Se il modello fornisce Python, il blocco di codice nella risposta include il pulsante Copia codice.</Text>
                </View>
              )}
              {chatBusy ? <View style={styles.thinkingRow}><ActivityIndicator size="small" color="#BDB8FF" /><Text style={styles.thinkingText}>Attendo la risposta del provider…</Text></View> : null}
            </ScrollView>
            {screenError ? <Text style={styles.chatError}>{screenError}</Text> : null}
            <View style={[styles.composerArea, { paddingBottom: Math.max(insets.bottom, 10) }]}>
              <View style={styles.composer}>
                <TextInput value={chatInput} onChangeText={setChatInput} placeholder="Scrivi un messaggio…" placeholderTextColor="#758097" style={styles.chatInput} multiline editable={!chatBusy} onSubmitEditing={() => void sendOnlineMessage()} />
                <Pressable onPress={() => void sendOnlineMessage()} disabled={chatBusy || !chatInput.trim()} style={[styles.sendButton, (chatBusy || !chatInput.trim()) && styles.disabledSend]} accessibilityRole="button" accessibilityLabel="Invia messaggio all’API">
                  {chatBusy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="arrow-up" size={20} color="#FFFFFF" />}
                </Pressable>
              </View>
              <Text style={styles.chatFooter}>Uso online: possono applicarsi costi e limiti del provider.</Text>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = {
  safeArea: { flex: 1 as const, backgroundColor: "#080D18" },
  screen: { flex: 1 as const, backgroundColor: "#080D18" },
  loading: { flex: 1 as const, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#080D18" },
  header: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14, gap: 11, borderBottomWidth: 1, borderBottomColor: "#1A2434" },
  iconButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const, borderWidth: 1, borderColor: "#2D3850" },
  addButton: { backgroundColor: "#C8C1FF", borderColor: "#D8D3FF" },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#8F98AC", fontSize: 9, fontWeight: "700" as const, letterSpacing: 1.35 },
  headerTitle: { color: "#F1F3F8", fontSize: 19, fontWeight: "700" as const, marginTop: 2 },
  content: { paddingHorizontal: 18, paddingTop: 16, gap: 13 },
  welcomeContent: { flexGrow: 1, justifyContent: "center" as const, paddingHorizontal: 23, paddingVertical: 25 },
  heroOrb: { alignSelf: "center" as const, width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: "#454077", backgroundColor: "#15162B", alignItems: "center" as const, justifyContent: "center" as const, marginBottom: 28 },
  heroOrbInner: { width: 86, height: 86, borderRadius: 43, borderWidth: 1, borderColor: "#6760A1", backgroundColor: "#272445", alignItems: "center" as const, justifyContent: "center" as const },
  orbitDot: { position: "absolute" as const, width: 12, height: 12, borderRadius: 6, right: 14, top: 20, backgroundColor: "#A9A0FF", borderWidth: 2, borderColor: "#15162B" },
  welcomeKicker: { color: "#B8B1FF", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1.8, textAlign: "center" as const },
  welcomeTitle: { color: "#F3F4FC", fontSize: 28, lineHeight: 35, fontWeight: "800" as const, textAlign: "center" as const, marginTop: 11 },
  welcomeDescription: { color: "#A5ADC0", fontSize: 13, lineHeight: 20, textAlign: "center" as const, marginTop: 9 },
  infoCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10, padding: 14, borderRadius: 18, backgroundColor: "#13231F", borderWidth: 1, borderColor: "#29483C", marginTop: 22 },
  infoCopy: { flex: 1, color: "#BBDACC", fontSize: 11, lineHeight: 17 },
  warningCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 9, padding: 13, borderRadius: 16, backgroundColor: "#282316", borderWidth: 1, borderColor: "#493D23", marginTop: 10 },
  warningCopy: { flex: 1, color: "#E2D2A6", fontSize: 10, lineHeight: 16 },
  primaryButton: { minHeight: 48, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, paddingHorizontal: 15, borderRadius: 99, backgroundColor: "#C8C1FF", marginTop: 16 },
  primaryButtonText: { color: "#17162A", fontSize: 12, fontWeight: "800" as const },
  introCard: { flexDirection: "row" as const, gap: 12, padding: 15, borderRadius: 20, borderWidth: 1, borderColor: "#2C3650", backgroundColor: "#111A2A" },
  roundIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#282542", borderWidth: 1, borderColor: "#454075", alignItems: "center" as const, justifyContent: "center" as const },
  introCopy: { flex: 1 },
  sectionTitle: { color: "#EDF0FA", fontSize: 14, fontWeight: "700" as const },
  bodyText: { color: "#9CA7BB", fontSize: 11, lineHeight: 17, marginTop: 5 },
  privacyCard: { flexDirection: "row" as const, gap: 8, padding: 12, borderRadius: 16, backgroundColor: "#14241F", borderWidth: 1, borderColor: "#29473A" },
  privacyText: { flex: 1, color: "#B8D9CC", fontSize: 10, lineHeight: 16 },
  emptyCard: { alignItems: "center" as const, padding: 22, borderRadius: 22, borderWidth: 1, borderColor: "#283247", backgroundColor: "#101827" },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, marginBottom: 11 },
  emptyTitle: { color: "#EDF0FA", fontSize: 16, fontWeight: "700" as const },
  emptyText: { color: "#98A3B7", fontSize: 11, lineHeight: 17, textAlign: "center" as const, marginTop: 6 },
  connectionCard: { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: "#29354B", backgroundColor: "#101827" },
  connectionTop: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  connectionCopy: { flex: 1 },
  connectionTitle: { color: "#E9ECF5", fontSize: 13, fontWeight: "700" as const },
  connectionSub: { color: "#8995A9", fontSize: 10, marginTop: 4 },
  connectedPill: { flexDirection: "row" as const, alignItems: "center" as const, gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 99, backgroundColor: "#172B26" },
  connectedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#63D9B0" },
  connectedText: { color: "#7FE0BE", fontSize: 9, fontWeight: "700" as const },
  connectionActions: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, marginTop: 13 },
  primaryButtonSmall: { minHeight: 39, flex: 1, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 6, paddingHorizontal: 10, borderRadius: 99, backgroundColor: "#C8C1FF" },
  roundAction: { width: 39, height: 39, borderRadius: 20, borderWidth: 1, borderColor: "#344056", backgroundColor: "#182235", alignItems: "center" as const, justifyContent: "center" as const },
  providerLimitsCard: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, padding: 12, borderRadius: 15, backgroundColor: "#282316" },
  formHeading: { color: "#E8ECF5", fontSize: 13, fontWeight: "700" as const },
  providerList: { gap: 8, paddingVertical: 2 },
  providerChip: { minHeight: 36, paddingHorizontal: 13, alignItems: "center" as const, justifyContent: "center" as const, borderRadius: 99, backgroundColor: "#151E2D", borderWidth: 1, borderColor: "#303B50" },
  providerChipSelected: { backgroundColor: "#272440", borderColor: "#756DB7" },
  providerChipText: { color: "#9EA8BA", fontSize: 10, fontWeight: "600" as const },
  providerChipTextSelected: { color: "#E4E0FF" },
  formCard: { padding: 15, borderRadius: 20, borderWidth: 1, borderColor: "#2B354B", backgroundColor: "#101827" },
  fieldLabel: { color: "#BAC3D3", fontSize: 10, fontWeight: "700" as const, marginTop: 14, marginBottom: 6 },
  field: { minHeight: 44, borderRadius: 13, borderWidth: 1, borderColor: "#344057", backgroundColor: "#0B1220", color: "#EDF0F8", paddingHorizontal: 12, fontSize: 12 },
  keyHint: { color: "#7F8AA0", fontSize: 9, lineHeight: 14, marginTop: 6 },
  secondaryButton: { minHeight: 43, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 99, borderWidth: 1, borderColor: "#514A80", backgroundColor: "#24213A", marginTop: 14 },
  secondaryButtonText: { color: "#D6D2FF", fontSize: 11, fontWeight: "700" as const },
  disabledButton: { opacity: 0.48 },
  modelList: { gap: 6 },
  modelChoice: { minHeight: 51, flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, borderWidth: 1, borderColor: "#303B4E", backgroundColor: "#141E2D" },
  modelChoiceSelected: { borderColor: "#776FB7", backgroundColor: "#201F36" },
  modelCopy: { flex: 1 },
  modelLabel: { color: "#E6E9F2", fontSize: 11, fontWeight: "600" as const },
  modelId: { color: "#818DA2", fontSize: 9, marginTop: 3 },
  errorText: { color: "#FF9BA6", fontSize: 11, lineHeight: 16, marginTop: 10 },
  linkHint: { color: "#929DB1", fontSize: 9, lineHeight: 14, marginTop: 9 },
  chatScreen: { flex: 1, backgroundColor: "#080D18" },
  chatInfo: { minHeight: 34, flexDirection: "row" as const, alignItems: "center" as const, gap: 7, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: "#1A2434" },
  chatInfoText: { flex: 1, color: "#A9A2E8", fontSize: 9 },
  chatScroll: { flex: 1 },
  chatList: { paddingHorizontal: 17, paddingTop: 17, paddingBottom: 20 },
  chatEmptyContent: { flexGrow: 1, justifyContent: "center" as const, paddingHorizontal: 25 },
  chatEmpty: { alignItems: "center" as const, maxWidth: 360, alignSelf: "center" as const },
  chatHeroIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#272442", borderWidth: 1, borderColor: "#494477", alignItems: "center" as const, justifyContent: "center" as const },
  chatEmptyTitle: { color: "#F0F2FA", fontSize: 20, fontWeight: "700" as const, marginTop: 14 },
  chatEmptyText: { color: "#98A3B7", fontSize: 11, lineHeight: 17, textAlign: "center" as const, marginTop: 8 },
  thinkingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingVertical: 12 },
  thinkingText: { color: "#A4ADC0", fontSize: 10 },
  chatError: { color: "#FF9BA6", fontSize: 10, lineHeight: 15, paddingHorizontal: 17, paddingTop: 4 },
  composerArea: { paddingHorizontal: 14, paddingTop: 8, backgroundColor: "#080D18" },
  composer: { minHeight: 52, flexDirection: "row" as const, alignItems: "flex-end" as const, gap: 7, paddingLeft: 13, paddingRight: 6, paddingVertical: 6, borderRadius: 28, borderWidth: 1, borderColor: "#303A50", backgroundColor: "#121B2A" },
  chatInput: { flex: 1, minHeight: 38, maxHeight: 120, paddingTop: 9, paddingBottom: 7, color: "#F2F3F8", fontSize: 14, lineHeight: 20 },
  sendButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#645BE8", alignItems: "center" as const, justifyContent: "center" as const },
  disabledSend: { backgroundColor: "#343B4D" },
  chatFooter: { color: "#69758A", fontSize: 9, textAlign: "center" as const, paddingVertical: 6 },
};
