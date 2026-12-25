import type { CipherDef } from './types';

function railFenceEncode(text: string, rails: number): string {
  const r = Math.max(2, Math.floor(rails));
  const chars = Array.from(text);
  const rows: string[][] = Array.from({ length: r }, () => []);
  let row = 0;
  let dir = 1;
  for (const ch of chars) {
    rows[row].push(ch);
    if (row === 0) dir = 1;
    else if (row === r - 1) dir = -1;
    row += dir;
  }
  return rows.map((x) => x.join('')).join('');
}

function railFenceDecode(text: string, rails: number): string {
  const r = Math.max(2, Math.floor(rails));
  const chars = Array.from(text);
  const n = chars.length;
  if (n === 0) return '';
  const pattern: number[] = [];
  let row = 0;
  let dir = 1;
  for (let i = 0; i < n; i++) {
    pattern.push(row);
    if (row === 0) dir = 1;
    else if (row === r - 1) dir = -1;
    row += dir;
  }
  const counts = new Array(r).fill(0);
  for (const p of pattern) counts[p]++;
  const rows: string[][] = [];
  let pos = 0;
  for (let i = 0; i < r; i++) {
    rows.push(chars.slice(pos, pos + counts[i]));
    pos += counts[i];
  }
  const idx = new Array(r).fill(0);
  return pattern.map((p) => rows[p][idx[p]++]).join('');
}

function columnarOrder(key: string): number[] {
  const clean = key.toUpperCase();
  const pairs = Array.from(clean).map((ch, i) => ({ ch, i }));
  pairs.sort((a, b) => (a.ch === b.ch ? a.i - b.i : a.ch.localeCompare(b.ch)));
  return pairs.map((p) => p.i);
}

function columnarEncode(text: string, key: string): string {
  const k = key.trim();
  if (!k) return text;
  const cols = k.length;
  const chars = Array.from(text);
  const rows = Math.ceil(chars.length / cols);
  const order = columnarOrder(k);
  let out = '';
  for (const c of order) {
    for (let r = 0; r < rows; r++) {
      const idx = r * cols + c;
      if (idx < chars.length) out += chars[idx];
    }
  }
  return out;
}

function columnarDecode(text: string, key: string): string {
  const k = key.trim();
  if (!k) return text;
  const cols = k.length;
  const chars = Array.from(text);
  const n = chars.length;
  const rows = Math.ceil(n / cols);
  const order = columnarOrder(k);
  const grid: string[][] = Array.from({ length: rows }, () => new Array(cols).fill(''));

  let pos = 0;
  for (const c of order) {
    const colLen = c < n % cols || n % cols === 0 ? rows : rows - 1;
    for (let r = 0; r < colLen; r++) {
      if (pos < n) grid[r][c] = chars[pos++];
    }
  }
  let out = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out += grid[r][c];
    }
  }
  return out;
}

export const TRANSPOSITION_CIPHERS: CipherDef[] = [
  {
    id: 'railfence',
    name: 'Рельсовая изгородь (Rail Fence)',
    aliases: ['railfence', 'zigzag', 'изгородь', 'зигзаг'],
    category: 'transposition',
    supportsEncode: true,
    params: [{ key: 'rails', label: 'Рельсы', type: 'number', defaultValue: '3' }],
    encode: (input, p) => railFenceEncode(input, Number(p.rails) || 3),
    decode: (input, p) => railFenceDecode(input, Number(p.rails) || 3),
  },
  {
    id: 'scytale',
    name: 'Скитала (Scytale)',
    aliases: ['scytale', 'скитала', 'цилиндр'],
    category: 'transposition',
    supportsEncode: true,
    params: [{ key: 'cols', label: 'Диаметр (столбцов)', type: 'number', defaultValue: '4' }],
    encode: (input, p) => {
      const cols = Math.max(2, Number(p.cols) || 4);
      const chars = Array.from(input);
      const rows = Math.ceil(chars.length / cols);
      let out = '';
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const idx = r * cols + c;
          if (idx < chars.length) out += chars[idx];
        }
      }
      return out;
    },
    decode: (input, p) => {
      const cols = Math.max(2, Number(p.cols) || 4);
      const chars = Array.from(input);
      const n = chars.length;
      const rows = Math.ceil(n / cols);
      const rem = n % cols;
      const grid: string[][] = Array.from({ length: rows }, () => new Array(cols).fill(''));
      let pos = 0;
      for (let c = 0; c < cols; c++) {
        const len = rem === 0 || c < rem ? rows : rows - 1;
        for (let r = 0; r < len; r++) grid[r][c] = chars[pos++];
      }
      return grid.flat().join('');
    },
  },
  {
    id: 'columnar',
    name: 'Столбцовая перестановка',
    aliases: ['columnar', 'перестановка', 'табличный'],
    category: 'transposition',
    supportsEncode: true,
    params: [{ key: 'key', label: 'Ключ', type: 'text', defaultValue: 'КЛЮЧ' }],
    encode: (input, p) => columnarEncode(input, p.key || 'КЛЮЧ'),
    decode: (input, p) => columnarDecode(input, p.key || 'КЛЮЧ'),
  },
  {
    id: 'reverse',
    name: 'Разворот (Reverse)',
    aliases: ['reverse', 'разворот', 'зеркало'],
    category: 'transposition',
    supportsEncode: true,
    params: [
      {
        key: 'mode',
        label: 'Режим',
        type: 'select',
        defaultValue: 'chars',
        options: [
          { value: 'chars', label: 'Символы' },
          { value: 'words', label: 'Слова' },
          { value: 'eachWord', label: 'Внутри слов' },
          { value: 'lines', label: 'Строки' },
        ],
      },
    ],
    encode: (input, p) => {
      if (p.mode === 'words') return input.split(/(\s+)/).reverse().join('');
      if (p.mode === 'eachWord')
        return input
          .split(/(\s+)/)
          .map((t) => (/\s+/.test(t) ? t : Array.from(t).reverse().join('')))
          .join('');
      if (p.mode === 'lines') return input.split('\n').reverse().join('\n');
      return Array.from(input).reverse().join('');
    },
    decode: (input, p) => {
      if (p.mode === 'words') return input.split(/(\s+)/).reverse().join('');
      if (p.mode === 'eachWord')
        return input
          .split(/(\s+)/)
          .map((t) => (/\s+/.test(t) ? t : Array.from(t).reverse().join('')))
          .join('');
      if (p.mode === 'lines') return input.split('\n').reverse().join('\n');
      return Array.from(input).reverse().join('');
    },
  },
  {
    id: 'anagram-sort',
    name: 'Сортировка символов / анаграмма',
    aliases: ['anagram', 'анаграмма', 'sort'],
    category: 'transposition',
    supportsEncode: false,
    params: [
      {
        key: 'strip',
        label: 'Убрать пробелы и знаки',
        type: 'select',
        defaultValue: 'yes',
        options: [
          { value: 'yes', label: 'Да' },
          { value: 'no', label: 'Нет' },
        ],
      },
    ],
    decode: (input, p) => {
      const cleaned = p.strip === 'yes' ? input.replace(/[^\p{L}\p{N}]/gu, '') : input;
      return Array.from(cleaned)
        .sort((a, b) => a.localeCompare(b))
        .join('');
    },
  },
];
