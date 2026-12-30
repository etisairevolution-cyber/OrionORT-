/**
 * Download streaming dei GGUF grandi (> 4 GiB) — correzione crash 1.0.6.
 *
 * Perché prima crashava sopra i 4 GB:
 * il percorso precedente affidava tutto al `DownloadTask` nativo di
 * expo-file-system e poi chiamava `File.digest("SHA-256")` sull'intero file.
 * Nel codice nativo Android le lunghezze passano da valori `Int` (max
 * 2.147.483.647 byte ≈ 2 GiB): oltre quella soglia il conteggio va in
 * overflow, il task si interrompe e l'app può crashare senza scaricare nulla.
 * Inoltre la verifica finale rileggeva/copiava il file intero.
 *
 * Questo modulo invece:
 * - scarica con `fetch` leggendo il corpo a chunk (mai tutto in RAM);
 * - scrive i chunk in coda a un file `.download-partial` nella STESSA
 *   cartella di destinazione con `File.write(chunk, { append: true })`;
 * - calcola lo SHA-256 in streaming mentre i byte arrivano (hash puro JS
 *   incrementale, nessun buffer gigante, nessun Int nativo: in JS le
 *   dimensioni sono numeri sicuri fino a 2^53);
 * - alla fine promuove il parziale con `move` (rename atomico sullo stesso
 *   filesystem): il modello esiste in UNA sola copia, mai 5 GB + 5 GB;
 * - se la rete cade, alla ripresa manda `Range: bytes=N-` e continua dal
 *   punto in cui si era fermato, invece di ricominciare da zero.
 */
import { File, FileMode, Paths } from "expo-file-system";

export interface StreamingDownloadProgress {
  bytesWritten: number;
  totalBytes: number;
  percent: number | null;
}

export interface StreamingDownloadOptions {
  url: string;
  fileName: string;
  expectedBytes: number;
  expectedSha256: string;
  label: string;
  onProgress?: (progress: StreamingDownloadProgress) => void;
  signal?: AbortSignal;
}

// Blocchi piccoli per evitare picchi nel bridge JS↔Android e nel buffer nativo.
const FLUSH_BYTES = 1 * 1024 * 1024;

function removeQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Verrà sovrascritto o ignorato alla prossima verifica.
  }
}

/** SHA-256 incrementale puro JS: aggiorna a blocchi, mai tutto il file in RAM. */
export class Sha256Streaming {
  private state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  private buffer = new Uint8Array(64);
  private bufferLength = 0;
  private totalLength = 0;

  private static readonly K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  update(data: Uint8Array): void {
    this.totalLength += data.length;
    let offset = 0;
    if (this.bufferLength > 0) {
      const take = Math.min(64 - this.bufferLength, data.length);
      this.buffer.set(data.subarray(0, take), this.bufferLength);
      this.bufferLength += take;
      offset += take;
      if (this.bufferLength === 64) {
        this.processBlock(this.buffer);
        this.bufferLength = 0;
      }
    }
    while (offset + 64 <= data.length) {
      this.processBlock(data.subarray(offset, offset + 64));
      offset += 64;
    }
    if (offset < data.length) {
      this.buffer.set(data.subarray(offset), 0);
      this.bufferLength = data.length - offset;
    }
  }

  digestHex(): string {
    const bitLengthHi = Math.floor(this.totalLength / 0x20000000);
    const bitLengthLo = (this.totalLength << 3) >>> 0;
    const paddingLength =
      this.bufferLength < 56 ? 56 - this.bufferLength : 120 - this.bufferLength;
    const padding = new Uint8Array(paddingLength + 8);
    padding[0] = 0x80;
    padding[padding.length - 8] = (bitLengthHi >>> 24) & 0xff;
    padding[padding.length - 7] = (bitLengthHi >>> 16) & 0xff;
    padding[padding.length - 6] = (bitLengthHi >>> 8) & 0xff;
    padding[padding.length - 5] = bitLengthHi & 0xff;
    padding[padding.length - 4] = (bitLengthLo >>> 24) & 0xff;
    padding[padding.length - 3] = (bitLengthLo >>> 16) & 0xff;
    padding[padding.length - 2] = (bitLengthLo >>> 8) & 0xff;
    padding[padding.length - 1] = bitLengthLo & 0xff;
    this.update(padding);
    let hex = "";
    for (const word of this.state) hex += word.toString(16).padStart(8, "0");
    return hex;
  }

