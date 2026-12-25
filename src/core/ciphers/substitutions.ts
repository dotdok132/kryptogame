import {
  ALPHABETS,
  type AlphabetId,
  matchCase,
  normalizeForAlphabet,
} from '../alphabets';
import type { CipherDef } from './types';

const ALPHA_OPTIONS = [
  { value: 'ru33', label: 'RU (33 с Ё)' },
  { value: 'ru32', label: 'RU (32 без Ё)' },
  { value: 'en26', label: 'EN (26)' },
  { value: 'uk33', label: 'UK (33)' },
  { value: 'tok14', label: 'Toki Pona (14)' },
];

function getAlpha(params: Record<string, string>) {
  const id = (params.alpha as AlphabetId) || 'ru33';
  return ALPHABETS[id] ?? ALPHABETS.ru33;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function modInverse(a: number, m: number): number | null {
  const aa = mod(a, m);
  for (let x = 1; x < m; x++) {
    if ((aa * x) % m === 1) return x;
  }
  return null;
}

export function caesarTransform(input: string, shift: number, alphaId: AlphabetId): string {
  const alpha = ALPHABETS[alphaId] ?? ALPHABETS.ru33;
  const len = alpha.chars.length;
  let out = '';
  for (const ch of input) {
    const norm = normalizeForAlphabet(ch, alpha);
    const idx = alpha.chars.indexOf(norm);
    if (idx === -1) {
      out += ch;
    } else {
      out += matchCase(alpha.chars[mod(idx + shift, len)], ch);
    }
  }
  return out;
}

function vigenereTransform(
  input: string,
  key: string,
  alphaId: AlphabetId,
  direction: 1 | -1,
  beaufort = false,
): string {
  const alpha = ALPHABETS[alphaId] ?? ALPHABETS.ru33;
  const len = alpha.chars.length;
  const keyIndices: number[] = [];
  for (const ch of key) {
    const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
    if (idx !== -1) keyIndices.push(idx);
  }
  if (keyIndices.length === 0) return input;

  let ki = 0;
  let out = '';
  for (const ch of input) {
    const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
    if (idx === -1) {
      out += ch;
    } else {
      const k = keyIndices[ki % keyIndices.length];
      const nextIdx = beaufort ? mod(k - idx, len) : mod(idx + direction * k, len);
      out += matchCase(alpha.chars[nextIdx], ch);
      ki++;
    }
  }
  return out;
}

function autokeyTransform(input: string, key: string, alphaId: AlphabetId, decode: boolean): string {
  const alpha = ALPHABETS[alphaId] ?? ALPHABETS.ru33;
  const len = alpha.chars.length;
  const stream: number[] = [];
  for (const ch of key) {
    const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
    if (idx !== -1) stream.push(idx);
  }
  if (stream.length === 0) return input;

  let ki = 0;
  let out = '';
  for (const ch of input) {
    const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
    if (idx === -1) {
      out += ch;
    } else {
      const k = stream[ki];
      const nextIdx = decode ? mod(idx - k, len) : mod(idx + k, len);
      stream.push(decode ? nextIdx : idx);
      out += matchCase(alpha.chars[nextIdx], ch);
      ki++;
    }
  }
  return out;
}

function buildPolybiusGrid(alphaId: AlphabetId, key = ''): { grid: string; size: number } {
  const base =
    alphaId === 'en26'
      ? 'ABCDEFGHIKLMNOPQRSTUVWXYZ'
      : alphaId === 'ru32'
        ? 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
        : 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  const size = alphaId === 'en26' ? 5 : 6;
  const seen = new Set<string>();
  let grid = '';
  for (const raw of (key + base).toUpperCase()) {
    const ch = alphaId === 'en26' && raw === 'J' ? 'I' : raw;
    if (base.includes(ch) && !seen.has(ch)) {
      seen.add(ch);
      grid += ch;
    }
  }
  return { grid, size };
}

function polybiusEncode(input: string, alphaId: AlphabetId, key = ''): string {
  const { grid, size } = buildPolybiusGrid(alphaId, key);
  const out: string[] = [];
  for (const raw of input) {
    const ch = alphaId === 'en26' && raw.toUpperCase() === 'J' ? 'I' : raw.toUpperCase();
    const idx = grid.indexOf(ch);
    if (idx !== -1) {
      const r = Math.floor(idx / size) + 1;
      const c = (idx % size) + 1;
      out.push(`${r}${c}`);
    } else if (raw === ' ') {
      out.push('/');
    }
  }
  return out.join(' ');
}

function polybiusDecode(input: string, alphaId: AlphabetId, key = ''): string {
  const { grid, size } = buildPolybiusGrid(alphaId, key);
  const tokens = input.trim().split(/[\s,-]+/);
  let out = '';
  for (const tok of tokens) {
    if (tok === '/') {
      out += ' ';
      continue;
    }
    if (/^\d{2}$/.test(tok)) {
      const r = Number(tok[0]) - 1;
      const c = Number(tok[1]) - 1;
      if (r >= 0 && r < size && c >= 0 && c < size) {
        const ch = grid[r * size + c];
        if (ch) out += ch;
      }
    } else if (/^\d{4,}$/.test(tok) && tok.length % 2 === 0) {
      for (let i = 0; i < tok.length; i += 2) {
        const r = Number(tok[i]) - 1;
        const c = Number(tok[i + 1]) - 1;
        if (r >= 0 && r < size && c >= 0 && c < size) {
          const ch = grid[r * size + c];
          if (ch) out += ch;
        }
      }
    }
  }
  return out;
}

function playfairMatrix(key: string, alphaId: AlphabetId): { matrix: string; rows: number; cols: number } {
  const isRu = alphaId !== 'en26';
  const base = isRu
    ? 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
    : 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
  const rows = isRu ? 4 : 5;
  const cols = isRu ? 8 : 5;
  const seen = new Set<string>();
  let matrix = '';
  for (const raw of (key + base).toUpperCase()) {
    let ch = raw;
    if (isRu && ch === 'Ё') ch = 'Е';
    if (!isRu && ch === 'J') ch = 'I';
    if (base.includes(ch) && !seen.has(ch)) {
      seen.add(ch);
      matrix += ch;
    }
  }
  return { matrix, rows, cols };
}

function playfairTransform(input: string, key: string, alphaId: AlphabetId, decode: boolean): string {
  const { matrix, rows, cols } = playfairMatrix(key, alphaId);
  const isRu = alphaId !== 'en26';
  const filler = isRu ? 'Х' : 'X';
  const letters: string[] = [];
  for (const raw of input.toUpperCase()) {
    let ch = raw;
    if (isRu && ch === 'Ё') ch = 'Е';
    if (!isRu && ch === 'J') ch = 'I';
    if (matrix.includes(ch)) letters.push(ch);
  }
  const pairs: [string, string][] = [];
  for (let i = 0; i < letters.length; ) {
    const a = letters[i];
    const b = letters[i + 1];
    if (!b) {
      pairs.push([a, filler]);
      i += 1;
    } else if (!decode && a === b) {
      pairs.push([a, filler]);
      i += 1;
    } else {
      pairs.push([a, b]);
      i += 2;
    }
  }
  const d = decode ? -1 : 1;
  let out = '';
  for (const [a, b] of pairs) {
    const ia = matrix.indexOf(a);
    const ib = matrix.indexOf(b);
    const ra = Math.floor(ia / cols);
    const ca = ia % cols;
    const rb = Math.floor(ib / cols);
    const cb = ib % cols;
    if (ra === rb) {
      out += matrix[ra * cols + mod(ca + d, cols)];
      out += matrix[rb * cols + mod(cb + d, cols)];
    } else if (ca === cb) {
      out += matrix[mod(ra + d, rows) * cols + ca];
      out += matrix[mod(rb + d, rows) * cols + cb];
    } else {
      out += matrix[ra * cols + cb];
      out += matrix[rb * cols + ca];
    }
  }
  return out;
}

const BACON_EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BACON_RU = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';

function baconEncode(input: string, pairA: string, pairB: string, alphaId: AlphabetId): string {
  const isRu = alphaId !== 'en26';
  const alpha = isRu ? BACON_RU : BACON_EN;
  const out: string[] = [];
  for (const raw of input.toUpperCase()) {
    const ch = isRu && raw === 'Ё' ? 'Е' : raw;
    const idx = alpha.indexOf(ch);
    if (idx === -1) {
      if (raw === ' ') out.push('/');
      continue;
    }
    const bits = idx.toString(2).padStart(5, '0');
    out.push(bits.replace(/0/g, pairA).replace(/1/g, pairB));
  }
  return out.join(' ');
}

function baconDecode(input: string, pairA: string, pairB: string, alphaId: AlphabetId): string {
  const isRu = alphaId !== 'en26';
  const alpha = isRu ? BACON_RU : BACON_EN;
  const a = (pairA || 'A')[0];
  const b = (pairB || 'B')[0];
  const cleanTokens = input.replace(/\//g, ' / ').trim().split(/\s+/);
  let out = '';
  for (const tok of cleanTokens) {
    if (tok === '/') {
      out += ' ';
      continue;
    }
    const bits = tok
      .toUpperCase()
      .split('')
      .filter((c) => c === a.toUpperCase() || c === b.toUpperCase())
      .map((c) => (c === a.toUpperCase() ? '0' : '1'))
      .join('');
    for (let i = 0; i + 5 <= bits.length; i += 5) {
      const idx = parseInt(bits.slice(i, i + 5), 2);
      if (idx < alpha.length) out += alpha[idx];
    }
  }
  return out;
}

export const SUBSTITUTION_CIPHERS: CipherDef[] = [
  {
    id: 'caesar',
    name: 'Цезарь',
    aliases: ['caesar', 'shift', 'сдвиг', 'rot'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'shift', label: 'Сдвиг', type: 'number', defaultValue: '3' },
      { key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => caesarTransform(input, Number(p.shift) || 0, (p.alpha as AlphabetId) || 'ru33'),
    decode: (input, p) => caesarTransform(input, -(Number(p.shift) || 0), (p.alpha as AlphabetId) || 'ru33'),
  },
  {
    id: 'rot13',
    name: 'ROT13',
    aliases: ['rot13', 'рот13'],
    category: 'substitution',
    supportsEncode: true,
    params: [],
    encode: (input) => caesarTransform(input, 13, 'en26'),
    decode: (input) => caesarTransform(input, 13, 'en26'),
  },
  {
    id: 'rot47',
    name: 'ROT47',
    aliases: ['rot47', 'ascii shift'],
    category: 'substitution',
    supportsEncode: true,
    params: [],
    encode: (input) =>
      input
        .split('')
        .map((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 33 && code <= 126 ? String.fromCharCode(33 + ((code - 33 + 47) % 94)) : ch;
        })
        .join(''),
    decode: (input) =>
      input
        .split('')
        .map((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 33 && code <= 126 ? String.fromCharCode(33 + ((code - 33 + 47) % 94)) : ch;
        })
        .join(''),
  },
  {
    id: 'atbash',
    name: 'Атбаш',
    aliases: ['atbash', 'mirror', 'зеркальный'],
    category: 'substitution',
    supportsEncode: true,
    params: [{ key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS }],
    encode: (input, p) => {
      const alpha = getAlpha(p);
      const len = alpha.chars.length;
      return Array.from(input)
        .map((ch) => {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          return idx === -1 ? ch : matchCase(alpha.chars[len - 1 - idx], ch);
        })
        .join('');
    },
    decode: (input, p) => {
      const alpha = getAlpha(p);
      const len = alpha.chars.length;
      return Array.from(input)
        .map((ch) => {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          return idx === -1 ? ch : matchCase(alpha.chars[len - 1 - idx], ch);
        })
        .join('');
    },
  },
  {
    id: 'affine',
    name: 'Аффинный шифр',
    aliases: ['affine', 'ax+b'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'a', label: 'a (взаимно просто с M)', type: 'number', defaultValue: '5' },
      { key: 'b', label: 'b', type: 'number', defaultValue: '8' },
      { key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => {
      const alpha = getAlpha(p);
      const m = alpha.chars.length;
      const a = Number(p.a) || 1;
      const b = Number(p.b) || 0;
      if (modInverse(a, m) === null) return `[Ошибка: a=${a} не взаимно просто с ${m}]`;
      return Array.from(input)
        .map((ch) => {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          return idx === -1 ? ch : matchCase(alpha.chars[mod(a * idx + b, m)], ch);
        })
        .join('');
    },
    decode: (input, p) => {
      const alpha = getAlpha(p);
      const m = alpha.chars.length;
      const a = Number(p.a) || 1;
      const b = Number(p.b) || 0;
      const inv = modInverse(a, m);
      if (inv === null) return `[Ошибка: нет обратного для a=${a} mod ${m}]`;
      return Array.from(input)
        .map((ch) => {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          return idx === -1 ? ch : matchCase(alpha.chars[mod(inv * (idx - b), m)], ch);
        })
        .join('');
    },
  },
  {
    id: 'vigenere',
    name: 'Виженер',
    aliases: ['vigenere', 'виженер', 'полиалфавитный'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ', type: 'text', defaultValue: 'КЛЮЧ', placeholder: 'Слово-ключ' },
      { key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => vigenereTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', 1),
    decode: (input, p) => vigenereTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', -1),
  },
  {
    id: 'beaufort',
    name: 'Бофорт',
    aliases: ['beaufort', 'бофор'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ', type: 'text', defaultValue: 'КЛЮЧ' },
      { key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => vigenereTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', -1, true),
    decode: (input, p) => vigenereTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', -1, true),
  },
  {
    id: 'autokey',
    name: 'Автоключ (Autokey)',
    aliases: ['autokey', 'автоключ'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Начальный ключ', type: 'text', defaultValue: 'КЛЮЧ' },
      { key: 'alpha', label: 'Алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => autokeyTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', false),
    decode: (input, p) => autokeyTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru33', true),
  },
  {
    id: 'polybius',
    name: 'Квадрат Полибия',
    aliases: ['polybius', 'полибий', 'сетка'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ (необязательно)', type: 'text', defaultValue: '' },
      {
        key: 'alpha',
        label: 'Сетка',
        type: 'select',
        defaultValue: 'ru33',
        options: [
          { value: 'ru33', label: 'RU 6x6' },
          { value: 'ru32', label: 'RU 6x6 (без Ё)' },
          { value: 'en26', label: 'EN 5x5' },
        ],
      },
    ],
    encode: (input, p) => polybiusEncode(input, (p.alpha as AlphabetId) || 'ru33', p.key || ''),
    decode: (input, p) => polybiusDecode(input, (p.alpha as AlphabetId) || 'ru33', p.key || ''),
  },
  {
    id: 'bacon',
    name: 'Шифр Бэкона',
    aliases: ['bacon', 'бэкон', 'ababa', '5-bit'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'a', label: 'Символ 0', type: 'text', defaultValue: 'A' },
      { key: 'b', label: 'Символ 1', type: 'text', defaultValue: 'B' },
      {
        key: 'alpha',
        label: 'Алфавит',
        type: 'select',
        defaultValue: 'en26',
        options: [
          { value: 'en26', label: 'EN (26)' },
          { value: 'ru32', label: 'RU (32)' },
        ],
      },
    ],
    encode: (input, p) => baconEncode(input, p.a || 'A', p.b || 'B', (p.alpha as AlphabetId) || 'en26'),
    decode: (input, p) => baconDecode(input, p.a || 'A', p.b || 'B', (p.alpha as AlphabetId) || 'en26'),
  },
  {
    id: 'playfair',
    name: 'Плейфер (Playfair)',
    aliases: ['playfair', 'плейфер', 'биграммный'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ', type: 'text', defaultValue: 'КЛЮЧ' },
      {
        key: 'alpha',
        label: 'Таблица',
        type: 'select',
        defaultValue: 'ru32',
        options: [
          { value: 'ru32', label: 'RU 4x8' },
          { value: 'en26', label: 'EN 5x5' },
        ],
      },
    ],
    encode: (input, p) => playfairTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru32', false),
    decode: (input, p) => playfairTransform(input, p.key || '', (p.alpha as AlphabetId) || 'ru32', true),
  },
  {
    id: 'bifid',
    name: 'Бифид (Bifid)',
    aliases: ['bifid', 'бифид', 'деластель'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'key', label: 'Ключ', type: 'text', defaultValue: '' },
      {
        key: 'alpha',
        label: 'Сетка',
        type: 'select',
        defaultValue: 'en26',
        options: [
          { value: 'en26', label: 'EN 5x5' },
          { value: 'ru32', label: 'RU 6x6' },
        ],
      },
    ],
    encode: (input, p) => {
      const alphaId = (p.alpha as AlphabetId) || 'en26';
      const { grid, size } = buildPolybiusGrid(alphaId, p.key || '');
      const rows: number[] = [];
      const cols: number[] = [];
      for (const raw of input.toUpperCase()) {
        const ch = alphaId === 'en26' && raw === 'J' ? 'I' : raw;
        const idx = grid.indexOf(ch);
        if (idx !== -1) {
          rows.push(Math.floor(idx / size));
          cols.push(idx % size);
        }
      }
      const stream = [...rows, ...cols];
      let out = '';
      for (let i = 0; i < stream.length; i += 2) {
        out += grid[stream[i] * size + stream[i + 1]] ?? '';
      }
      return out;
    },
    decode: (input, p) => {
      const alphaId = (p.alpha as AlphabetId) || 'en26';
      const { grid, size } = buildPolybiusGrid(alphaId, p.key || '');
      const stream: number[] = [];
      for (const raw of input.toUpperCase()) {
        const ch = alphaId === 'en26' && raw === 'J' ? 'I' : raw;
        const idx = grid.indexOf(ch);
        if (idx !== -1) {
          stream.push(Math.floor(idx / size), idx % size);
        }
      }
      const half = Math.floor(stream.length / 2);
      let out = '';
      for (let i = 0; i < half; i++) {
        out += grid[stream[i] * size + stream[half + i]] ?? '';
      }
      return out;
    },
  },
  {
    id: 'nihilist',
    name: 'Шифр нигилистов',
    aliases: ['nihilist', 'нигилист'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'gridKey', label: 'Ключ таблицы', type: 'text', defaultValue: '' },
      { key: 'key', label: 'Слово-гамма', type: 'text', defaultValue: 'КОД' },
      {
        key: 'alpha',
        label: 'Сетка',
        type: 'select',
        defaultValue: 'ru32',
        options: [
          { value: 'ru32', label: 'RU 6x6' },
          { value: 'en26', label: 'EN 5x5' },
        ],
      },
    ],
    encode: (input, p) => {
      const alphaId = (p.alpha as AlphabetId) || 'ru32';
      const textNums = polybiusEncode(input, alphaId, p.gridKey || '')
        .split(/\s+/)
        .filter((t) => /^\d{2}$/.test(t))
        .map(Number);
      const keyNums = polybiusEncode(p.key || 'А', alphaId, p.gridKey || '')
        .split(/\s+/)
        .filter((t) => /^\d{2}$/.test(t))
        .map(Number);
      if (keyNums.length === 0) return input;
      return textNums.map((n, i) => n + keyNums[i % keyNums.length]).join(' ');
    },
    decode: (input, p) => {
      const alphaId = (p.alpha as AlphabetId) || 'ru32';
      const keyNums = polybiusEncode(p.key || 'А', alphaId, p.gridKey || '')
        .split(/\s+/)
        .filter((t) => /^\d{2}$/.test(t))
        .map(Number);
      if (keyNums.length === 0) return input;
      const nums = input.trim().split(/[\s,-]+/).map(Number).filter((n) => !Number.isNaN(n));
      const pairs = nums.map((n, i) => String(n - keyNums[i % keyNums.length]).padStart(2, '0'));
      return polybiusDecode(pairs.join(' '), alphaId, p.gridKey || '');
    },
  },
  {
    id: 'substitution',
    name: 'Моноалфавитная замена',
    aliases: ['substitution', 'подстановка', 'simple'],
    category: 'substitution',
    supportsEncode: true,
    params: [
      { key: 'map', label: 'Алфавит замены', type: 'text', defaultValue: '', placeholder: 'Полный алфавит в новом порядке' },
      { key: 'alpha', label: 'Исходный алфавит', type: 'select', defaultValue: 'ru33', options: ALPHA_OPTIONS },
    ],
    encode: (input, p) => {
      const alpha = getAlpha(p);
      const target = (p.map || '').toUpperCase();
      if (target.length < alpha.chars.length) return '[Укажите полный алфавит замены]';
      return Array.from(input)
        .map((ch) => {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          return idx === -1 ? ch : matchCase(target[idx], ch);
        })
        .join('');
    },
    decode: (input, p) => {
      const alpha = getAlpha(p);
      const target = (p.map || '').toUpperCase();
      if (target.length < alpha.chars.length) return '[Укажите полный алфавит замены]';
      return Array.from(input)
        .map((ch) => {
          const idx = target.indexOf(ch.toUpperCase());
          return idx === -1 ? ch : matchCase(alpha.chars[idx], ch);
        })
        .join('');
    },
  },
  {
    id: 'pigpen',
    name: 'Масонский (Pigpen, текстовая нотация)',
    aliases: ['pigpen', 'masonic', 'свиной загон', 'масонский'],
    category: 'substitution',
    supportsEncode: true,
    params: [],
    encode: (input) => {
      const map: Record<string, string> = {
        A: '┘', B: '⊔', C: '└', D: '⊐', E: '□', F: '⊏', G: '┐', H: '⊓', I: '┌',
        J: '┘•', K: '⊔•', L: '└•', M: '⊐•', N: '□•', O: '⊏•', P: '┐•', Q: '⊓•', R: '┌•',
        S: '∨', T: '>', U: '<', V: '∧', W: '∨•', X: '>•', Y: '<•', Z: '∧•',
      };
      return input
        .toUpperCase()
        .split('')
        .map((c) => map[c] ?? c)
        .join(' ');
    },
    decode: (input) => {
      const inv: Record<string, string> = {
        '┘': 'A', '⊔': 'B', '└': 'C', '⊐': 'D', '□': 'E', '⊏': 'F', '┐': 'G', '⊓': 'H', '┌': 'I',
        '┘•': 'J', '⊔•': 'K', '└•': 'L', '⊐•': 'M', '□•': 'N', '⊏•': 'O', '┐•': 'P', '⊓•': 'Q', '┌•': 'R',
        '∨': 'S', '>': 'T', '<': 'U', '∧': 'V', '∨•': 'W', '>•': 'X', '<•': 'Y', '∧•': 'Z',
      };
      return input
        .trim()
        .split(/\s+/)
        .map((tok) => inv[tok] ?? tok)
        .join('');
    },
  },
];
