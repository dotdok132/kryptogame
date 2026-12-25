import type { CipherDef } from './types';

const enc = new TextEncoder();
const dec = new TextDecoder();

function bytesToBase64Utf8(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function base64ToBytesUtf8(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58Encode(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  let num = 0n;
  for (const b of bytes) num = (num << 8n) | BigInt(b);
  let out = '';
  while (num > 0n) {
    out = B58[Number(num % 58n)] + out;
    num /= 58n;
  }
  for (const b of bytes) {
    if (b === 0) out = '1' + out;
    else break;
  }
  return out;
}

function base58Decode(input: string): Uint8Array {
  const clean = input.trim();
  if (!clean) return new Uint8Array(0);
  let num = 0n;
  for (const ch of clean) {
    const idx = B58.indexOf(ch);
    if (idx === -1) throw new Error('Invalid Base58 char');
    num = num * 58n + BigInt(idx);
  }
  const bytes: number[] = [];
  while (num > 0n) {
    bytes.unshift(Number(num & 0xffn));
    num >>= 8n;
  }
  for (const ch of clean) {
    if (ch === '1') bytes.unshift(0);
    else break;
  }
  return new Uint8Array(bytes);
}

function ascii85Encode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const rem = Math.min(4, bytes.length - i);
    let val = 0;
    for (let j = 0; j < 4; j++) {
      val = val * 256 + (j < rem ? bytes[i + j] : 0);
    }
    if (rem === 4 && val === 0) {
      out += 'z';
      continue;
    }
    const block: string[] = new Array(5);
    for (let j = 4; j >= 0; j--) {
      block[j] = String.fromCharCode((val % 85) + 33);
      val = Math.floor(val / 85);
    }
    out += block.slice(0, rem + 1).join('');
  }
  return out;
}

function ascii85Decode(input: string): Uint8Array {
  const clean = input.replace(/^<~|~>$/g, '').replace(/\s+/g, '');
  const out: number[] = [];
  let i = 0;
  while (i < clean.length) {
    if (clean[i] === 'z') {
      out.push(0, 0, 0, 0);
      i++;
      continue;
    }
    const chunk = clean.slice(i, i + 5);
    const pad = 5 - chunk.length;
    const padded = chunk + 'u'.repeat(pad);
    let val = 0;
    for (let j = 0; j < 5; j++) {
      val = val * 85 + (padded.charCodeAt(j) - 33);
    }
    const bytes = [(val >>> 24) & 255, (val >>> 16) & 255, (val >>> 8) & 255, val & 255];
    out.push(...bytes.slice(0, 4 - pad));
    i += chunk.length;
  }
  return new Uint8Array(out);
}

function parseHexBytes(input: string): Uint8Array {
  const clean = input.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array, sep = ' '): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(sep);
}

export function xorBytes(data: Uint8Array, key: Uint8Array): Uint8Array {
  if (key.length === 0) return data;
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length];
  return out;
}

