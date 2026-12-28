import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "@/lib/i18n";
import { localizeErrorMessage, localizeSentinel } from "@/lib/localized-errors";
import { requestRecordingPermissionsAsync, useAudioStream } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Pressable } from "react-native";

import {
  concatenatePcm16Chunks,
  resampleMonoPcm16,
  WHISPER_SAMPLE_RATE,
} from "@/lib/voice-audio";
import { transcribeVoicePcm16 } from "@/lib/voice-runtime.android";

import type { VoiceInputButtonProps } from "./voice-input-button.types";

type VoicePhase = "idle" | "requesting" | "recording" | "transcribing";

const MAX_RECORDING_MS = 120_000;
const PCM_FLUSH_DELAY_MS = 100;

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function describeError(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  return fallback;
}

function describeLocalizedError(
  error: unknown,
  locale: Parameters<typeof localizeSentinel>[1],
  t: Parameters<typeof localizeSentinel>[2],
  fallback: string,
): string {
  if (error instanceof Error) {
    return localizeSentinel(error.message, locale, t) ?? error.message;
  }
  return fallback;
}

export function VoiceInputButton({
  disabled,
  onTranscript,
  onBusyChange,
  onStatusChange,
}: VoiceInputButtonProps) {
  const { t, locale } = useLanguage();
  const chunksRef = useRef<ArrayBuffer[]>([]);
  const sampleRateRef = useRef(WHISPER_SAMPLE_RATE);
  const channelCountRef = useRef(1);
  const recordingRef = useRef(false);
  const stoppingRef = useRef(false);
  const mountedRef = useRef(false);
  const startAttemptRef = useRef(0);
  const startPendingRef = useRef(false);
  const startedAtRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phase, setPhase] = useState<VoicePhase>("idle");

  const { stream } = useAudioStream({
    sampleRate: WHISPER_SAMPLE_RATE,
    channels: 1,
    encoding: "int16",
    onBuffer: (buffer) => {
      if (!recordingRef.current || buffer.data.byteLength === 0) return;
      sampleRateRef.current = buffer.sampleRate;
      channelCountRef.current = buffer.channels;
      chunksRef.current.push(buffer.data.slice(0));
    },
  });

  const clearIntervalTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const publishStatus = useCallback(
    (message: string | null, isError = false, clearAfterMs = 0) => {
      if (!mountedRef.current) return;
      if (statusTimeoutRef.current !== null) {
        clearTimeout(statusTimeoutRef.current);
        statusTimeoutRef.current = null;
      }
      onStatusChange(message, isError);
      if (message && clearAfterMs > 0) {
        statusTimeoutRef.current = setTimeout(() => {
          if (mountedRef.current) onStatusChange(null, false);
          statusTimeoutRef.current = null;
        }, clearAfterMs);
      }
    },
    [onStatusChange],
  );

  const finishRecording = useCallback(
    async (durationLimitReached = false) => {
      if (!recordingRef.current || stoppingRef.current) return;
      stoppingRef.current = true;
      clearIntervalTimer();
      if (mountedRef.current) setPhase("transcribing");
      onBusyChange(true);
      publishStatus(
        durationLimitReached
          ? t("voice.maxDuration")
          : t("voice.transcribingShort"),
      );

      try {
        stream.stop();
      } catch {
        // Continue with the buffers captured before the native recorder stopped.
      }

      let transcript = "";
      let transcriptionError = "";
      await new Promise<void>((resolve) =>
        setTimeout(resolve, PCM_FLUSH_DELAY_MS),
      );
      recordingRef.current = false;

      try {
        if (channelCountRef.current !== 1) {
          throw new Error(
            t("voice.micError"),
          );
        }
        const pcm16 = concatenatePcm16Chunks(chunksRef.current);
        const normalized = resampleMonoPcm16(pcm16, sampleRateRef.current);
        transcript = await transcribeVoicePcm16(normalized);
        if (!transcript) {
          throw new Error(
            t("voice.noWords"),
          );
        }
      } catch (error) {
        transcriptionError = describeLocalizedError(error, locale, t, t("voice.failed"));
      } finally {
        chunksRef.current = [];
        recordingRef.current = false;
        stoppingRef.current = false;
        if (mountedRef.current) {
          setPhase("idle");
          onBusyChange(false);
          if (transcriptionError) {
            publishStatus(transcriptionError, true);
          } else {
            onTranscript(transcript);
            publishStatus(t("voice.inserted"), false, 4_500);
          }
        }
      }
    },
    [clearIntervalTimer, onBusyChange, onTranscript, publishStatus, stream, t],
  );

  const discardRecording = useCallback(() => {
    if (!recordingRef.current || stoppingRef.current) return;
    recordingRef.current = false;
    startPendingRef.current = false;
    startAttemptRef.current += 1;
    stoppingRef.current = false;
    clearIntervalTimer();
    chunksRef.current = [];
    try {
      stream.stop();
    } catch {
      // The app is leaving the foreground; releasing the microphone is best effort.
    }
    if (mountedRef.current) {
      setPhase("idle");
      onBusyChange(false);
      publishStatus(
        t("voice.cancelledBg"),
        true,
      );
    }
  }, [clearIntervalTimer, onBusyChange, publishStatus, stream]);

  const startRecording = useCallback(async () => {
    if (
      disabled ||
      recordingRef.current ||
      stoppingRef.current ||
      startPendingRef.current
    ) {
      return;
    }
    if (statusTimeoutRef.current !== null) {
      clearTimeout(statusTimeoutRef.current);
      statusTimeoutRef.current = null;
    }

    startPendingRef.current = true;
    const attemptId = ++startAttemptRef.current;
    onBusyChange(true);
    setPhase("requesting");
    publishStatus(t("voice.requesting"));

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!mountedRef.current || attemptId !== startAttemptRef.current) return;
      if (!permission.granted) {
        throw new Error(
          t("voice.permissionDenied"),
        );
      }
      if (AppState.currentState !== "active") {
        throw new Error(
          t("voice.bringForeground"),
        );
      }

      chunksRef.current = [];
      sampleRateRef.current = WHISPER_SAMPLE_RATE;
      channelCountRef.current = 1;
      recordingRef.current = true;
      await stream.start();
      if (
        !mountedRef.current ||
        attemptId !== startAttemptRef.current ||
        !recordingRef.current
      ) {
        startPendingRef.current = false;
        recordingRef.current = false;
        chunksRef.current = [];
        try {
          stream.stop();
        } catch {
          // The stream may already have been stopped by cleanup or AppState.
        }
        return;
      }
      startPendingRef.current = false;
      if (!stream.sampleRate || !stream.channels) {
        throw new Error(
          t("voice.audioError"),
        );
      }

      sampleRateRef.current = stream.sampleRate;
      channelCountRef.current = stream.channels;
      startedAtRef.current = Date.now();
      setPhase("recording");
      publishStatus(t("voice.recording", { time: "00:00" }));
      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        if (elapsed >= MAX_RECORDING_MS) {
          setPhase("transcribing");
          void finishRecording(true);
          return;
        }
        publishStatus(t("voice.recording", { time: formatDuration(elapsed) }));
      }, 500);
    } catch (error) {
      recordingRef.current = false;
      startPendingRef.current = false;
      stoppingRef.current = false;
      clearIntervalTimer();
      chunksRef.current = [];
      try {
        stream.stop();
      } catch {
        // The stream might not have started.
      }
      if (!mountedRef.current || attemptId !== startAttemptRef.current) return;
      setPhase("idle");
      onBusyChange(false);
      publishStatus(describeLocalizedError(error, locale, t, t("voice.failed")), true);
    }
  }, [
    clearIntervalTimer,
    disabled,
    finishRecording,
    onBusyChange,
    publishStatus,
    stream,
    t,
  ]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      startAttemptRef.current += 1;
      startPendingRef.current = false;
      recordingRef.current = false;
      clearIntervalTimer();
      if (statusTimeoutRef.current !== null)
        clearTimeout(statusTimeoutRef.current);
      chunksRef.current = [];
      try {
        stream.stop();
      } catch {
        // The stream may already be stopped.
      }
    };
  }, [clearIntervalTimer, stream]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") discardRecording();
    });
    return () => subscription.remove();
  }, [discardRecording]);

  const isLoading = phase === "requesting" || phase === "transcribing";
  const isRecording = phase === "recording";
  const label = isRecording
    ? t("chat.voiceStop")
    : isLoading
      ? phase === "requesting"
        ? t("chat.voiceMicPerm")
         : t("chat.voiceTranscribing")
      : t("chat.voiceRecord");

  return (
    <Pressable
      onPress={() =>
        isRecording ? void finishRecording(false) : void startRecording()
      }
      disabled={disabled || isLoading}
      style={({ pressed }) => [
        styles.button,
        isRecording && styles.recordingButton,
        (disabled || isLoading) && styles.disabledButton,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t("chat.voiceHint")}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#D7D9FF" />
      ) : (
        <Ionicons
          name={isRecording ? "stop" : "mic-outline"}
          size={19}
          color={isRecording ? "#FFB2BB" : "#D7D9FF"}
        />
      )}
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
  recordingButton: {
    backgroundColor: "#3B202A",
    borderColor: "#8A4652",
  },
  disabledButton: { opacity: 0.45 },
  pressed: { opacity: 0.74 },
};
