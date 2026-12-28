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
import { useLanguage } from "@/lib/i18n";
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
  const { t, locale } = useLanguage();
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
          accessibilityLabel={t("refs.backLabel")}
        >
          <Ionicons name="arrow-back" size={19} color="#E9E9F4" />
          <Text style={styles.backText}>{t("refs.back")}</Text>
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
              accessibilityLabel={t("refs.logo")}
            />
          </View>
          <Text style={styles.brand}>ORIONORT</Text>
          <Text style={styles.heroTitle}>{t("refs.title")}</Text>
          <Text style={styles.heroSubtitle}>
            {t("refs.subtitle")}
          </Text>
          <View style={styles.heroRule} />
        </Animated.View>

        <InfoCard
          icon="sparkles-outline"
          eyebrow={t("refs.appEyebrow")}
          title={t("refs.appTitle")}
          delay={100}
        >
          <Text style={styles.paragraph}>
            OrionORT è un’app di chat che permette di scegliere fra sette
            modelli locali: <Text style={styles.strong}>Llama 3.2 1B Instruct</Text>,{" "}
            <Text style={styles.strong}>ORIONORT-lite 30M</Text>,{" "}
            <Text style={styles.strong}>ORIONORT-lite v2</Text>,{" "}
            <Text style={styles.strong}>Qwen3-4B-Instruct-2507</Text> e{" "}
            <Text style={styles.strong}>Qwen3.5-9B</Text>,{" "}
            <Text style={styles.strong}>EuroLLM-9B-Instruct</Text> e{" "}
            <Text style={styles.strong}>ORIONORT-APEX</Text>. La cronologia
            delle conversazioni, la dettatura vocale e la personalizzazione dei
            colori completano l’esperienza.
          </Text>
          <Text style={styles.paragraph}>
            Nell’app Android i modelli vengono scaricati separatamente ed
            elaborati sul dispositivo. Dopo il download verificato possono
            essere usati offline. I GGUF non sono inclusi negli asset Android o
            nell’APK. La Preview Web non esegue i modelli GGUF e non rappresenta
            un’inferenza reale.
          </Text>
          <View style={styles.tagRow}>
            <Tag>{t("refs.localChat")}</Tag>
            <Tag>{t("refs.sevenModels")}</Tag>
            <Tag>{t("refs.inDevelopment")}</Tag>
          </View>
        </InfoCard>

        <Reveal delay={140}>
          <View style={styles.categoryDivider}>
            <View style={styles.categoryDividerIcon}>
              <Ionicons name="chatbubbles-outline" size={18} color="#A9E4FF" />
            </View>
            <View style={styles.categoryDividerCopy}>
              <Text style={styles.eyebrow}>{t("refs.thirdPartyEyebrow")}</Text>
              <Text style={styles.categoryDividerTitle}>{t("refs.thirdPartyTitle")}</Text>
              <Text style={styles.categoryDividerSubtitle}>{t("refs.thirdPartySub")}</Text>
            </View>
          </View>
        </Reveal>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · META"
          title="Llama 3.2 1B Instruct"
          delay={160}
        >
          <Text style={styles.paragraph}>{t("refs.llamaIntroFull")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>1,23B</Text>
              <Text style={styles.statLabel}>{t("refs.paramsDeclared")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>128k</Text>
              <Text style={styles.statLabel}>{t("refs.upstreamContext")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>8.192</Text>
              <Text style={styles.statLabel}>{t("refs.appContext8192")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.llamaContext")}</Text>
          <Text style={styles.paragraph}>{t("refs.llamaFile")}</Text>
          <Text style={styles.paragraph}>{t("refs.llamaLicense")}</Text>
          <View style={styles.formatRow}>
            <Tag>{t("refs.textInOut")}</Tag>
            <Tag>GQA</Tag>
            <Tag>Q4_K_M</Tag>
            <Tag>{t("refs.appContext", { value: "8192" })}</Tag>
          </View>
          <ExternalSourceLink
            label={t("refs.officialCard")}
            url="https://raw.githubusercontent.com/meta-llama/llama-models/main/models/llama3_2/MODEL_CARD.md"
          />
          <ExternalSourceLink
            label={t("refs.officialAup")}
            url="https://www.llama.com/llama3_2/use-policy"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · QWEN"
          title="Qwen3-4B-Instruct-2507 Q4_K_M"
          delay={220}
        >
          <Text style={styles.paragraph}>{t("refs.qwenIntro")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4,0B</Text>
              <Text style={styles.statLabel}>{t("refs.upstreamParams")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>36</Text>
              <Text style={styles.statLabel}>{t("refs.declaredLayers")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>8.192</Text>
              <Text style={styles.statLabel}>{t("refs.appSetContext")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.qwenFile")}</Text>
          <Text style={styles.paragraph}>{t("refs.qwenContext")}</Text>
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>{t("refs.qwenNotice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.qwenLicense")}</Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3</Tag>
            <Tag>Q4_K_M</Tag>
            <Tag>Apache 2.0</Tag>
            <Tag>{t("refs.appContext", { value: "8192" })}</Tag>
          </View>
          <ExternalSourceLink
            label={t("refs.officialQwenCard", { name: "Qwen3-4B-Instruct-2507" })}
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507"
          />
          <ExternalSourceLink
            label={t("refs.fullLicenseApache")}
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE"
          />
          <ExternalSourceLink
            label={t("refs.q3Definition", { name: "Q4_K_M" })}
            url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · QWEN"
          title="Qwen3.5-9B Q3_K_M"
          delay={280}
        >
          <Text style={styles.paragraph}>{t("refs.qwen35Intro")}</Text>
          <Text style={styles.paragraph}>{t("refs.qwen35Context")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>9B</Text>
              <Text style={styles.statLabel}>{t("refs.languageParams")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>262k</Text>
              <Text style={styles.statLabel}>{t("refs.upstreamContextDeclared")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>8.192</Text>
              <Text style={styles.statLabel}>{t("refs.appSetContext")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.qwen35File")}</Text>
          <Text style={styles.paragraph}>{t("refs.qwen35Limits")}</Text>
          <View style={styles.notice}>
            <Ionicons
              name="warning-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>{t("refs.qwen35Notice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.qwen35License")}</Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3</Tag>
            <Tag>Q3_K_M</Tag>
            <Tag>{t("refs.onlyTextInApp")}</Tag>
            <Tag>{t("refs.appContext", { value: "8192" })}</Tag>
          </View>
          <ExternalSourceLink
            label={t("refs.officialQwenCard", { name: "Qwen3.5-9B" })}
            url="https://huggingface.co/Qwen/Qwen3.5-9B"
          />
          <ExternalSourceLink
            label={t("refs.qwen35LicenseLabel")}
            url="https://huggingface.co/Qwen/Qwen3.5-9B/raw/main/LICENSE"
          />
          <ExternalSourceLink
            label={t("refs.q3Definition", { name: "Q3_K_M" })}
            url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · EUROPEO · APACHE 2.0"
          title="EuroLLM-9B-Instruct Q3_K_L"
          delay={320}
        >
          <Text style={styles.paragraph}>{t("refs.euroIntro")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}><Text style={styles.statValue}>9,15B</Text><Text style={styles.statLabel}>{t("refs.euroApproxParams")}</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>42</Text><Text style={styles.statLabel}>{t("refs.layers")}</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>4.096</Text><Text style={styles.statLabel}>{t("refs.euroAppContext")}</Text></View>
          </View>
          <Text style={styles.paragraph}>{t("refs.euroFile")}</Text>
          <Text style={styles.paragraph}>{t("refs.euroLicense")}</Text>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>{t("refs.euroNotice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.euroRuntime")}</Text>
          <View style={styles.formatRow}><Tag>GGUF v3</Tag><Tag>Q3_K_L</Tag><Tag>Apache 2.0</Tag><Tag>{t("refs.appContext4096")}</Tag><Tag>{t("refs.onlyText")}</Tag></View>
          <ExternalSourceLink label={t("refs.officialEuroCard")} url="https://huggingface.co/utter-project/EuroLLM-9B-Instruct" />
          <ExternalSourceLink label={t("refs.quantRepo")} url="https://huggingface.co/QuantFactory/EuroLLM-9B-Instruct-GGUF" />
          <ExternalSourceLink label={t("refs.euroReport")} url="https://arxiv.org/abs/2506.04079" />
          <ExternalSourceLink label={t("refs.fullApache")} url="https://www.apache.org/licenses/LICENSE-2.0.txt" />
          <ExternalSourceLink label={t("refs.q3DefinitionFull")} url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h" />
        </InfoCard>

        <Reveal delay={360}>
          <View style={styles.categoryDivider}>
            <View style={[styles.categoryDividerIcon, styles.orionortDividerIcon]}>
              <Ionicons name="planet-outline" size={18} color="#D0C9FF" />
            </View>
            <View style={styles.categoryDividerCopy}>
              <Text style={styles.eyebrow}>{t("refs.projectModelsEyebrow")}</Text>
              <Text style={styles.categoryDividerTitle}>{t("refs.projectModelsTitle")}</Text>
              <Text style={styles.categoryDividerSubtitle}>Lite · Lite v2 · APEX</Text>
            </View>
          </View>
        </Reveal>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow={t("refs.prototypeEyebrow")}
          title="ORIONORT-lite: un piccolo modello linguistico italiano"
          delay={380}
        >
          <Text style={styles.paragraph}>{t("refs.liteIntro")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>29.994.281</Text>
              <Text style={styles.statLabel}>{t("refs.liteParams")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>65.798</Text>
              <Text style={styles.statLabel}>{t("refs.italianWords")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>3.000</Text>
              <Text style={styles.statLabel}>{t("refs.finetuningSteps")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.liteTraining")}</Text>
          <Text style={styles.paragraph}>{t("refs.liteLimits")}</Text>
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>{t("refs.liteNotice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.liteTools")}</Text>
          <Text style={styles.paragraph}>{t("refs.liteFile")}</Text>
          <Text style={styles.paragraph}>{t("refs.liteUse")}</Text>
          <View style={styles.formatRow}>
            <Tag>{t("refs.ggufFile")}</Tag>
            <Tag>{t("refs.pytorchFile")}</Tag>
            <Tag>{t("refs.appContext512")}</Tag>
            <Tag>{t("refs.originalModel")}</Tag>
          </View>
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · PROTOTIPO EDUCATIVO"
          title="ORIONORT-lite v2 · GPT-2 da 97M"
          delay={420}
        >
          <Text style={styles.paragraph}>{t("refs.litev2Intro")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>97,7M</Text>
              <Text style={styles.statLabel}>{t("refs.litev2TensorParams")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statLabel}>{t("refs.litev2LayersHeads")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>16.000</Text>
              <Text style={styles.statLabel}>{t("refs.litev2Vocab")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.litev2Training")}</Text>
          <Text style={styles.paragraph}>{t("refs.litev2Corpus")}</Text>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>{t("refs.litev2Notice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.litev2File")}</Text>
          <View style={styles.formatRow}>
            <Tag>{t("refs.litev2TagLayers")}</Tag>
            <Tag>{t("refs.litev2TagTokenizer")}</Tag>
            <Tag>{t("refs.litev2TagFormat")}</Tag>
            <Tag>{t("refs.appContext512")}</Tag>
          </View>
          <ExternalSourceLink
            label={t("refs.pinocchioLink")}
            url="https://www.gutenberg.org/ebooks/52484"
          />
          <ExternalSourceLink
            label={t("refs.divinaLink")}
            url="https://www.gutenberg.org/ebooks/1012"
          />
          <ExternalSourceLink
            label={t("refs.origineLink")}
            url="https://www.gutenberg.org/ebooks/47163"
          />
          <ExternalSourceLink
            label={t("refs.pagineLink")}
            url="https://www.gutenberg.org/ebooks/50806"
          />
          <ExternalSourceLink
            label={t("refs.gutenbergLicenseLink")}
            url="https://www.gutenberg.org/policy/license.html"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · PROTOTIPO SPERIMENTALE"
          title="ORIONORT-APEX · SFT step 180 · FP16"
          delay={460}
        >
          <Text style={styles.paragraph}>{t("refs.apexIntro")}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>119,6M</Text>
              <Text style={styles.statLabel}>{t("refs.apexParams")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>18</Text>
              <Text style={styles.statLabel}>{t("refs.apexBlocks")}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>2.048</Text>
              <Text style={styles.statLabel}>{t("refs.apexContextUsed")}</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>{t("refs.apexArchitecture")}</Text>
          <Text style={styles.paragraph}>{t("refs.apexFile")}</Text>
          <Text style={styles.paragraph}>{t("refs.apexTemplate")}</Text>
          <Text style={styles.paragraph}>{t("refs.apexTraining")}</Text>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>{t("refs.apexNotice")}</Text>
          </View>
          <Text style={styles.paragraph}>{t("refs.apexLicense")}</Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3 · FP16</Tag>
            <Tag>{t("refs.apexTagParams")}</Tag>
            <Tag>{t("refs.apexTagStep")}</Tag>
            <Tag>{t("refs.apexTagContext")}</Tag>
            <Tag>{t("refs.apexTagPython")}</Tag>
          </View>
          <ExternalSourceLink
            label={t("refs.apexDownloadLink")}
            url="https://github.com/etisairevolution-cyber/OrionORT-/releases/download/orionort-apex-sft180/ORIONORT-APEX-step180-FP16.gguf"
          />
          <ExternalSourceLink
            label={t("refs.apexReleaseLink")}
            url="https://github.com/etisairevolution-cyber/OrionORT-/releases/tag/orionort-apex-sft180"
          />
        </InfoCard>

        <InfoCard
          icon="color-palette-outline"
          eyebrow={t("refs.generatorsEyebrow")}
          title={t("refs.generatorsTitle")}
          delay={480}
        >
          <Text style={styles.paragraph}>{t("refs.generatorsBodyFull")}</Text>
          <View style={styles.formatRow}>
            <Tag>{t("refs.imageGenMissing")}</Tag>
            <Tag>{t("refs.videoGenMissing")}</Tag>
          </View>
        </InfoCard>

        <Reveal delay={500}>
          <View style={styles.creatorCard}>
            <View style={styles.creatorIcon}>
              <Ionicons name="person-outline" size={20} color="#B1ADFF" />
            </View>
            <Text style={styles.eyebrow}>{t("refs.createdBy")}</Text>
            <Text style={styles.creatorName}>Camigliano</Text>
            <Text style={styles.paragraph}>
              {t("refs.creatorContact")}
            </Text>
            <Pressable
              onPress={openGmail}
              style={({ pressed }) => [
                styles.emailButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="link"
              accessibilityLabel={t("refs.emailLabel")}
            >
              <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emailText}>etis.ai.revolution@gmail.com</Text>
              <Ionicons name="open-outline" size={17} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.emailHint}>
              {t("refs.emailHint")}
            </Text>
          </View>
        </Reveal>

        <Text style={styles.footer}>{t("refs.footer")}</Text>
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
  categoryDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  categoryDividerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#1B3340",
    alignItems: "center",
    justifyContent: "center",
  },
  orionortDividerIcon: { backgroundColor: "#292545" },
  categoryDividerCopy: { flex: 1 },
  categoryDividerTitle: { color: "#F3F4FF", fontSize: 17, lineHeight: 22, fontWeight: "800" },
  categoryDividerSubtitle: { color: "#9696B0", fontSize: 11, lineHeight: 16, marginTop: 2 },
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
