import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
  finishBackgroundGeneration as finishNativeGeneration,
  startBackgroundGeneration as startNativeGeneration,
} from "@/lib/flux2-native";

export const BACKGROUND_GENERATION_STORAGE_KEY =
  "orionort.background-generation-enabled.v1";

export type BackgroundGenerationKind = "chat" | "image";

export async function loadBackgroundGenerationEnabled(): Promise<boolean> {
  try {
    return (
      Platform.OS === "android" &&
      (await AsyncStorage.getItem(BACKGROUND_GENERATION_STORAGE_KEY)) === "true"
    );
  } catch {
    return false;
  }
}

export async function requestBackgroundNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function startBackgroundGeneration(
  kind: BackgroundGenerationKind,
): Promise<void> {
  if (Platform.OS !== "android") {
    throw new Error("Il servizio di generazione in background è disponibile solo nell’app Android.");
  }
  await startNativeGeneration(kind);
}

export async function finishBackgroundGeneration(
  kind: BackgroundGenerationKind,
  succeeded: boolean,
): Promise<void> {
  if (Platform.OS !== "android") return;
  await finishNativeGeneration(kind, succeeded);
}
