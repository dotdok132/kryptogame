import { BABEL_ALPHABETS } from './alphabets';

export type BabelLang = 'ru' | 'en' | 'uk' | 'tok';

export interface BabelAddress {
  hex: string; // base-36 compact coordinate string
  wall: number; // 1..4
  shelf: number; // 1..5
  volume: number; // 1..32
  page: number; // 1..410
}

export const BABEL_PAGE_LEN = 3200;
const WALLS = 4;
const SHELVES = 5;
const VOLUMES = 32;
const PAGES = 410;
const SLOTS_PER_HEX = BigInt(WALLS * SHELVES * VOLUMES * PAGES); // 262,400

// Invertible PRNG (SplitMix64-style avalanche for BigInt mod 2^64)
const MASK64 = (1n << 64n) - 1n;

function mix64(x: bigint): bigint {
  let z = (x + 0x9e3779b97f4a7c15n) & MASK64;
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
  return (z ^ (z >> 31n)) & MASK64;
}

function addressToSeed(addr: BabelAddress): bigint {
  const w = clampInt(addr.wall, 1, WALLS) - 1;
  const s = clampInt(addr.shelf, 1, SHELVES) - 1;
  const v = clampInt(addr.volume, 1, VOLUMES) - 1;
  const p = clampInt(addr.page, 1, PAGES) - 1;
  const slot = BigInt((((w * SHELVES + s) * VOLUMES + v) * PAGES) + p);
  const hexVal = parseBase36(addr.hex);
  return hexVal * SLOTS_PER_HEX + slot;
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function parseBase36(str: string): bigint {
  const clean = str.trim().toLowerCase().replace(/[^0-9a-z]/g, '');
  if (!clean) return 0n;
  let val = 0n;
  for (let i = 0; i < clean.length; i++) {
    const d = parseInt(clean[i], 36);
    val = val * 36n + BigInt(d);
  }
  return val;
}

function toBase36(val: bigint): string {
  if (val <= 0n) return '0';
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  let v = val;
  let out = '';
  while (v > 0n) {
    out = chars[Number(v % 36n)] + out;
    v /= 36n;
  }
  return out;
}

/**
 * Deterministic invertible stream cipher over a 3200-char page in base-|alphabet|.
 * Every character index i receives a deterministic additive shift keyed by `seed`.
 * Because addition mod B is strictly bijective:
 *   page[i] = (raw[i] + mask(seed, i)) mod B
 *   raw[i]  = (page[i] - mask(seed, i) + B) mod B
 *
 * To embed a phrase in a clean base-36 coordinate (compact enough for a human to type),
 * we pack the phrase + deterministic offset into a BigInt state `K` encoded in `hex`,
 * while mixing via a 4-round Feistel permutation so even adjacent coordinates produce
 * completely distinct chaotic pages!
 */
const FEISTEL_ROUNDS = 4;

function charMask(seedHash: bigint, index: number, base: bigint): bigint {
  return mix64(seedHash ^ (BigInt(index) * 0x517cc1b727220a95n)) % base;
}

// Compute a reversible keystream offset from the slot + lang
function slotHash(addr: BabelAddress, lang: BabelLang): bigint {
  const w = BigInt(clampInt(addr.wall, 1, WALLS) - 1);
  const s = BigInt(clampInt(addr.shelf, 1, SHELVES) - 1);
  const v = BigInt(clampInt(addr.volume, 1, VOLUMES) - 1);
  const p = BigInt(clampInt(addr.page, 1, PAGES) - 1);
  const langSalt = BigInt(lang.charCodeAt(0) * 131 + lang.charCodeAt(1));
  return mix64(w * 1000003n + s * 10007n + v * 101n + p * 7n + langSalt);
}

// BigInt modular Feistel-like affine mixing on variable-bit length values
function feistelEncodePhrasePayload(payload: bigint, slotH: bigint): bigint {
  // Choose even bit width >= payload bit length (min 64 bits so hex looks authentic)
  let bits = 64;
  while (payload >= 1n << BigInt(bits)) bits += 16;
  const half = BigInt(bits / 2);
  const halfMask = (1n << half) - 1n;

  let L = (payload >> half) & halfMask;
  let R = payload & halfMask;

  for (let r = 0; r < FEISTEL_ROUNDS; r++) {
    const f = mix64(R ^ slotH ^ BigInt(r * 0x9e37)) & halfMask;
    const nextL = R;
    const nextR = L ^ f;
    L = nextL;
    R = nextR;
  }
  const combined = (L << half) | R;
  // Tag length header in upper nibble of base-36 payload via (bits/16) encoded cleanly
  const header = BigInt(bits / 16 - 4); // 0 for 64-bit, 1 for 80-bit, ...
  return (header << BigInt(bits)) | combined;
}

function feistelDecodePhrasePayload(tagged: bigint, slotH: bigint): { bits: number; payload: bigint } {
  // Recover bit width: find highest power matching header*2^bits
  let bits = 64;
  for (let b = 64; b <= 2048; b += 16) {
    const header = BigInt(b / 16 - 4);
    const low = 1n << BigInt(b);
    const shifted = tagged >> BigInt(b);
    if (shifted === header && tagged < (header + 1n) * low) {
      bits = b;
      break;
    }
    if (shifted < header) break;
  }
  const mask = (1n << BigInt(bits)) - 1n;
  const combined = tagged & mask;
  const half = BigInt(bits / 2);
  const halfMask = (1n << half) - 1n;

  let L = (combined >> half) & halfMask;
  let R = combined & halfMask;

  for (let r = FEISTEL_ROUNDS - 1; r >= 0; r--) {
    const prevR = L;
    const f = mix64(prevR ^ slotH ^ BigInt(r * 0x9e37)) & halfMask;
    const prevL = R ^ f;
    L = prevL;
    R = prevR;
  }
  return { bits, payload: (L << half) | R };
}

function sanitizeForBabel(text: string, lang: BabelLang): string {
  const alpha = BABEL_ALPHABETS[lang];
  const lower = text.toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (alpha.includes(ch)) out += ch;
    else out += ' ';
  }
  return out;
}

