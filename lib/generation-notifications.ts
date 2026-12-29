import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let handlerReady = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return false;
  try {
    if (!handlerReady) {
      handlerReady = true;
      await Notifications.setNotificationChannelAsync("generation-done", {
        name: "Generazione completata",
        importance: Notifications.AndroidImportance.HIGH,
        sound: "default",
        vibrationPattern: [0, 180, 90, 180],
      }).catch(() => undefined);
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    return Boolean(asked.granted);
  } catch {
    return false;
  }
}

/**
 * Notifica locale "generazione finita": parte subito (non serve rete,
 * la generazione e' gia' sul telefono). Se l'app e' in primo piano la
 * notifica viene comunque mostrata come promemoria discreto solo
 * quando l'utente ha chiesto esplicitamente di essere avvisato.
 */
export async function notifyGenerationFinished(title: string, body: string): Promise<void> {
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: "default",
        data: { kind: "generation-finished" },
      },
      trigger:
        Platform.OS === "android"
          ? { channelId: "generation-done" }
          : null,
    });
  } catch {
    // Le notifiche sono un extra: non devono mai rompere la chat.
  }
}
