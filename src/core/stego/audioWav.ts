import { BITMAP_FONT_5X7 } from './imagePng';

export const DEFAULT_SAMPLE_RATE = 16000;

const DTMF_ROWS = [697, 770, 852, 941];
const DTMF_COLS = [1209, 1336, 1477, 1633];
const DTMF_KEYS: string[][] = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
];

const DTMF_MAP: Record<string, [number, number]> = {};
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 4; c++) {
    DTMF_MAP[DTMF_KEYS[r][c]] = [DTMF_ROWS[r], DTMF_COLS[c]];
  }
}

export function encodeWavPcm16(samples: Float32Array, sampleRate = DEFAULT_SAMPLE_RATE): Uint8Array {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, Math.round(clamped * 32767), true);
    offset += 2;
  }
  return new Uint8Array(buf);
}

export function decodeWavPcm16(bytes: Uint8Array): { samples: Float32Array; sampleRate: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sampleRate = view.getUint32(24, true);
  let offset = 12;
  let dataStart = 44;
  let dataLen = bytes.length - 44;
  while (offset + 8 <= bytes.length) {
    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const size = view.getUint32(offset + 4, true);
    if (id === 'data') {
      dataStart = offset + 8;
      dataLen = Math.min(size, bytes.length - dataStart);
      break;
    }
    offset += 8 + size;
  }
  const count = Math.floor(dataLen / 2);
  const samples = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    samples[i] = view.getInt16(dataStart + i * 2, true) / 32768;
  }
  return { samples, sampleRate };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function synthesizeSpectrogramTextWav(
  text: string,
  options?: {
    sampleRate?: number;
    columnDurationSec?: number;
    minFreq?: number;
    maxFreq?: number;
    seed?: number;
  },
): Uint8Array {
  const sr = options?.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const colDur = options?.columnDurationSec ?? 0.085;
  const minFreq = options?.minFreq ?? 1100;
  const maxFreq = options?.maxFreq ?? 5200;
  const rand = mulberry32(options?.seed ?? 1337);

  const up = text.toUpperCase().replaceAll('Ё', 'Е');
  const columns: number[][] = [];
  // leading margin
  for (let i = 0; i < 4; i++) columns.push([]);
  for (const ch of up) {
    const glyph = BITMAP_FONT_5X7[ch] ?? BITMAP_FONT_5X7[' '];
    for (let x = 0; x < 5; x++) {
      const col: number[] = [];
      for (let y = 0; y < 7; y++) {
        if (glyph[y][x] === '#') col.push(6 - y); // bottom row = low freq
      }
      columns.push(col);
    }
    columns.push([]); // gap between letters
  }
  // trailing margin
  for (let i = 0; i < 4; i++) columns.push([]);

  const colSamples = Math.floor(sr * colDur);
  const totalSamples = columns.length * colSamples;
  const samples = new Float32Array(totalSamples);
  const phases = new Float64Array(7);
  const rowFreqs = Array.from({ length: 7 }, (_, y) => minFreq + (y / 6) * (maxFreq - minFreq));

  for (let ci = 0; ci < columns.length; ci++) {
    const active = new Set(columns[ci]);
    for (let si = 0; si < colSamples; si++) {
      const env = Math.sin((Math.PI * si) / colSamples);
      const smoothEnv = Math.min(1, env * 4);
      let val = (rand() * 2 - 1) * 0.028; // faint radio floor
      for (let y = 0; y < 7; y++) {
        phases[y] += (2 * Math.PI * rowFreqs[y]) / sr;
        if (active.has(y)) {
          val += Math.sin(phases[y]) * 0.14 * smoothEnv;
        }
      }
      samples[ci * colSamples + si] = val;
    }
  }

  return encodeWavPcm16(samples, sr);
}

export function synthesizeDtmfWav(
  sequence: string,
  options?: {
    sampleRate?: number;
    toneSec?: number;
    gapSec?: number;
    noiseLevel?: number;
    seed?: number;
  },
): Uint8Array {
  const sr = options?.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const toneSec = options?.toneSec ?? 0.16;
  const gapSec = options?.gapSec ?? 0.1;
  const noiseLevel = options?.noiseLevel ?? 0.015;
  const rand = mulberry32(options?.seed ?? 4201);

  const valid = sequence
    .toUpperCase()
    .split('')
    .filter((ch) => Boolean(DTMF_MAP[ch]));
  const toneSamples = Math.floor(sr * toneSec);
  const gapSamples = Math.floor(sr * gapSec);
  const step = toneSamples + gapSamples;
  const out = new Float32Array(valid.length * step + gapSamples);

  for (let i = 0; i < valid.length; i++) {
    const [f1, f2] = DTMF_MAP[valid[i]];
    const start = gapSamples / 2 + i * step;
    for (let s = 0; s < toneSamples; s++) {
      const t = s / sr;
      const env = Math.min(1, s / (sr * 0.01), (toneSamples - s) / (sr * 0.01));
      const idx = Math.floor(start + s);
      if (idx < out.length) {
        out[idx] =
          (Math.sin(2 * Math.PI * f1 * t) + Math.sin(2 * Math.PI * f2 * t)) * 0.35 * env +
          (rand() * 2 - 1) * noiseLevel;
      }
    }
  }

  // background subtle hiss in gaps
  for (let i = 0; i < out.length; i++) {
    if (out[i] === 0) out[i] = (rand() * 2 - 1) * noiseLevel;
  }
  return encodeWavPcm16(out, sr);
}

