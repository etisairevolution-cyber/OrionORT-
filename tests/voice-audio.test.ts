import { describe, expect, it } from "vitest";

import {
  concatenatePcm16Chunks,
  resampleMonoPcm16,
  WHISPER_SAMPLE_RATE,
} from "../lib/voice-audio";

function pcm16(samples: number[]): ArrayBuffer {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  samples.forEach((sample, index) => view.setInt16(index * 2, sample, true));
  return buffer;
}

function readPcm16(buffer: ArrayBuffer): number[] {
  const view = new DataView(buffer);
  return Array.from({ length: buffer.byteLength / 2 }, (_, index) =>
    view.getInt16(index * 2, true),
  );
}

describe("voice PCM helpers", () => {
  it("concatenates chunks without changing signed PCM16 samples", () => {
    const audio = concatenatePcm16Chunks([
      pcm16([120, -320]),
      pcm16([32767, -32768]),
    ]);
    expect(readPcm16(audio)).toEqual([120, -320, 32767, -32768]);
  });

  it("returns an independent buffer when audio is already at the Whisper sample rate", () => {
    const original = pcm16([0, 16000, -16000]);
    const normalized = resampleMonoPcm16(original, WHISPER_SAMPLE_RATE);

    expect(normalized).not.toBe(original);
    expect(readPcm16(normalized)).toEqual([0, 16000, -16000]);
  });

  it("downsamples 32 kHz mono audio to 16 kHz", () => {
    const audio = resampleMonoPcm16(pcm16([0, 1000, 2000, 3000]), 32_000);
    expect(readPcm16(audio)).toEqual([0, 2000]);
  });

  it("interpolates 8 kHz mono audio when converting to 16 kHz", () => {
    const audio = resampleMonoPcm16(pcm16([0, 1000]), 8_000);
    expect(readPcm16(audio)).toEqual([0, 500, 1000, 1000]);
  });

  it("rejects malformed PCM and invalid sample rates", () => {
    expect(() => concatenatePcm16Chunks([new ArrayBuffer(1)])).toThrow(
      /pari di byte/,
    );
    expect(() => resampleMonoPcm16(new ArrayBuffer(0), 0)).toThrow(
      /Frequenza di campionamento/,
    );
    expect(() => resampleMonoPcm16(new ArrayBuffer(1), 16_000)).toThrow(
      /pari di byte/,
    );
  });
});
