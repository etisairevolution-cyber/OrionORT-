const {
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
} = require("@expo/config-plugins");
const { createHash } = require("node:crypto");
const { createReadStream, createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const MODEL_FILENAME = "llama-3.2-1b-instruct-q4_k_m.gguf";
const MODEL_DOWNLOAD_URL =
  "https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf";
const MODEL_BYTES = 807690656;
const MODEL_SHA256 =
  "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3";
const GRADLE_PROPERTIES = {
  "org.gradle.parallel": "false",
  "org.gradle.workers.max": "2",
  rnllamaVariants: "rnllama,rnllama_v8_2_dotprod",
};

function withModelBuildSettings(config) {
  config = withGradleProperties(config, (mod) => {
    for (const [key, value] of Object.entries(GRADLE_PROPERTIES)) {
      const existing = mod.modResults.find(
        (item) => item.type === "property" && item.key === key,
      );
      if (existing) {
        existing.value = value;
      } else {
        mod.modResults.push({ type: "property", key, value });
      }
    }
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    const contents = mod.modResults.contents;
    const noCompressEntry = "noCompress += ['gguf']";
    if (contents.includes(noCompressEntry)) return mod;

    const androidResourcesStart = /(\n[ \t]*androidResources[ \t]*\{[ \t]*\n)/;
    if (!androidResourcesStart.test(contents)) {
      throw new Error(
        "Il blocco androidResources non è presente in app/build.gradle; impossibile configurare l’asset GGUF senza compressione.",
      );
    }

    mod.modResults.contents = contents.replace(
      androidResourcesStart,
      `$1        ${noCompressEntry}\n`,
    );
    return mod;
  });

  return config;
}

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

  const response = await fetch(MODEL_DOWNLOAD_URL);
  if (!response.ok || !response.body) {
    throw new Error(
      `Download del GGUF dalla revisione fissata su Hugging Face non riuscito (HTTP ${response.status}).`,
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
  config = withModelBuildSettings(config);
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      await ensureBundledModel(modConfig.modRequest.projectRoot);
      return modConfig;
    },
  ]);
};
