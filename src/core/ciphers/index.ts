import { ENCODING_CIPHERS, xorBytes } from './encodings';
import { SIGNAL_CIPHERS } from './signals';
import { STEGO_AND_MATH_CIPHERS } from './stegoAndMath';
import { SUBSTITUTION_CIPHERS, caesarTransform } from './substitutions';
import { TRANSPOSITION_CIPHERS } from './transpositions';
import type { CipherCategory, CipherDef, PipelineStep } from './types';
import { ALPHABETS, type AlphabetId } from '../alphabets';

export const ALL_CIPHERS: CipherDef[] = [
  ...SUBSTITUTION_CIPHERS,
  ...TRANSPOSITION_CIPHERS,
  ...SIGNAL_CIPHERS,
  ...ENCODING_CIPHERS,
  ...STEGO_AND_MATH_CIPHERS,
];

export const CIPHER_BY_ID: Record<string, CipherDef> = Object.fromEntries(
  ALL_CIPHERS.map((c) => [c.id, c]),
);

export const CATEGORY_LABELS: Record<CipherCategory, string> = {
  substitution: 'Подстановка',
  transposition: 'Перестановка',
  signal: 'Сигналы и быт',
  encoding: 'Кодировки и биты',
  stego: 'Стего и текст',
  math: 'Числа и математика',
};

export function searchCiphers(query: string, category?: CipherCategory | 'all'): CipherDef[] {
  const q = query.trim().toLowerCase();
  return ALL_CIPHERS.filter((c) => {
    if (category && category !== 'all' && c.category !== category) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.toLowerCase().includes(q))
    );
  });
}

export function runCipher(
  cipherId: string,
  input: string,
  mode: 'decode' | 'encode',
  params: Record<string, string>,
): string {
  const def = CIPHER_BY_ID[cipherId];
  if (!def) return input;
  try {
    if (mode === 'encode' && def.encode) return def.encode(input, params);
    return def.decode(input, params);
  } catch (err) {
    return `[Ошибка: ${(err as Error).message}]`;
  }
}

export function runPipeline(input: string, steps: PipelineStep[]): {
  output: string;
  intermediates: { stepId: string; text: string }[];
} {
  let current = input;
  const intermediates: { stepId: string; text: string }[] = [];
  for (const step of steps) {
    if (!step.enabled) continue;
    current = runCipher(step.cipherId, current, step.mode, step.params);
    intermediates.push({ stepId: step.id, text: current });
  }
  return { output: current, intermediates };
}

export function caesarFan(input: string, alphaId: AlphabetId): { shift: number; text: string }[] {
  const len = ALPHABETS[alphaId].chars.length;
  const rows: { shift: number; text: string }[] = [];
  for (let s = 1; s < len; s++) {
    rows.push({ shift: s, text: caesarTransform(input, -s, alphaId) });
  }
  return rows;
}

export function xorSingleByteFan(hexInput: string): { keyHex: string; text: string; score: number }[] {
  const clean = hexInput.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  const bytes = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  if (bytes.length === 0) return [];
  const dec = new TextDecoder('utf-8', { fatal: false });
  const results: { keyHex: string; text: string; score: number }[] = [];
  for (let k = 0; k < 256; k++) {
    const out = xorBytes(bytes, new Uint8Array([k]));
    const text = dec.decode(out);
    let score = 0;
    for (const ch of text) {
      if (/[A-Za-zА-Яа-яЁё0-9 .,:;\-_/]/.test(ch)) score += 2;
      else if (ch === '\ufffd') score -= 3;
      else score -= 1;
    }
    results.push({ keyHex: '0x' + k.toString(16).padStart(2, '0'), text, score });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, 12);
}

export type { CipherCategory, CipherDef, PipelineStep };
