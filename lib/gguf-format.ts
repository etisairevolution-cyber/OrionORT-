const GGUF_MAGIC = "GGUF";
const GGUF_EXTENSION = /\.gguf$/i;

export function hasGgufMagic(header: string): boolean {
  return header === GGUF_MAGIC;
}

export function normalizeGgufFileName(fileName: string): string {
  const trimmed = fileName.trim() || "Modello personale";
  if (GGUF_EXTENSION.test(trimmed)) return trimmed;

  const baseName = trimmed.replace(/\.[^./\\]+$/, "").trim() || "Modello personale";
  return `${baseName}.gguf`;
}
