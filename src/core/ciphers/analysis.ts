import { ALPHABETS, type AlphabetId, detectAlphabet, normalizeForAlphabet } from '../alphabets';

export interface FrequencyRow {
  char: string;
  count: number;
  percent: number;
  baseline: number;
}

export interface TextAnalysis {
  length: number;
  letterCount: number;
  uniqueChars: number;
  entropy: number;
  ioc: number;
  detectedAlphabet: AlphabetId;
  zeroWidthCount: number;
  frequencies: FrequencyRow[];
}

export function analyzeText(input: string, forcedAlpha?: AlphabetId): TextAnalysis {
  const alphaId = forcedAlpha ?? detectAlphabet(input);
  const alpha = ALPHABETS[alphaId];
  const counts = new Map<string, number>();
  const allCounts = new Map<string, number>();
  let letterCount = 0;
  let zeroWidthCount = 0;

  for (const ch of input) {
    if (ch === '\u200b' || ch === '\u200c' || ch === '\u200d' || ch === '\ufeff') {
      zeroWidthCount++;
      continue;
    }
    allCounts.set(ch, (allCounts.get(ch) ?? 0) + 1);
    const norm = normalizeForAlphabet(ch, alpha);
    if (alpha.chars.includes(norm)) {
      counts.set(norm, (counts.get(norm) ?? 0) + 1);
      letterCount++;
    }
  }

  let entropy = 0;
  const totalVisible = Math.max(1, Array.from(allCounts.values()).reduce((a, b) => a + b, 0));
  for (const c of allCounts.values()) {
    const p = c / totalVisible;
    if (p > 0) entropy -= p * Math.log2(p);
  }

  let ioc = 0;
  if (letterCount > 1) {
    let sum = 0;
    for (const c of counts.values()) sum += c * (c - 1);
    ioc = sum / (letterCount * (letterCount - 1));
  }

  const frequencies: FrequencyRow[] = Array.from(alpha.chars)
    .map((ch) => {
      const count = counts.get(ch) ?? 0;
      return {
        char: ch,
        count,
        percent: letterCount > 0 ? (count / letterCount) * 100 : 0,
        baseline: alpha.frequencies[ch] ?? 0,
      };
    })
    .sort((a, b) => b.percent - a.percent);

  return {
    length: input.length,
    letterCount,
    uniqueChars: allCounts.size,
    entropy,
    ioc,
    detectedAlphabet: alphaId,
    zeroWidthCount,
    frequencies,
  };
}

export function hexDump(bytes: Uint8Array, maxBytes = 1024): string {
  const len = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let i = 0; i < len; i += 16) {
    const slice = bytes.slice(i, Math.min(i + 16, len));
    const offset = i.toString(16).padStart(6, '0');
    const hexPart = Array.from(slice)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ')
      .padEnd(47, ' ');
    const asciiPart = Array.from(slice)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
      .join('');
    lines.push(`${offset}  ${hexPart}  ${asciiPart}`);
  }
  if (bytes.length > maxBytes) {
    lines.push(`... (+${bytes.length - maxBytes} байт скрыто)`);
  }
  return lines.join('\n');
}

export function extractStrings(bytes: Uint8Array, minLen = 4): string[] {
  const out: string[] = [];
  let current: number[] = [];
  const flush = () => {
    if (current.length >= minLen) {
      out.push(new TextDecoder().decode(new Uint8Array(current)));
    }
    current = [];
  };
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b >= 128) {
      current.push(b);
    } else {
      flush();
    }
  }
  flush();
  return out;
}

export function visualizeZeroWidth(input: string): string {
  return Array.from(input)
    .map((ch) => {
      if (ch === '\u200b') return '[ZWSP]';
      if (ch === '\u200c') return '[ZWNJ]';
      if (ch === '\u200d') return '[ZWJ]';
      if (ch === '\ufeff') return '[BOM]';
      return ch;
    })
    .join('');
}
