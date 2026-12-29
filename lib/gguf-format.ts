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

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function decodeBase64(value: string): Uint8Array {
  const clean = value.replace(/[^A-Za-z0-9+/=]/g, "");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    if (char === "=") break;
    const idx = BASE64_ALPHABET.indexOf(char);
    if (idx < 0) continue;
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

export function hasGgufMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x47 && // G
    bytes[1] === 0x47 && // G
    bytes[2] === 0x55 && // U
    bytes[3] === 0x46 // F
  );
}
