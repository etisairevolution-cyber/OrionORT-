export const WHISPER_SAMPLE_RATE = 16_000;

export function concatenatePcm16Chunks(
  chunks: readonly ArrayBuffer[],
): ArrayBuffer {
  const byteLength = chunks.reduce(
    (total, chunk) => total + chunk.byteLength,
    0,
  );
  if (byteLength % 2 !== 0) {
    throw new Error("I dati PCM16 devono contenere un numero pari di byte.");
  }

  const combined = new ArrayBuffer(byteLength);
  const destination = new Uint8Array(combined);
  let offset = 0;

  for (const chunk of chunks) {
    destination.set(new Uint8Array(chunk), offset);
    offset += chunk.byteLength;
  }

  return combined;
}

export function resampleMonoPcm16(
  audio: ArrayBuffer,
  sourceSampleRate: number,
  targetSampleRate = WHISPER_SAMPLE_RATE,
): ArrayBuffer {
  if (!Number.isInteger(sourceSampleRate) || sourceSampleRate <= 0) {
    throw new Error("Frequenza di campionamento audio non valida.");
  }
  if (!Number.isInteger(targetSampleRate) || targetSampleRate <= 0) {
    throw new Error("Frequenza di destinazione audio non valida.");
  }
  if (audio.byteLength % 2 !== 0) {
    throw new Error("I dati PCM16 devono contenere un numero pari di byte.");
  }
  if (sourceSampleRate === targetSampleRate) return audio.slice(0);

  const sourceSampleCount = audio.byteLength / 2;
  if (sourceSampleCount === 0) return new ArrayBuffer(0);

  const outputSampleCount = Math.max(
    1,
    Math.round((sourceSampleCount * targetSampleRate) / sourceSampleRate),
  );
  const output = new ArrayBuffer(outputSampleCount * 2);
  const sourceView = new DataView(audio);
  const outputView = new DataView(output);

  for (let index = 0; index < outputSampleCount; index += 1) {
    const position = (index * sourceSampleRate) / targetSampleRate;
    const leftIndex = Math.min(Math.floor(position), sourceSampleCount - 1);
    const rightIndex = Math.min(leftIndex + 1, sourceSampleCount - 1);
    const fraction = Math.min(1, position - leftIndex);
    const left = sourceView.getInt16(leftIndex * 2, true);
    const right = sourceView.getInt16(rightIndex * 2, true);
    const interpolated = Math.round(left + (right - left) * fraction);
    const sample = Math.max(-32_768, Math.min(32_767, interpolated));
    outputView.setInt16(index * 2, sample, true);
  }

  return output;
}
