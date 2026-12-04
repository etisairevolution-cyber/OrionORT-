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

const BUNDLED_MODELS = [
  {
    label: "Llama 3.2 1B Instruct",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    url: "https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf",
    bytes: 807690656,
    sha256: "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3",
  },
  {
    label: "ORIONORT-lite",
    filename: "orionort-lite.gguf",
    sourceParts: [
      "assets/models/orionort-lite.gguf.chunk-aa",
      "assets/models/orionort-lite.gguf.chunk-ab",
      "assets/models/orionort-lite.gguf.chunk-ac",
      "assets/models/orionort-lite.gguf.chunk-ad",
      "assets/models/orionort-lite.gguf.chunk-ae",
      "assets/models/orionort-lite.gguf.chunk-af",
    ],
    bytes: 119993760,
    sha256: "694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684",
  },
  {
    label: "Whisper tiny multilingue",
    filename: "ggml-tiny-q5_1.bin",
    url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/f281eb45af861ab5e5297d23694b7d46e090c02c/ggml-tiny-q5_1.bin",
    bytes: 32152673,
    sha256: "818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7",
  },
];

const GRADLE_PROPERTIES = {
  "org.gradle.parallel": "false",
  "org.gradle.workers.max": "2",
  rnllamaVariants: "rnllama,rnllama_v8_2_dotprod",
  rnwhisperVariants: "rnwhisper",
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
    const noCompressEntry = "noCompress += ['gguf', 'bin']";
    const legacyNoCompressEntry = "noCompress += ['gguf']";
    if (contents.includes(noCompressEntry)) return mod;
    if (contents.includes(legacyNoCompressEntry)) {
      mod.modResults.contents = contents.replace(
        legacyNoCompressEntry,
        noCompressEntry,
      );
      return mod;
    }

    const androidResourcesStart = /(\n[ \t]*androidResources[ \t]*\{[ \t]*\n)/;
    if (!androidResourcesStart.test(contents)) {
      throw new Error(
        "Il blocco androidResources non è presente in app/build.gradle; impossibile configurare gli asset dei modelli senza compressione.",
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

async function existingAssetIsValid(destination, model) {
  try {
    const info = await fs.stat(destination);
    if (!info.isFile() || info.size !== model.bytes) return false;
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(destination)) {
      hash.update(chunk);
    }
    return hash.digest("hex") === model.sha256;
  } catch {
    return false;
  }
}

async function ensureBundledAsset(projectRoot, model) {
  const destination = path.join(
    projectRoot,
    "android",
    "app",
    "src",
    "main",
    "assets",
    "models",
    model.filename,
  );
  if (await existingAssetIsValid(destination, model)) return;

  if (model.sourceParts) {
    const chunks = [];
    for (const sourcePath of model.sourceParts) {
      const source = path.join(projectRoot, sourcePath);
      try {
        chunks.push(await fs.readFile(source));
      } catch {
        throw new Error(
          `Manca un frammento sorgente di ${model.label} (${sourcePath}).`,
        );
      }
    }
    const modelData = Buffer.concat(chunks);
    const actualHash = createHash("sha256").update(modelData).digest("hex");
    if (modelData.length !== model.bytes || actualHash !== model.sha256) {
      throw new Error(
        `I frammenti sorgente di ${model.label} non superano il controllo d’integrità (byte=${modelData.length}, SHA-256=${actualHash}).`,
      );
    }
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const temporaryPath = `${destination}.part`;
    await fs.writeFile(temporaryPath, modelData);
    await fs.rename(temporaryPath, destination);
    if (!(await existingAssetIsValid(destination, model))) {
      await fs.rm(destination, { force: true });
      throw new Error(`La copia Android di ${model.label} non è integra.`);
    }
    console.log(
      `Modello ${model.label} incluso dagli asset forniti (${model.bytes} byte, SHA-256 verificato).`,
    );
    return;
  }

  const response = await fetch(model.url);
  if (!response.ok || !response.body) {
    throw new Error(
      `Download del modello ${model.label} dalla revisione fissata su Hugging Face non riuscito (HTTP ${response.status}).`,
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
    if (info.size !== model.bytes || actualHash !== model.sha256) {
      throw new Error(
        `Il modello ${model.label} non supera il controllo d’integrità (byte=${info.size}, SHA-256=${actualHash}).`,
      );
    }

    await fs.rename(temporaryPath, destination);
    console.log(
      `Modello ${model.label} pronto negli asset Android (${info.size} byte, SHA-256 verificato).`,
    );
  } catch (error) {
    await fs.rm(temporaryPath, { force: true });
    throw error;
  }
}

async function ensureWhisperProguardRule(projectRoot) {
  const proguardPath = path.join(
    projectRoot,
    "android",
    "app",
    "proguard-rules.pro",
  );
  const rule = "-keep class com.rnwhisper.** { *; }";
  await fs.mkdir(path.dirname(proguardPath), { recursive: true });
  const current = await fs.readFile(proguardPath, "utf8").catch(() => "");
  if (current.includes(rule)) return;

  const separator = current.trim() ? "\n\n" : "";
  await fs.writeFile(
    proguardPath,
    `${current.trimEnd()}${separator}# whisper.rn\n${rule}\n`,
  );
}

function createNoticeText(catalog) {
  if (
    !catalog?.llamaLicense?.text ||
    !catalog.acceptableUsePolicyUrl ||
    !Array.isArray(catalog.openSource) ||
    catalog.openSource.some((entry) => !entry?.text || !entry?.copyright)
  ) {
    throw new Error("Il catalogo delle licenze è incompleto.");
  }

  const sections = [
    [
      "ORIONORT-LITE MODEL NOTICE",
      "The ORIONORT-lite GGUF file was supplied for inclusion in OrionORT. Its GGUF metadata does not declare a license. Verify redistribution rights with the model rights holder.",
    ].join("\n"),
    [
      "LLAMA 3.2 MODEL NOTICE",
      "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.",
      `Acceptable Use Policy: ${catalog.acceptableUsePolicyUrl}`,
      "",
      catalog.llamaLicense.text.trim(),
    ].join("\n"),
    ...catalog.openSource.map((entry) =>
      [
        `${entry.name} — ${entry.role}`,
        `Source: ${entry.sourceUrl}`,
        entry.text.trim(),
      ].join("\n\n"),
    ),
  ];

  return `${sections.join("\n\n\n")}\n`;
}

async function ensureBundledNotice(projectRoot) {
  const catalogPath = path.join(projectRoot, "assets", "license-catalog.json");
  const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  const assetsDirectory = path.join(
    projectRoot,
    "android",
    "app",
    "src",
    "main",
    "assets",
  );
  await fs.mkdir(assetsDirectory, { recursive: true });
  const noticePath = path.join(assetsDirectory, "NOTICE.txt");
  const noticeText = createNoticeText(catalog);
  await fs.writeFile(noticePath, noticeText, "utf8");
  console.log(
    `NOTICE.txt con accordo Llama e licenze open source incluso negli asset Android (${Buffer.byteLength(noticeText)} byte).`,
  );
}

async function replaceNativeSourceBlock(filePath, before, after, label) {
  const source = await fs.readFile(filePath, "utf8");
  if (source.includes(after)) return;
  if (!source.includes(before)) {
    throw new Error(
      `Impossibile applicare il supporto nativo per ${label}: il sorgente llama.cpp non corrisponde alla revisione prevista.`,
    );
  }
  await fs.writeFile(filePath, source.replace(before, after), "utf8");
}

async function ensureOrionOrtLiteNativeSupport(projectRoot) {
  const sourceRoot = path.join(
    projectRoot,
    "node_modules",
    "llama.rn",
    "vendor",
    "llama.cpp",
    "src",
  );

  await replaceNativeSourceBlock(
    path.join(sourceRoot, "models", "gpt2.cpp"),
    `    output        = create_tensor(tn(LLM_TENSOR_OUTPUT,      "weight"), {n_embd, n_vocab}, TENSOR_NOT_REQUIRED);\n\n    // if output is NULL, init from the input tok embed`,
    `    output        = create_tensor(tn(LLM_TENSOR_OUTPUT,      "weight"), {n_embd, n_vocab}, TENSOR_NOT_REQUIRED);\n    output_b      = create_tensor(tn(LLM_TENSOR_OUTPUT,      "bias"),   {n_vocab}, TENSOR_NOT_REQUIRED);\n\n    // if output is NULL, init from the input tok embed`,
    "output bias GPT-2",
  );

  await replaceNativeSourceBlock(
    path.join(sourceRoot, "models", "gpt2.cpp"),
    `    cur = build_lora_mm(model.output, cur, model.output_s);\n\n    cb(cur, "result_output", -1);`,
    `    cur = build_lora_mm(model.output, cur, model.output_s);\n    if (model.output_b != nullptr) {\n        cur = ggml_add(ctx0, cur, model.output_b);\n    }\n\n    cb(cur, "result_output", -1);`,
    "applicazione output bias GPT-2",
  );

  await replaceNativeSourceBlock(
    path.join(sourceRoot, "llama-vocab.cpp"),
    `                    || t.first == "<|endoftext|>"\n                    || t.first == "</s>"      // paddleocr`,
    `                    || t.first == "<|endoftext|>"\n                    || t.first == "<|eos|>"      // ORIONORT-lite\n                    || t.first == "</s>"      // paddleocr`,
    "token EOS ORIONORT-lite",
  );
}

module.exports = function withBundledModel(config) {
  config = withModelBuildSettings(config);
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      await ensureOrionOrtLiteNativeSupport(projectRoot);
      for (const model of BUNDLED_MODELS) {
        await ensureBundledAsset(projectRoot, model);
      }
      await ensureWhisperProguardRule(projectRoot);
      await ensureBundledNotice(projectRoot);
      return modConfig;
    },
  ]);
};

module.exports.createNoticeText = createNoticeText;