  private processBlock(block: Uint8Array): void {
    const w = new Uint32Array(64);
    for (let i = 0; i < 16; i += 1) {
      w[i] =
        ((block[i * 4] << 24) |
          (block[i * 4 + 1] << 16) |
          (block[i * 4 + 2] << 8) |
          block[i * 4 + 3]) >>>
        0;
    }
    const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 =
        (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = this.state[0];
    let b = this.state[1];
    let c = this.state[2];
    let d = this.state[3];
    let e = this.state[4];
    let f = this.state[5];
    let g = this.state[6];
    let h = this.state[7];
    for (let i = 0; i < 64; i += 1) {
      const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + s1 + ch + Sha256Streaming.K[i] + w[i]) >>> 0;
      const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    this.state[0] = (this.state[0] + a) >>> 0;
    this.state[1] = (this.state[1] + b) >>> 0;
    this.state[2] = (this.state[2] + c) >>> 0;
    this.state[3] = (this.state[3] + d) >>> 0;
    this.state[4] = (this.state[4] + e) >>> 0;
    this.state[5] = (this.state[5] + f) >>> 0;
    this.state[6] = (this.state[6] + g) >>> 0;
    this.state[7] = (this.state[7] + h) >>> 0;
  }
}

/** Calcola lo SHA-256 di un file già su disco leggendo a blocchi (ripresa). */
export async function sha256OfFileInChunks(
  file: File,
  totalBytes: number,
): Promise<string> {
  const hasher = new Sha256Streaming();
  let read = 0;
  // Android nativo: FileHandle evita di creare buffer proporzionali alla
  // dimensione totale. Il fallback mantiene compatibilità con web e mock.
  let handle: ReturnType<File["open"]>;
  try {
    handle = file.open(FileMode.ReadOnly);
  } catch {
    // Mock legacy/web minimale: solo per ambienti privi di entrambe le API
    // binarie; Android Expo reale entra sempre nel percorso FileHandle.
    if (typeof file.readableStream !== "function") {
      return file.digest("SHA-256");
    }
    const reader = file.readableStream().getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value?.length) {
        hasher.update(value);
        read += value.length;
      }
      if (read >= totalBytes && totalBytes > 0) break;
    }
    return hasher.digestHex();
  }
  try {
    for (;;) {
      const value = await handle.readBytes(FLUSH_BYTES);
      if (!value.length) break;
      hasher.update(value);
      read += value.length;
      if (read >= totalBytes && totalBytes > 0) break;
    }
  } finally {
    handle.close();
  }
  return hasher.digestHex();
}

function reportProgress(
  options: StreamingDownloadOptions,
  bytesWritten: number,
): void {
  options.onProgress?.({
    bytesWritten,
    totalBytes: options.expectedBytes,
    percent:
      options.expectedBytes > 0
        ? Math.max(
            0,
            Math.min(100, (bytesWritten / options.expectedBytes) * 100),
          )
        : null,
  });
}

/**
 * Scarica il modello in streaming con ripresa Range, verifica SHA-256 in
 * streaming e promuove il file con rename atomico: una sola copia su disco.
 * Ritorna il `File` finale già verificato.
 */
