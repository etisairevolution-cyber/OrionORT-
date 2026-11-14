import { File, Paths } from "expo-file-system";
import { initWhisper, type WhisperContext } from "whisper.rn";

const MODEL_FILENAME = "ggml-tiny-q5_1.bin";
const MODEL_ASSET_PATH = `models/${MODEL_FILENAME}`;
const MODEL_BYTES = 32_152_673;

let whisperContext: WhisperContext | null = null;
let whisperContextPromise: Promise<WhisperContext> | null = null;

function getFileSize(file: File): number | null {
  try {
    if (!file.exists) return null;
    return file.info().size ?? null;
  } catch {
    return null;
  }
}

function removePartialModel(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Best effort: the next transcription will retry the verified asset copy.
  }
}

async function getLocalModelUri(): Promise<string> {
  const localModel = new File(Paths.document, MODEL_FILENAME);
  if (getFileSize(localModel) === MODEL_BYTES) return localModel.uri;
  removePartialModel(localModel);

  const bundledModel = new File(Paths.bundle, MODEL_ASSET_PATH);
  if (!bundledModel.exists) {
    throw new Error(
      `Il modello Whisper non è incluso nell’APK (${MODEL_ASSET_PATH}). Installa una build che includa il modello vocale.`,
    );
  }

  try {
    await bundledModel.copy(localModel, { overwrite: true });
  } catch (error) {
    removePartialModel(localModel);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Non riesco a preparare il modello vocale nella memoria privata dell’app. Libera almeno 40 MB e riprova. ${detail}`,
    );
  }

  const copiedBytes = getFileSize(localModel);
  if (copiedBytes !== MODEL_BYTES) {
    removePartialModel(localModel);
    throw new Error(
      `La copia locale del modello vocale è incompleta (${copiedBytes ?? 0} byte invece di ${MODEL_BYTES}).`,
    );
  }

  return localModel.uri;
}

async function getWhisperContext(): Promise<WhisperContext> {
  if (whisperContext) return whisperContext;
  if (!whisperContextPromise) {
    whisperContextPromise = (async () => {
      const filePath = await getLocalModelUri();
      return initWhisper({ filePath, useGpu: false });
    })();
  }

  const pending = whisperContextPromise;
  try {
    whisperContext = await pending;
    return whisperContext;
  } finally {
    if (whisperContextPromise === pending) whisperContextPromise = null;
  }
}

export async function transcribeVoicePcm16(
  audio: ArrayBuffer,
): Promise<string> {
  if (audio.byteLength < 3_200) {
    throw new Error(
      "La registrazione è troppo breve. Tieni premuto per almeno un istante e riprova.",
    );
  }

  const context = await getWhisperContext();
  const task = context.transcribeData(audio, {
    language: "it",
    maxThreads: 2,
    temperature: 0,
  });
  const result = await task.promise;
  return result.isAborted ? "" : result.result.trim();
}