export const ENCODING_CIPHERS: CipherDef[] = [
  {
    id: 'base64',
    name: 'Base64 (UTF-8)',
    aliases: ['base64', 'b64', 'база64'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => bytesToBase64Utf8(enc.encode(input)),
    decode: (input) => {
      try {
        return dec.decode(base64ToBytesUtf8(input));
      } catch {
        return '[Ошибка Base64]';
      }
    },
  },
  {
    id: 'base32',
    name: 'Base32',
    aliases: ['base32', 'b32', 'totp'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => base32Encode(enc.encode(input)),
    decode: (input) => {
      try {
        return dec.decode(base32Decode(input));
      } catch {
        return '[Ошибка Base32]';
      }
    },
  },
  {
    id: 'base58',
    name: 'Base58',
    aliases: ['base58', 'b58', 'btc'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => base58Encode(enc.encode(input)),
    decode: (input) => {
      try {
        return dec.decode(base58Decode(input));
      } catch {
        return '[Ошибка Base58]';
      }
    },
  },
  {
    id: 'ascii85',
    name: 'ASCII85 / Base85',
    aliases: ['ascii85', 'base85', 'a85'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => ascii85Encode(enc.encode(input)),
    decode: (input) => {
      try {
        return dec.decode(ascii85Decode(input));
      } catch {
        return '[Ошибка ASCII85]';
      }
    },
  },
  {
    id: 'hex',
    name: 'Hex (шестнадцатеричный)',
    aliases: ['hex', 'base16', 'хекс', '16'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => bytesToHex(enc.encode(input), ' '),
    decode: (input) => dec.decode(parseHexBytes(input)),
  },
  {
    id: 'binary',
    name: 'Binary (двоичный, UTF-8)',
    aliases: ['binary', 'bin', 'двоичный', '01'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) =>
      Array.from(enc.encode(input))
        .map((b) => b.toString(2).padStart(8, '0'))
        .join(' '),
    decode: (input) => {
      const clean = input.replace(/[^01]/g, '');
      const bytes: number[] = [];
      for (let i = 0; i + 8 <= clean.length; i += 8) {
        bytes.push(parseInt(clean.slice(i, i + 8), 2));
      }
      return dec.decode(new Uint8Array(bytes));
    },
  },
  {
    id: 'octal',
    name: 'Octal (восьмеричный)',
    aliases: ['octal', 'oct', '8'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) =>
      Array.from(enc.encode(input))
        .map((b) => b.toString(8).padStart(3, '0'))
        .join(' '),
    decode: (input) => {
      const tokens = input.trim().split(/\s+/).filter((t) => /^[0-7]+$/.test(t));
      return dec.decode(new Uint8Array(tokens.map((t) => parseInt(t, 8))));
    },
  },
  {
    id: 'decimal',
    name: 'Decimal / ASCII коды',
    aliases: ['decimal', 'ascii', 'dec', 'коды символов'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => Array.from(enc.encode(input)).join(' '),
    decode: (input) => {
      const nums = input.trim().split(/[\s,]+/).filter((t) => /^\d+$/.test(t)).map(Number);
      if (nums.some((n) => n > 255)) {
        return nums.map((n) => String.fromCodePoint(n)).join('');
      }
      return dec.decode(new Uint8Array(nums));
    },
  },
  {
    id: 'xor',
    name: 'XOR (Hex / UTF-8 ключ)',
    aliases: ['xor', 'ксор', 'побитовый'],
    category: 'encoding',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ (строка или 0xFF)', type: 'text', defaultValue: '0x2A' },
      {
        key: 'ioFormat',
        label: 'Формат входа/выхода',
        type: 'select',
        defaultValue: 'hex',
        options: [
          { value: 'hex', label: 'Decode: Hex -> Text / Encode: Text -> Hex' },
          { value: 'raw', label: 'Сырой UTF-8' },
        ],
      },
    ],
    encode: (input, p) => {
      const keyRaw = p.key || '0x00';
      const keyBytes = /^0x[0-9a-fA-F]+$/i.test(keyRaw)
        ? parseHexBytes(keyRaw)
        : enc.encode(keyRaw);
      const out = xorBytes(enc.encode(input), keyBytes);
      return p.ioFormat === 'raw' ? dec.decode(out) : bytesToHex(out, ' ');
    },
    decode: (input, p) => {
      const keyRaw = p.key || '0x00';
      const keyBytes = /^0x[0-9a-fA-F]+$/i.test(keyRaw)
        ? parseHexBytes(keyRaw)
        : enc.encode(keyRaw);
      const data = p.ioFormat === 'raw' ? enc.encode(input) : parseHexBytes(input);
      return dec.decode(xorBytes(data, keyBytes));
    },
  },
  {
    id: 'urlencode',
    name: 'URL-кодирование',
    aliases: ['url', 'percent', 'uri'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) => encodeURIComponent(input),
    decode: (input) => {
      try {
        return decodeURIComponent(input);
      } catch {
        return '[Ошибка URL decode]';
      }
    },
  },
  {
    id: 'unicode-escape',
    name: 'Unicode Escape (\\uXXXX)',
    aliases: ['unicode', '\\u', 'escape'],
    category: 'encoding',
    supportsEncode: true,
    params: [],
    encode: (input) =>
      Array.from(input)
        .map((ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)
        .join(''),
    decode: (input) =>
      input.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
  },
];