export async function downloadModelStreaming(
  options: StreamingDownloadOptions,
): Promise<File> {
  const { url, fileName, expectedBytes, expectedSha256, label } = options;
  const partial = new File(Paths.document, `${fileName}.download-partial`);
  const destination = new File(Paths.document, fileName);

  // Ripresa: un parziale più piccolo dell'atteso viene continuato, non buttato.
  let resumeFrom = 0;
  if (partial.exists) {
    const partialSize = partial.info().size ?? 0;
    if (partialSize > 0 && partialSize < expectedBytes) {
      resumeFrom = partialSize;
    } else if (partialSize !== expectedBytes) {
      removeQuietly(partial);
    }
  }

  const headers: Record<string, string> = {};
  if (resumeFrom > 0) headers.Range = `bytes=${resumeFrom}-`;

  let response: Response;
  try {
    response = await fetch(url, { headers, signal: options.signal });
  } catch {
    if (options.signal?.aborted) throw new Error("DOWNLOAD_ERROR:cancelled");
    throw new Error(
      `DOWNLOAD_ERROR:connection:${label}`,
    );
  }

  if (resumeFrom > 0 && response.status === 206) {
    // Ripresa accettata dal server: si continua in append.
  } else if (resumeFrom > 0 && response.status === 416) {
    resumeFrom = expectedBytes; // parziale già completo: verifica diretta
  } else {
    if (resumeFrom > 0) {
      // Il server ha ignorato il Range e rimanda tutto da zero.
      removeQuietly(partial);
      resumeFrom = 0;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(
        `DOWNLOAD_ERROR:serverRejected:${label}:${response.status}`,
      );
    }
  }

  let written = resumeFrom;

  if (resumeFrom === expectedBytes && expectedBytes > 0) {
    const digest = await sha256OfFileInChunks(partial, expectedBytes);
    if (digest.toLowerCase() !== expectedSha256.toLowerCase()) {
      removeQuietly(partial);
      throw new Error(
        `DOWNLOAD_ERROR:shaRetry:${label}`,
      );
    }
  } else {
    if (!response.body) {
      throw new Error(`DOWNLOAD_ERROR:emptyResponse:${label}`);
    }
    if (resumeFrom === 0) removeQuietly(partial);

    // Un solo descriptor append: evita di riaprire il file milioni di volte
    // e mantiene il cursore nativo sempre oltre la soglia già scaricata.
    const handle = partial.open(FileMode.Append);

    try {
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value?.length) continue;
        // Non fondere mai chunk ricevuti dalla rete: alcuni runtime Android
        // possono consegnarne uno molto grande e causare un picco di RAM.
        for (let offset = 0; offset < value.length; offset += FLUSH_BYTES) {
          const chunk = value.subarray(offset, Math.min(offset + FLUSH_BYTES, value.length));
          await handle.writeBytes(chunk);
          written += chunk.length;
          reportProgress(options, written);
        }
      }
    } catch (error) {
      if (options.signal?.aborted) throw new Error("DOWNLOAD_ERROR:cancelled");
      // Il parziale resta su disco: il prossimo avvio riprende da qui.
      throw error instanceof Error
        ? error
        : new Error(
            `DOWNLOAD_ERROR:interrupted:${label}`,
          );
    } finally {
      handle.close();
    }

    if (written !== expectedBytes) {
      throw new Error(
        `DOWNLOAD_ERROR:invalidSizeResume:${label}:${written}:${expectedBytes}`,
      );
    }

    // Verifica finale in streaming sul file completo (copre anche la ripresa).
    const digest = await sha256OfFileInChunks(partial, expectedBytes);
    if (digest.toLowerCase() !== expectedSha256.toLowerCase()) {
      removeQuietly(partial);
      throw new Error(`DOWNLOAD_ERROR:shaFailed:${label}`);
    }
  }

  // Promozione atomica: rename nella stessa cartella, una sola copia.
  removeQuietly(destination);
  await partial.move(destination, { overwrite: true });
  reportProgress(options, expectedBytes);
  return destination;
}
