const { withDangerousMod } = require("@expo/config-plugins");
const { createHash } = require("node:crypto");
const { createReadStream, createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const MODEL_FILENAME = "llama-3.2-1b-instruct-q4_k_m.gguf";
const MODEL_STORAGE_PATH =
  "/manus-storage/llama-3.2-1b-instruct-q4_k_m_3c9c4193.gguf";
const MODEL_BYTES = 807690656;
const MODEL_SHA256 =
  "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3";

async function existingModelIsValid(destination) {
  try {
    const info = await fs.stat(destination);
    if (!info.isFile() || info.size !== MODEL_BYTES) return false;
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(destination)) {
      hash.update(chunk);
    }
    return hash.digest("hex") === MODEL_SHA256;
  } catch {
    return false;
  }
}

async function ensureBundledModel(projectRoot) {
  const destination = path.join(
    projectRoot,
    "android",
    "app",
    "src",
    "main",
    "assets",
    "models",
    MODEL_FILENAME,
  );
  if (await existingModelIsValid(destination)) return;

  const previewOrigin = process.env.EXPO_WEB_PREVIEW_URL;
  if (!previewOrigin) {
    throw new Error(
      "EXPO_WEB_PREVIEW_URL non è disponibile: il build non può recuperare il GGUF privato del progetto.",
    );
  }

  const downloadUrl = new URL(
    MODEL_STORAGE_PATH,
    `${previewOrigin.replace(/\/+$/, "")}/`,
  );
  const response = await fetch(downloadUrl);
  if (!response.ok || !response.body) {
    throw new Error(
      `Download del modello non riuscito (HTTP ${response.status}). Verifica lo storage del progetto e ripeti il build.`,
    );
  }

  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporaryPath = `${destination}.part`;
  const hash = createHash("sha256");
  const hashingStream = new Transform({
    transform(chunk, _encoding, callback) {
      hash.update(chunk);
      callback(null, chunk);
    },
  });

  try {
    await pipeline(
      Readable.fromWeb(response.body),
      hashingStream,
      createWriteStream(temporaryPath),
    );

    const info = await fs.stat(temporaryPath);
    const actualHash = hash.digest("hex");
    if (info.size !== MODEL_BYTES || actualHash !== MODEL_SHA256) {
      throw new Error(
        `Il GGUF scaricato non supera il controllo d’integrità (byte=${info.size}, SHA-256=${actualHash}).`,
      );
    }

    await fs.rename(temporaryPath, destination);
    console.log(
      `Modello GGUF pronto negli asset Android (${info.size} byte, SHA-256 verificato).`,
    );
  } catch (error) {
    await fs.rm(temporaryPath, { force: true });
    throw error;
  }
}

module.exports = function withBundledModel(config) {
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      await ensureBundledModel(modConfig.modRequest.projectRoot);
      return modConfig;
    },
  ]);
};