function goertzelPower(samples: Float32Array, start: number, length: number, freq: number, sr: number): number {
  const k = Math.round((length * freq) / sr);
  const w = (2 * Math.PI * k) / length;
  const coeff = 2 * Math.cos(w);
  let q0 = 0;
  let q1 = 0;
  let q2 = 0;
  for (let i = 0; i < length; i++) {
    q0 = coeff * q1 - q2 + samples[start + i];
    q2 = q1;
    q1 = q0;
  }
  return q1 * q1 + q2 * q2 - q1 * q2 * coeff;
}

export function detectDtmfSequence(samples: Float32Array, sampleRate = DEFAULT_SAMPLE_RATE): string {
  const winLen = Math.floor(sampleRate * 0.045);
  const hop = Math.floor(sampleRate * 0.02);
  let raw = '';
  let lastKey = '';
  let streak = 0;

  for (let start = 0; start + winLen <= samples.length; start += hop) {
    let bestR = -1;
    let bestRPow = 0;
    let totalR = 0;
    for (let r = 0; r < 4; r++) {
      const p = goertzelPower(samples, start, winLen, DTMF_ROWS[r], sampleRate);
      totalR += p;
      if (p > bestRPow) {
        bestRPow = p;
        bestR = r;
      }
    }
    let bestC = -1;
    let bestCPow = 0;
    let totalC = 0;
    for (let c = 0; c < 4; c++) {
      const p = goertzelPower(samples, start, winLen, DTMF_COLS[c], sampleRate);
      totalC += p;
      if (p > bestCPow) {
        bestCPow = p;
        bestC = c;
      }
    }

    const strong =
      bestR !== -1 &&
      bestC !== -1 &&
      bestRPow > 8 &&
      bestCPow > 8 &&
      bestRPow > (totalR - bestRPow) * 2.5 &&
      bestCPow > (totalC - bestCPow) * 2.5;

    const key = strong ? DTMF_KEYS[bestR][bestC] : '';
    if (key === lastKey) {
      streak++;
      if (key && streak === 2) {
        raw += key;
      }
    } else {
      lastKey = key;
      streak = 1;
    }
  }
  return raw;
}

export function synthesizeMixedForensicWav(
  dtmfDigits: string,
  spectrogramText: string,
  seed = 9001,
): Uint8Array {
  const dtmfWav = synthesizeDtmfWav(dtmfDigits, { seed });
  const specWav = synthesizeSpectrogramTextWav(spectrogramText, { seed: seed + 17 });
  const d = decodeWavPcm16(dtmfWav);
  const s = decodeWavPcm16(specWav);
  const pause = Math.floor(DEFAULT_SAMPLE_RATE * 0.4);
  const combined = new Float32Array(d.samples.length + pause + s.samples.length);
  combined.set(d.samples, 0);
  combined.set(s.samples, d.samples.length + pause);
  return encodeWavPcm16(combined, DEFAULT_SAMPLE_RATE);
}

/**
 * Pure JS Radix-2 Cooley-Tukey FFT for spectrogram rendering.
 */
export function fftMagnitudes(frame: Float32Array): Float32Array {
  const n = frame.length;
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // Hann window
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
    re[i] = frame[i] * w;
  }

  // Bit reversal
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = (-2 * Math.PI) / size;
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k++) {
        const angle = step * k;
        const wr = Math.cos(angle);
        const wi = Math.sin(angle);
        const er = re[i + k];
        const ei = im[i + k];
        const or = re[i + k + half] * wr - im[i + k + half] * wi;
        const oi = re[i + k + half] * wi + im[i + k + half] * wr;
        re[i + k] = er + or;
        im[i + k] = ei + oi;
        re[i + k + half] = er - or;
        im[i + k + half] = ei - oi;
      }
    }
  }

  const bins = n >> 1;
  const mag = new Float32Array(bins);
  for (let i = 0; i < bins; i++) {
    mag[i] = Math.hypot(re[i], im[i]) / bins;
  }
  return mag;
}

export function computeSpectrogram(
  samples: Float32Array,
  fftSize = 512,
  hopSize = 128,
): { cols: Float32Array[]; bins: number } {
  const cols: Float32Array[] = [];
  const frame = new Float32Array(fftSize);
  for (let start = 0; start + fftSize <= samples.length; start += hopSize) {
    frame.set(samples.subarray(start, start + fftSize));
    cols.push(fftMagnitudes(frame));
  }
  return { cols, bins: fftSize >> 1 };
}
