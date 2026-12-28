import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

const RELEASE_VERSION = "1.0.7";
const RELEASE_NOTES_KEY = `orionort.release-notes.${RELEASE_VERSION}`;

const RELEASE_NOTES = [
  "Memoria AI riscritta: identità, personalità e note arrivano ai modelli a ogni messaggio, non più solo al primo.",
  "Due interruttori: “Memoria AI locale” e “Memoria API” (spenta di partenza, con avvertenze espandibili tramite >).",
  "Niente più riepiloghi automatici: le vecchie chat si richiamano solo su tua richiesta, con estratti pertinenti dai messaggi originali.",
  "Note solo manuali: il modello non le crea né le modifica mai da solo; le vecchie note automatiche sono state eliminate.",
  "Compressione delle chat lunghe solo in background: non aspetti mai per inviare il messaggio successivo.",
];

export function ReleaseNotesModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(RELEASE_NOTES_KEY)
      .then((seen) => {
        if (active && seen !== "true") setVisible(true);
      })
      .catch(() => {
        if (active) setVisible(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    void AsyncStorage.setItem(RELEASE_NOTES_KEY, "true").catch(() => undefined);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.icon}>
            <Ionicons name="sparkles" size={21} color="#DDD9FF" />
          </View>
          <Text style={styles.eyebrow}>ORIONORT · BUILD {RELEASE_VERSION}</Text>
          <Text style={styles.title}>Novità di questa versione</Text>
          <Text style={styles.intro}>Ecco gli aggiornamenti principali disponibili nell’app:</Text>
          <View style={styles.list}>
            {RELEASE_NOTES.map((note, index) => (
              <View key={`release-${index}`} style={styles.item}>
                <View style={styles.bullet}><Ionicons name="checkmark" size={12} color="#8DE3C4" /></View>
                <Text style={styles.note}>{note}</Text>
              </View>
            ))}
          </View>
          <Pressable
            onPress={dismiss}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Ho capito, chiudi gli aggiornamenti"
          >
            <Text style={styles.buttonText}>Continua</Text>
            <Ionicons name="arrow-forward" size={16} color="#17172A" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = {
  overlay: { flex: 1 as const, justifyContent: "center" as const, alignItems: "center" as const, padding: 22, backgroundColor: "rgba(3, 6, 14, 0.76)" },
  card: { width: "100%" as const, maxWidth: 440, padding: 21, borderRadius: 25, borderWidth: 1, borderColor: "#484472", backgroundColor: "#121727", elevation: 16 },
  icon: { width: 46, height: 46, borderRadius: 23, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#292644", borderWidth: 1, borderColor: "#514B82", marginBottom: 15 },
  eyebrow: { color: "#AAA5E9", fontSize: 9, fontWeight: "800" as const, letterSpacing: 1.2 },
  title: { color: "#F2F3FA", fontSize: 21, lineHeight: 27, fontWeight: "800" as const, marginTop: 5 },
  intro: { color: "#9DA7B9", fontSize: 12, lineHeight: 18, marginTop: 7 },
  list: { gap: 12, marginTop: 19, marginBottom: 21 },
  item: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10 },
  bullet: { width: 19, height: 19, borderRadius: 10, backgroundColor: "#173129", alignItems: "center" as const, justifyContent: "center" as const, marginTop: 1 },
  note: { flex: 1, color: "#D0D6E4", fontSize: 12, lineHeight: 18 },
  button: { minHeight: 46, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8, borderRadius: 99, backgroundColor: "#C7C0FF" },
  buttonText: { color: "#17172A", fontSize: 12, fontWeight: "800" as const },
  pressed: { opacity: 0.78 },
};
