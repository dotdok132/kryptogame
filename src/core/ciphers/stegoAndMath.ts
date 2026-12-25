import { ALPHABETS, type AlphabetId, normalizeForAlphabet } from '../alphabets';
import type { CipherDef } from './types';

const ZW0 = '\u200b'; // zero-width space -> bit 0
const ZW1 = '\u200c'; // zero-width non-joiner -> bit 1
const ZW_SEP = '\u200d'; // zero-width joiner -> marker

const enc = new TextEncoder();
const dec = new TextDecoder();

export function encodeZeroWidth(cover: string, secret: string): string {
  const bytes = enc.encode(secret);
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  const hidden = ZW_SEP + bits.replace(/0/g, ZW0).replace(/1/g, ZW1) + ZW_SEP;
  if (!cover) return hidden;
  return cover[0] + hidden + cover.slice(1);
}

export function decodeZeroWidth(input: string): string {
  let bits = '';
  for (const ch of input) {
    if (ch === ZW0) bits += '0';
    else if (ch === ZW1) bits += '1';
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  if (bytes.length === 0) return '';
  return dec.decode(new Uint8Array(bytes));
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  if (n % 3 === 0) return n === 3;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export function factorize(n: number): number[] {
  let x = Math.floor(Math.abs(n));
  if (x < 2) return [];
  const factors: number[] = [];
  while (x % 2 === 0) {
    factors.push(2);
    x /= 2;
  }
  for (let d = 3; d * d <= x; d += 2) {
    while (x % d === 0) {
      factors.push(d);
      x /= d;
    }
  }
  if (x > 1) factors.push(x);
  return factors;
}

export function nthPrime(n: number): number {
  const target = Math.max(1, Math.min(20000, Math.floor(n)));
  let count = 0;
  let candidate = 1;
  while (count < target) {
    candidate++;
    if (isPrime(candidate)) count++;
  }
  return candidate;
}

// First 200 decimal digits of Pi after "3."
const PI_DIGITS =
  '14159265358979323846264338327950288419716939937510' +
  '58209749445923078164062862089986280348253421170679' +
  '82148086513282306647093844609550582231725359408128' +
  '48111745028410270193852110555964462294895493038196';

export const STEGO_AND_MATH_CIPHERS: CipherDef[] = [
  {
    id: 'zero-width',
    name: 'Невидимые символы (Zero-Width)',
    aliases: ['zero-width', 'zwsp', 'невидимые', 'стего', 'unicode'],
    category: 'stego',
    supportsEncode: true,
    params: [
      { key: 'cover', label: 'Текст-прикрытие (для encode)', type: 'text', defaultValue: 'ПРИВЕТ' },
    ],
    encode: (input, p) => encodeZeroWidth(p.cover || 'A', input),
    decode: (input) => {
      const res = decodeZeroWidth(input);
      return res || '[Невидимых битов не обнаружено]';
    },
  },
  {
    id: 'extractor',
    name: 'Экстрактор текста (акростих / N-й символ)',
    aliases: ['acrostic', 'акростих', 'extract', 'первые буквы', 'каждая'],
    category: 'stego',
    supportsEncode: false,
    params: [
      {
        key: 'mode',
        label: 'Режим',
        type: 'select',
        defaultValue: 'firstWord',
        options: [
          { value: 'firstWord', label: 'Первые буквы слов' },
          { value: 'lastWord', label: 'Последние буквы слов' },
          { value: 'firstLine', label: 'Первые буквы строк' },
          { value: 'lastLine', label: 'Последние буквы строк' },
          { value: 'everyN', label: 'Каждый N-й символ (без пробелов)' },
          { value: 'upper', label: 'Только заглавные буквы' },
          { value: 'digits', label: 'Только цифры' },
          { value: 'primes', label: 'Символы на простых позициях (1-based)' },
        ],
      },
      { key: 'n', label: 'Шаг N / индекс', type: 'number', defaultValue: '2' },
    ],
    decode: (input, p) => {
      const mode = p.mode || 'firstWord';
      if (mode === 'firstWord') {
        return input
          .split(/\s+/)
          .map((w) => w.replace(/^[^\p{L}\p{N}]+/u, '')[0] ?? '')
          .join('');
      }
      if (mode === 'lastWord') {
        return input
          .split(/\s+/)
          .map((w) => {
            const c = w.replace(/[^\p{L}\p{N}]+$/u, '');
            return c[c.length - 1] ?? '';
          })
          .join('');
      }
      if (mode === 'firstLine') {
        return input
          .split('\n')
          .map((l) => l.trim()[0] ?? '')
          .join('');
      }
      if (mode === 'lastLine') {
        return input
          .split('\n')
          .map((l) => {
            const t = l.trim();
            return t[t.length - 1] ?? '';
          })
          .join('');
      }
      if (mode === 'everyN') {
        const n = Math.max(1, Number(p.n) || 2);
        const chars = Array.from(input.replace(/\s+/g, ''));
        return chars.filter((_, i) => (i + 1) % n === 0).join('');
      }
      if (mode === 'upper') {
        return Array.from(input)
          .filter((ch) => /\p{Lu}/u.test(ch))
          .join('');
      }
      if (mode === 'digits') {
        return input.replace(/\D/g, '');
      }
      if (mode === 'primes') {
        const chars = Array.from(input.replace(/\s+/g, ''));
        return chars.filter((_, i) => isPrime(i + 1)).join('');
      }
      return input;
    },
  },
  {
    id: 'book-cipher',
    name: 'Книжный шифр (строка:слово:буква)',
    aliases: ['book', 'книжный', 'оттава', 'ottendorf'],
    category: 'stego',
    supportsEncode: false,
    params: [
      { key: 'reference', label: 'Текст-ключ (книга / отрывок)', type: 'textarea', defaultValue: '', placeholder: 'Вставьте текст-книгу' },
      {
        key: 'format',
        label: 'Формат координат',
        type: 'select',
        defaultValue: 'lwc',
        options: [
          { value: 'lwc', label: 'строка:слово:буква (1-based)' },
          { value: 'wc', label: 'слово:буква (1-based)' },
          { value: 'c', label: 'индекс символа (1-based, без пробелов)' },
        ],
      },
    ],
    decode: (input, p) => {
      const ref = p.reference || '';
      if (!ref.trim()) return '[Укажите текст-книгу в поле параметра]';
      const fmt = p.format || 'lwc';
      const lines = ref.split('\n').map((l) => l.trim().split(/\s+/).filter(Boolean));
      const words = ref.trim().split(/\s+/).filter(Boolean);
      const compact = Array.from(ref.replace(/\s+/g, ''));

      const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
      let out = '';
      for (const tok of tokens) {
        if (tok === '/') {
          out += ' ';
          continue;
        }
        const parts = tok.split(/[:.\-]/).map(Number);
        if (fmt === 'lwc' && parts.length === 3) {
          const [l, w, c] = parts;
          const word = lines[l - 1]?.[w - 1];
          out += word ? Array.from(word)[c - 1] ?? '?' : '?';
        } else if (fmt === 'wc' && parts.length === 2) {
          const [w, c] = parts;
          const word = words[w - 1];
          out += word ? Array.from(word)[c - 1] ?? '?' : '?';
        } else if (fmt === 'c' && parts.length === 1 && !Number.isNaN(parts[0])) {
          out += compact[parts[0] - 1] ?? '?';
        } else {
          out += '?';
        }
      }
      return out;
    },
  },
  {
    id: 'gematria',
    name: 'Гематрия / сумма букв',
    aliases: ['gematria', 'гематрия', 'cicada', 'primes', 'простые'],
    category: 'math',
    supportsEncode: false,
    params: [
      {
        key: 'alpha',
        label: 'Алфавит',
        type: 'select',
        defaultValue: 'ru33',
        options: [
          { value: 'ru33', label: 'RU (33 с Ё)' },
          { value: 'ru32', label: 'RU (32 без Ё)' },
          { value: 'en26', label: 'EN (26)' },
        ],
      },
      {
        key: 'mode',
        label: 'Режим',
        type: 'select',
        defaultValue: 'sum',
        options: [
          { value: 'sum', label: 'Сумма номеров букв (по словам и всего)' },
          { value: 'primes', label: 'Сопоставить букву с N-м простым числом' },
        ],
      },
    ],
    decode: (input, p) => {
      const alpha = ALPHABETS[(p.alpha as AlphabetId) || 'ru33'] ?? ALPHABETS.ru33;
      const mode = p.mode || 'sum';
      if (mode === 'primes') {
        const words = input.trim().split(/\s+/);
        return words
          .map((w) => {
            let sum = 0;
            const nums: number[] = [];
            for (const ch of w) {
              const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
              if (idx !== -1) {
                const pr = nthPrime(idx + 1);
                nums.push(pr);
                sum += pr;
              }
            }
            return `${w}: [${nums.join(', ')}] сумма=${sum}${isPrime(sum) ? ' (простое)' : ''}`;
          })
          .join('\n');
      }
      const words = input.trim().split(/\s+/);
      let total = 0;
      const lines = words.map((w) => {
        let sum = 0;
        for (const ch of w) {
          const idx = alpha.chars.indexOf(normalizeForAlphabet(ch, alpha));
          if (idx !== -1) sum += idx + 1;
        }
        total += sum;
        return `${w} = ${sum}${isPrime(sum) ? ' (простое)' : ''}`;
      });
      lines.push(`Всего = ${total}${isPrime(total) ? ' (простое)' : ''}`);
      return lines.join('\n');
    },
  },
  {
    id: 'primes-math',
    name: 'Простые числа / Факторизация / Пи',
    aliases: ['prime', 'factor', 'pi', 'простые', 'факторизация', 'пи'],
    category: 'math',
    supportsEncode: false,
    params: [
      {
        key: 'op',
        label: 'Операция',
        type: 'select',
        defaultValue: 'factor',
        options: [
          { value: 'factor', label: 'Разложить числа на множители' },
          { value: 'nthPrime', label: 'N-е простое число' },
          { value: 'piSearch', label: 'Поиск последовательности в числе Пи' },
        ],
      },
    ],
    decode: (input, p) => {
      const op = p.op || 'factor';
      if (op === 'piSearch') {
        const needle = input.replace(/\D/g, '');
        if (!needle) return '[Введите цифры для поиска в Pi]';
        const idx = PI_DIGITS.indexOf(needle);
        return idx === -1
          ? `Не найдено в первых ${PI_DIGITS.length} знаках после запятой.`
          : `Найдено на позиции ${idx + 1} после запятой: ...${PI_DIGITS.slice(Math.max(0, idx - 6), idx)}[${needle}]${PI_DIGITS.slice(idx + needle.length, idx + needle.length + 6)}...`;
      }
      const nums = input.match(/\d+/g)?.map(Number) ?? [];
      if (nums.length === 0) return '[Нет чисел]';
      if (op === 'nthPrime') {
        return nums.map((n) => `P(${n}) = ${nthPrime(n)}`).join('\n');
      }
      return nums
        .map((n) => `${n} = ${factorize(n).join(' × ') || n}${isPrime(n) ? ' (простое)' : ''}`)
        .join('\n');
    },
  },
  {
    id: 'whitespace-bits',
    name: 'Пробелы/табы (Snow / биты в конце строк)',
    aliases: ['snow', 'whitespace', 'пробелы', 'стего'],
    category: 'stego',
    supportsEncode: false,
    params: [],
    decode: (input) => {
      const lines = input.split('\n');
      let bits = '';
      for (const l of lines) {
        const m = l.match(/([ \t]+)$/);
        if (m) {
          for (const ch of m[1]) bits += ch === '\t' ? '1' : '0';
        }
      }
      if (!bits) return '[Хвостовых пробелов/табов не найдено]';
      const bytes: number[] = [];
      for (let i = 0; i + 8 <= bits.length; i += 8) {
        bytes.push(parseInt(bits.slice(i, i + 8), 2));
      }
      return `Биты (${bits.length}): ${bits}\nТекст: ${dec.decode(new Uint8Array(bytes))}`;
    },
  },
];
