import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const GMAIL_COMPOSE_URL =
  "https://mail.google.com/mail/?view=cm&fs=1&to=etis.ai.revolution%40gmail.com";

function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 620,
      delay,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [18, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{children}</Text>
    </View>
  );
}

function InfoCard({
  icon,
  eyebrow,
  title,
  children,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  delay: number;
}) {
  return (
    <Reveal delay={delay}>
      <View style={styles.card}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon} size={18} color="#A9A5FF" />
        </View>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.cardTitle}>{title}</Text>
        <View style={styles.cardBody}>{children}</View>
      </View>
    </Reveal>
  );
}

function ExternalSourceLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      onPress={() => void Linking.openURL(url).catch(() => undefined)}
      style={styles.sourceLink}
      accessibilityRole="link"
    >
      <Text style={styles.sourceLinkText}>{label}</Text>
      <Ionicons name="open-outline" size={16} color="#A9A5FF" />
    </Pressable>
  );
}

export default function ReferencesScreen() {
  const insets = useSafeAreaInsets();
  const [hero] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const intro = Animated.spring(hero, {
      toValue: 1,
      damping: 16,
      stiffness: 105,
      mass: 0.8,
      useNativeDriver: true,
    });
    const orbit = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ]),
    );
    intro.start();
    orbit.start();
    return () => {
      intro.stop();
      orbit.stop();
    };
  }, [hero, pulse]);

  const openGmail = () => {
    void Linking.openURL(GMAIL_COMPOSE_URL).catch(() => undefined);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 8,
            paddingBottom: Math.max(insets.bottom, 20) + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Torna alla schermata precedente"
        >
          <Ionicons name="arrow-back" size={19} color="#E9E9F4" />
          <Text style={styles.backText}>Indietro</Text>
        </Pressable>

        <Animated.View
          style={[
            styles.hero,
            {
              opacity: hero,
              transform: [
                {
                  translateY: hero.interpolate({
                    inputRange: [0, 1],
                    outputRange: [22, 0],
                  }),
                },
                {
                  scale: hero.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.logoStage}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.arcGlow,
                {
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.45, 0.95],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.96, 1.04],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Svg width={242} height={122} viewBox="0 0 242 122">
                <Path
                  d="M 18 16 C 56 118 186 118 224 16"
                  fill="none"
                  stroke="#7772FF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <Path
                  d="M 38 22 C 70 96 172 96 204 22"
                  fill="none"
                  stroke="#68C8FF"
                  strokeWidth={1}
                  strokeOpacity={0.55}
                  strokeLinecap="round"
                />
              </Svg>
            </Animated.View>
            <Image
              source={require("../assets/images/icon.png")}
              style={styles.logo}
              accessibilityLabel="Logo OrionORT"
            />
          </View>
          <Text style={styles.brand}>ORIONORT</Text>
          <Text style={styles.heroTitle}>Riferimenti & modelli</Text>
          <Text style={styles.heroSubtitle}>
            Un progetto di intelligenza artificiale da esplorare, capire e usare
            con consapevolezza.
          </Text>
          <View style={styles.heroRule} />
        </Animated.View>

        <InfoCard
          icon="sparkles-outline"
          eyebrow="L’APPLICAZIONE"
          title="OrionORT, AI sul tuo dispositivo"
          delay={120}
        >
          <Text style={styles.paragraph}>
            OrionORT è un’app di chat che permette di scegliere tra tre modelli
            locali: <Text style={styles.strong}>Llama 3.2 1B Instruct</Text> di
            Meta, <Text style={styles.strong}>ORIONORT-lite</Text> e il modello
            Qwen3 presentato nell’app con il nome{" "}
            <Text style={styles.strong}>ORIONORT-Nova</Text>. Sono disponibili
            la cronologia delle conversazioni, la dettatura vocale e la
            personalizzazione dei colori.
          </Text>
          <Text style={styles.paragraph}>
            Nell’app Android i modelli vengono scaricati separatamente ed
            elaborati sul dispositivo; dopo il download possono essere usati
            offline. I file GGUF non sono inclusi nell’APK. La Preview Web non
            esegue i modelli GGUF e non rappresenta un’inferenza reale.
          </Text>
          <View style={styles.tagRow}>
            <Tag>Chat locale</Tag>
            <Tag>Tre modelli selezionabili</Tag>
            <Tag>Progetto in sviluppo</Tag>
          </View>
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · FASCIA 4B"
          title="Qwen3-4B-Instruct-2507 Q4_K_M"
          delay={180}
        >
          <Text style={styles.paragraph}>
            <Text style={styles.strong}>ORIONORT-Nova</Text> è il nome
            descrittivo scelto per questo modello nell’app: il nome del modello
            di base è <Text style={styles.strong}>Qwen3-4B-Instruct-2507</Text>.
            Il file GGUF fornito per OrionORT è una versione quantizzata Q4_K_M,
            distribuita come download separato.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4.022.468.096</Text>
              <Text style={styles.statLabel}>parametri del file</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>2,33 GiB</Text>
              <Text style={styles.statLabel}>dimensione GGUF</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>262.144</Text>
              <Text style={styles.statLabel}>contesto nativo dichiarato</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            La scheda upstream descrive un modello linguistico causale Instruct,
            addestrato in pretraining e post-training. Riporta circa 4,0
            miliardi di parametri complessivi e 3,6 miliardi esclusi gli
            embedding, 36 layer, dimensione degli embedding 2.560 e attenzione
            GQA con 32 teste Q e 8 teste KV. La scheda indica BF16 per il
            modello base e specifica che la versione 2507 opera in modalità
            non-thinking.
          </Text>
          <Text style={styles.paragraph}>
            Il GGUF originale è versione 3 e contiene 398 tensori. Il metadato
            <Text style={styles.code}> general.file_type=15</Text> corrisponde a
            Q4_K_M nella definizione di{" "}
            <Text style={styles.strong}>llama.cpp</Text>. Il file misura
            esattamente 2.497.280.736 byte e il suo SHA-256 è
            <Text style={styles.code}>
              {" "}
              2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e
            </Text>
            .
          </Text>
          <Text style={styles.paragraph}>
            Qwen dichiara un contesto nativo fino a 262.144 token; nell’app il
            limite è prudenzialmente{" "}
            <Text style={styles.strong}>4.096 token</Text>
            per contenere l’uso di memoria sul telefono. Non significa che il
            contesto massimo ufficiale sia disponibile nell’integrazione mobile.
            La quantizzazione riduce la precisione dei pesi rispetto alla
            versione originale BF16 e non equivale a una nuova valutazione del
            modello.
          </Text>
          <Text style={styles.paragraph}>
            La scheda Qwen riporta miglioramenti in instruction following,
            ragionamento, comprensione, matematica, scienze, programmazione, uso
            di strumenti e contesti lunghi; sono dichiarazioni del progetto
            upstream, non risultati di test indipendenti eseguiti da OrionORT.
            Il modello da solo non naviga sul web né consulta servizi esterni.
          </Text>
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>
              Il file ricevuto è mantenuto byte per byte: OrionORT non ha
              modificato i pesi né eseguito fine-tuning. ORIONORT-Nova non è un
              prodotto ufficiale o approvato da Qwen, UTTER o EuroLLM; a tali
              autori non è attribuita responsabilità per l’app o i suoi output.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Licenza del modello: <Text style={styles.strong}>Apache 2.0</Text>.
            Il testo upstream integrale e il copyright
            <Text style={styles.strong}> Copyright 2024 Alibaba Cloud</Text>
            sono inclusi in Informazioni sul modello AI, nella documentazione e
            nel NOTICE Android generato. Dopo il download, il modello è
            utilizzabile offline; i pesi non sono inclusi nell’APK.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3</Tag>
            <Tag>Q4_K_M</Tag>
            <Tag>Apache 2.0</Tag>
            <Tag>Contesto app · 4096</Tag>
          </View>
          <ExternalSourceLink
            label="Scheda ufficiale Qwen3-4B-Instruct-2507"
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507"
          />
          <ExternalSourceLink
            label="LICENSE upstream completo · Apache 2.0"
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE"
          />
          <ExternalSourceLink
            label="Definizione Q4_K_M in llama.cpp"
            url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="IL MODELLO"
          title="ORIONORT-lite: un piccolo modello linguistico italiano"
          delay={220}
        >
          <Text style={styles.paragraph}>
            <Text style={styles.strong}>ORIONORT-lite</Text> è un progetto
            sperimentale di intelligenza artificiale progettato per generare
            testo. La versione attuale, chiamata{" "}
            <Text style={styles.strong}>30M</Text>, ha circa 30 milioni di
            parametri: è quindi molto più compatta dei grandi assistenti online
            e può essere studiata o integrata in un’app, usando il programma
            adatto a eseguire il modello.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>29.994.281</Text>
              <Text style={styles.statLabel}>parametri</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>65.798</Text>
              <Text style={styles.statLabel}>voci italiane</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>3.000</Text>
              <Text style={styles.statLabel}>passi di fine-tuning</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            Il modello fornito per l’app è in formato{" "}
            <Text style={styles.strong}>GGUF</Text>. Nei metadati dichiara
            architettura GPT-2, precisione FP32 e contesto di 512 token. È un
            file di pesi, non un’app autonoma.
          </Text>
        </InfoCard>

        <InfoCard
          icon="book-outline"
          eyebrow="DATI E ADATTAMENTO"
          title="Dalle voci del dizionario agli esempi"
          delay={320}
        >
          <Text style={styles.paragraph}>
            Il modello è stato adattato con un dizionario italiano di{" "}
            <Text style={styles.strong}>65.798 voci</Text>. Durante
            l’addestramento, le voci sono state trasformate in esempi di domanda
            e risposta, come «Definisci casa» seguito dalla definizione.
          </Text>
          <Text style={styles.paragraph}>
            Il fine-tuning è stato completato per{" "}
            <Text style={styles.strong}>3.000 passi</Text>, con learning rate{" "}
            <Text style={styles.code}>5e-5</Text> e batch size{" "}
            <Text style={styles.code}>2</Text>. La misura dell’errore sui dati
            di addestramento è migliorata, ma questo non garantisce risposte
            corrette a domande mai viste prima.
          </Text>
        </InfoCard>

        <InfoCard
          icon="flask-outline"
          eyebrow="STATO E LIMITI"
          title="Un prototipo da valutare con spirito critico"
          delay={420}
        >
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>
              ORIONORT-lite è un prototipo sperimentale, non un assistente
              pronto per l’uso quotidiano o per informazioni importanti.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            In una prova ha generato una definizione solo parzialmente coerente.
            Può essere utile per sperimentare, imparare come funzionano i
            modelli linguistici e provare un’integrazione, ma le sue risposte
            vanno controllate. Non è stata completata una valutazione
            indipendente su dati separati.
          </Text>
          <Text style={styles.paragraph}>
            Il modello, da solo, non naviga su internet, non consulta
            automaticamente banche dati e non include calcolatrice o generazione
            video. Queste funzioni richiederebbero strumenti aggiuntivi
            collegati nell’app. Non affidargli decisioni importanti senza una
            verifica competente.
          </Text>
        </InfoCard>

        <InfoCard
          icon="cube-outline"
          eyebrow="FORMATI E INTEGRAZIONE"
          title="I pesi non sono un’app pronta all’uso"
          delay={520}
        >
          <Text style={styles.paragraph}>
            Per eseguire i pesi serve un software compatibile. Sono disponibili
            una versione per <Text style={styles.strong}>PyTorch (.pt)</Text> e
            una in formato <Text style={styles.strong}>GGUF (.gguf)</Text>. In
            OrionORT, Llama 3.2 1B Instruct, ORIONORT-lite 30M e ORIONORT-Nova
            si scaricano separatamente da Aggiuntive: i file GGUF non sono
            inclusi nell’APK. La versione PyTorch resta un formato distinto e
            non viene eseguita automaticamente dall’app mobile.
          </Text>
          <View style={styles.formatRow}>
            <Tag>PyTorch · .pt</Tag>
            <Tag>GGUF · .gguf</Tag>
            <Tag>llama.cpp</Tag>
          </View>
        </InfoCard>

        <InfoCard
          icon="document-text-outline"
          eyebrow="TRASPARENZA SUI DATI"
          title="La licenza del dizionario va verificata"
          delay={620}
        >
          <Text style={styles.paragraph}>
            I metadati del dizionario indicano che deriva da Wiktionary e citano
            reader.dict. La licenza completa non è stata verificata: va
            controllata prima di ridistribuire il modello o il corpus. La
            presenza del modello nell’app non significa che i diritti sui dati
            di origine siano già stati accertati.
          </Text>
        </InfoCard>

        <Reveal delay={720}>
          <View style={styles.creatorCard}>
            <View style={styles.creatorIcon}>
              <Ionicons name="person-outline" size={20} color="#B1ADFF" />
            </View>
            <Text style={styles.eyebrow}>CREATO DA</Text>
            <Text style={styles.creatorName}>Camigliano</Text>
            <Text style={styles.paragraph}>
              Per informazioni sul progetto, domande o segnalazioni, scrivici.
            </Text>
            <Pressable
              onPress={openGmail}
              style={({ pressed }) => [
                styles.emailButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="link"
              accessibilityLabel="Scrivi un'email a etis.ai.revolution@gmail.com con Gmail"
            >
              <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emailText}>etis.ai.revolution@gmail.com</Text>
              <Ionicons name="open-outline" size={17} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.emailHint}>
              Apre Gmail per comporre un nuovo messaggio
            </Text>
          </View>
        </Reveal>

        <Text style={styles.footer}>
          OrionORT · Riferimenti & modelli · Llama 3.2 · ORIONORT-lite ·
          ORIONORT-Nova
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070914" },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 20,
    gap: 15,
  },
  backButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: { color: "#C4C5D5", fontSize: 14, fontWeight: "600" },
  hero: { alignItems: "center", paddingTop: 4, paddingBottom: 10 },
  logoStage: {
    width: 260,
    height: 196,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  arcGlow: { position: "absolute", top: 72, left: 9 },
  logo: {
    width: 124,
    height: 124,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(148, 145, 255, 0.48)",
    marginTop: 4,
  },
  brand: {
    color: "#A9A5FF",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 4,
    marginTop: -4,
  },
  heroTitle: {
    color: "#F7F7FF",
    fontSize: 29,
    lineHeight: 35,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 10,
  },
  heroSubtitle: {
    color: "#AEB2C8",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    maxWidth: 460,
    marginTop: 9,
  },
  heroRule: {
    width: 48,
    height: 3,
    borderRadius: 3,
    backgroundColor: "#736EFF",
    marginTop: 19,
  },
  card: {
    backgroundColor: "#101322",
    borderWidth: 1,
    borderColor: "#222943",
    borderRadius: 22,
    padding: 20,
    overflow: "hidden",
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#1C1D39",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  eyebrow: {
    color: "#9696C9",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
    marginBottom: 6,
  },
  cardTitle: {
    color: "#F3F4FF",
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "700",
    marginBottom: 11,
  },
  cardBody: { gap: 11 },
  paragraph: { color: "#C1C5D5", fontSize: 14, lineHeight: 22 },
  strong: { color: "#F3F2FF", fontWeight: "800" },
  code: { color: "#C6C2FF", fontFamily: "monospace", fontWeight: "700" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  formatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 1 },
  sourceLink: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#343653",
    backgroundColor: "#181A2B",
  },
  sourceLinkText: {
    flex: 1,
    color: "#CACAF2",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  tag: {
    borderWidth: 1,
    borderColor: "#343653",
    backgroundColor: "#181A2B",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagText: { color: "#CACAF2", fontSize: 11, fontWeight: "600" },
  statRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginVertical: 3,
  },
  stat: {
    flexGrow: 1,
    flexBasis: 105,
    backgroundColor: "#171A2B",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2A2D47",
    padding: 12,
  },
  statValue: { color: "#D8D5FF", fontSize: 17, fontWeight: "800" },
  statLabel: { color: "#969DB4", fontSize: 11, lineHeight: 16, marginTop: 3 },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#282317",
    borderWidth: 1,
    borderColor: "#51452C",
  },
  noticeText: {
    flex: 1,
    color: "#FFE4B0",
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  creatorCard: {
    alignItems: "center",
    backgroundColor: "#14152A",
    borderWidth: 1,
    borderColor: "#39345E",
    borderRadius: 22,
    padding: 22,
    marginTop: 2,
  },
  creatorIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#272344",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  creatorName: {
    color: "#F7F5FF",
    fontSize: 25,
    fontWeight: "800",
    marginBottom: 8,
  },
  emailButton: {
    width: "100%",
    maxWidth: 420,
    minHeight: 50,
    borderRadius: 15,
    backgroundColor: "#655CE6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  emailText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  emailHint: {
    color: "#989BB5",
    fontSize: 11,
    textAlign: "center",
    marginTop: 9,
  },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  footer: {
    color: "#777C92",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 8,
  },
});