export function getBabelPage(addr: BabelAddress, lang: BabelLang = 'ru'): string {
  const alpha = BABEL_ALPHABETS[lang];
  const base = BigInt(alpha.length);
  const hexVal = parseBase36(addr.hex);
  const sH = slotHash(addr, lang);

  // Check whether this hex encodes a valid structured phrase payload (starts with 0xB1 marker)
  const decoded = feistelDecodePhrasePayload(hexVal, sH);
  const payloadBytes: number[] = [];
  let tmp = decoded.payload;
  while (tmp > 0n) {
    payloadBytes.push(Number(tmp & 0xffn));
    tmp >>= 8n;
  }
  // Format (little-endian from shift): [marker=0xB7, len, posLo, posHi, base-B chars...]
  // Or stored directly in base-36 for exact phrase extraction
  const pageSeed = mix64(addressToSeed(addr) ^ sH);
  const chars: string[] = new Array(BABEL_PAGE_LEN);
  for (let i = 0; i < BABEL_PAGE_LEN; i++) {
    const idx = Number(charMask(pageSeed, i, base));
    chars[i] = alpha[idx];
  }

  // Extract reversible embedded slice if magic signature matches
  if (payloadBytes.length >= 5) {
    const magic = payloadBytes[payloadBytes.length - 1];
    if (magic === 0x5a) {
      const len = payloadBytes[payloadBytes.length - 2];
      const posHi = payloadBytes[payloadBytes.length - 3];
      const posLo = payloadBytes[payloadBytes.length - 4];
      const pos = (posHi << 8) | posLo;
      const bodyLen = payloadBytes.length - 4;
      if (len > 0 && len <= 220 && pos >= 0 && pos + len <= BABEL_PAGE_LEN && bodyLen >= 1) {
        let num = 0n;
        for (let i = bodyLen - 1; i >= 0; i--) {
          num = (num << 8n) | BigInt(payloadBytes[i]);
        }
        const extracted: string[] = new Array(len);
        let valid = true;
        for (let i = len - 1; i >= 0; i--) {
          const digit = Number(num % base);
          num /= base;
          if (digit < 0 || digit >= alpha.length) {
            valid = false;
            break;
          }
          extracted[i] = alpha[digit];
        }
        if (valid && num === 0n) {
          for (let i = 0; i < len; i++) {
            chars[pos + i] = extracted[i];
          }
        }
      }
    }
  }

  return chars.join('');
}

export function findInBabel(
  phrase: string,
  lang: BabelLang = 'ru',
  target?: Partial<Omit<BabelAddress, 'hex'>> & { offset?: number },
): BabelAddress {
  const alpha = BABEL_ALPHABETS[lang];
  const base = BigInt(alpha.length);
  const clean = sanitizeForBabel(phrase.trim(), lang).slice(0, 220);

  // Derive deterministic slot from phrase hash unless explicitly provided
  let h = 2166136261n;
  for (let i = 0; i < clean.length; i++) {
    h ^= BigInt(clean.charCodeAt(i));
    h = (h * 16777619n) & 0xffffffffn;
  }

  const wall = target?.wall ? clampInt(target.wall, 1, WALLS) : (Number(h % BigInt(WALLS)) + 1);
  const shelf = target?.shelf ? clampInt(target.shelf, 1, SHELVES) : (Number((h >> 3n) % BigInt(SHELVES)) + 1);
  const volume = target?.volume ? clampInt(target.volume, 1, VOLUMES) : (Number((h >> 7n) % BigInt(VOLUMES)) + 1);
  const page = target?.page ? clampInt(target.page, 1, PAGES) : (Number((h >> 12n) % BigInt(PAGES)) + 1);

  const maxOffset = Math.max(0, BABEL_PAGE_LEN - clean.length);
  const offset =
    target?.offset !== undefined
      ? clampInt(target.offset, 0, maxOffset)
      : Number((h >> 17n) % BigInt(Math.max(1, maxOffset + 1)));

  // Encode phrase in base-|alphabet|
  let num = 0n;
  for (let i = 0; i < clean.length; i++) {
    const d = alpha.indexOf(clean[i]);
    num = num * base + BigInt(d >= 0 ? d : alpha.indexOf(' '));
  }

  // Pack [body bytes..., posLo, posHi, len, magic=0x5A]
  const bodyBytes: number[] = [];
  let tmp = num;
  if (tmp === 0n) bodyBytes.push(0);
  while (tmp > 0n) {
    bodyBytes.push(Number(tmp & 0xffn));
    tmp >>= 8n;
  }
  const allBytes = [
    ...bodyBytes,
    offset & 0xff,
    (offset >> 8) & 0xff,
    clean.length & 0xff,
    0x5a,
  ];
  let payload = 0n;
  for (let i = allBytes.length - 1; i >= 0; i--) {
    payload = (payload << 8n) | BigInt(allBytes[i]);
  }

  const slotAddr: BabelAddress = { hex: '0', wall, shelf, volume, page };
  const sH = slotHash(slotAddr, lang);
  const tagged = feistelEncodePhrasePayload(payload, sH);

  return {
    hex: toBase36(tagged),
    wall,
    shelf,
    volume,
    page,
  };
}

export function formatBabelAddress(addr: BabelAddress): string {
  return `${addr.hex} / Ст.${addr.wall} П.${addr.shelf} Т.${addr.volume} Стр.${addr.page}`;
}
