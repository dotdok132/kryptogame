import type { CipherDef } from './types';

const MORSE_EN: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '-': '-....-', '/': '-..-.',
};

const MORSE_RU: Record<string, string> = {
  А: '.-', Б: '-...', В: '.--', Г: '--.', Д: '-..', Е: '.', Ж: '...-', З: '--..',
  И: '..', Й: '.---', К: '-.-', Л: '.-..', М: '--', Н: '-.', О: '---', П: '.--.',
  Р: '.-.', С: '...', Т: '-', У: '..-', Ф: '..-.', Х: '....', Ц: '-.-.', Ч: '---.',
  Ш: '----', Щ: '--.-', Ъ: '.--.-.', Ы: '-.--', Ь: '-..-', Э: '..-..', Ю: '..--', Я: '.-.-',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

function invertMap(map: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) out[v] = k;
  return out;
}

const MORSE_EN_INV = invertMap(MORSE_EN);
const MORSE_RU_INV = invertMap(MORSE_RU);

export function morseEncode(text: string, lang: 'ru' | 'en' = 'ru'): string {
  const map = lang === 'ru' ? MORSE_RU : MORSE_EN;
  const words = text
    .toUpperCase()
    .replaceAll('Ё', 'Е')
    .trim()
    .split(/\s+/);
  return words
    .map((w) =>
      Array.from(w)
        .map((ch) => map[ch] ?? '')
        .filter(Boolean)
        .join(' '),
    )
    .join(' / ');
}

export function morseDecode(text: string, lang: 'ru' | 'en' = 'ru'): string {
  const inv = lang === 'ru' ? MORSE_RU_INV : MORSE_EN_INV;
  return text
    .replace(/\u2014|\u2013|−/g, '-')
    .replace(/·|•/g, '.')
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((tok) => inv[tok] ?? '?')
        .join(''),
    )
    .join(' ');
}

const MULTI_TAP_EN: Record<string, string> = {
  A: '2', B: '22', C: '222', D: '3', E: '33', F: '333',
  G: '4', H: '44', I: '444', J: '5', K: '55', L: '555',
  M: '6', N: '66', O: '666', P: '7', Q: '77', R: '777', S: '7777',
  T: '8', U: '88', V: '888', W: '9', X: '99', Y: '999', Z: '9999',
  ' ': '0',
};

const MULTI_TAP_RU: Record<string, string> = {
  А: '2', Б: '22', В: '222', Г: '2222',
  Д: '3', Е: '33', Ж: '333', З: '3333',
  И: '4', Й: '44', К: '444', Л: '4444',
  М: '5', Н: '55', О: '555', П: '5555',
  Р: '6', С: '66', Т: '666', У: '6666',
  Ф: '7', Х: '77', Ц: '777', Ч: '7777',
  Ш: '8', Щ: '88', Ъ: '888', Ы: '8888',
  Ь: '9', Э: '99', Ю: '999', Я: '9999',
  ' ': '0',
};

const MULTI_TAP_EN_INV = invertMap(MULTI_TAP_EN);
const MULTI_TAP_RU_INV = invertMap(MULTI_TAP_RU);

const NATO_EN: Record<string, string> = {
  A: 'ALFA', B: 'BRAVO', C: 'CHARLIE', D: 'DELTA', E: 'ECHO', F: 'FOXTROT',
  G: 'GOLF', H: 'HOTEL', I: 'INDIA', J: 'JULIETT', K: 'KILO', L: 'LIMA',
  M: 'MIKE', N: 'NOVEMBER', O: 'OSCAR', P: 'PAPA', Q: 'QUEBEC', R: 'ROMEO',
  S: 'SIERRA', T: 'TANGO', U: 'UNIFORM', V: 'VICTOR', W: 'WHISKEY', X: 'XRAY',
  Y: 'YANKEE', Z: 'ZULU',
};

const PHONETIC_RU: Record<string, string> = {
  А: 'АННА', Б: 'БОРИС', В: 'ВАСИЛИЙ', Г: 'ГРИГОРИЙ', Д: 'ДМИТРИЙ', Е: 'ЕЛЕНА',
  Ж: 'ЖЕНЯ', З: 'ЗИНАИДА', И: 'ИВАН', Й: 'ИВАН-КРАТКИЙ', К: 'КОНСТАНТИН',
  Л: 'ЛЕОНИД', М: 'МИХАИЛ', Н: 'НИКОЛАЙ', О: 'ОЛЬГА', П: 'ПАВЕЛ', Р: 'РОМАН',
  С: 'СЕРГЕЙ', Т: 'ТАТЬЯНА', У: 'УЛЬЯНА', Ф: 'ФЁДОР', Х: 'ХАРИТОН', Ц: 'ЦАПЛЯ',
  Ч: 'ЧЕЛОВЕК', Ш: 'ШУРА', Щ: 'ЩУКА', Ъ: 'ТВЁРДЫЙ', Ы: 'ЕРЫ', Ь: 'МЯГКИЙ',
  Э: 'ЭХО', Ю: 'ЮРИЙ', Я: 'ЯКОВ',
};

const EN_LAYOUT = "`qwertyuiop[]asdfghjkl;'zxcvbnm,./~QWERTYUIOP{}ASDFGHJKL:\"ZXCVBNM<>?";
const RU_LAYOUT = "ёйцукенгшщзхъфывапролджэячсмитьбю.ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ,";

const BRAILLE_MAP: Record<string, string> = {
  A: '⠁', B: '⠃', C: '⠉', D: '⠙', E: '⠑', F: '⠋', G: '⠛', H: '⠓', I: '⠊', J: '⠚',
  K: '⠅', L: '⠇', M: '⠍', N: '⠝', O: 'output', P: '⠏', Q: '⠟', R: '⠗', S: '⠎', T: '⠞',
  U: '⠥', V: '⠧', W: '⠺', X: '⠭', Y: '⠽', Z: '⠵',
};
BRAILLE_MAP.O = '⠕';
const BRAILLE_INV = invertMap(BRAILLE_MAP);

const A1Z26_RU = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const A1Z26_EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const SIGNAL_CIPHERS: CipherDef[] = [
  {
    id: 'morse',
    name: 'Азбука Морзе',
    aliases: ['morse', 'морзе', 'cw', 'точка тире'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'lang',
        label: 'Алфавит',
        type: 'select',
        defaultValue: 'ru',
        options: [
          { value: 'ru', label: 'RU (Кириллица)' },
          { value: 'en', label: 'EN (Латиница)' },
        ],
      },
    ],
    encode: (input, p) => morseEncode(input, p.lang === 'en' ? 'en' : 'ru'),
    decode: (input, p) => morseDecode(input, p.lang === 'en' ? 'en' : 'ru'),
  },
  {
    id: 'tap',
    name: 'Тюремный стук (Tap Code)',
    aliases: ['tap', 'стук', 'knock'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'lang',
        label: 'Таблица',
        type: 'select',
        defaultValue: 'en',
        options: [
          { value: 'en', label: 'EN 5x5 (K=C)' },
          { value: 'ru', label: 'RU 6x6' },
        ],
      },
    ],
    encode: (input, p) => {
      const grid = p.lang === 'ru' ? 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ' : 'ABCDEFGHIJLMNOPQRSTUVWXYZ';
      const size = p.lang === 'ru' ? 6 : 5;
      const out: string[] = [];
      for (const raw of input.toUpperCase()) {
        const ch = p.lang === 'en' && raw === 'K' ? 'C' : raw;
        const idx = grid.indexOf(ch);
        if (idx !== -1) {
          out.push(`${'.'.repeat(Math.floor(idx / size) + 1)} ${'.'.repeat((idx % size) + 1)}`);
        }
      }
      return out.join(' / ');
    },
    decode: (input, p) => {
      const grid = p.lang === 'ru' ? 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ' : 'ABCDEFGHIJLMNOPQRSTUVWXYZ';
      const size = p.lang === 'ru' ? 6 : 5;
      const groups = input.trim().split(/\s*\/\s*|\s{2,}/);
      let out = '';
      for (const g of groups) {
        const parts = g.trim().split(/\s+/);
        if (parts.length >= 2) {
          const r = /^\d+$/.test(parts[0]) ? Number(parts[0]) : parts[0].length;
          const c = /^\d+$/.test(parts[1]) ? Number(parts[1]) : parts[1].length;
          const ch = grid[(r - 1) * size + (c - 1)];
          if (ch) out += ch;
        }
      }
      return out;
    },
  },
  {
    id: 'multitap',
    name: 'Кнопочный телефон (Multi-tap / T9)',
    aliases: ['multitap', 't9', 'nokia', 'телефон', 'sms'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'lang',
        label: 'Раскладка',
        type: 'select',
        defaultValue: 'ru',
        options: [
          { value: 'ru', label: 'RU' },
          { value: 'en', label: 'EN' },
        ],
      },
    ],
    encode: (input, p) => {
      const map = p.lang === 'en' ? MULTI_TAP_EN : MULTI_TAP_RU;
      return Array.from(input.toUpperCase().replaceAll('Ё', 'Е'))
        .map((ch) => map[ch] ?? ch)
        .join('-');
    },
    decode: (input, p) => {
      const inv = p.lang === 'en' ? MULTI_TAP_EN_INV : MULTI_TAP_RU_INV;
      return input
        .trim()
        .split(/[\s,-]+/)
        .map((tok) => (tok === '/' ? ' ' : inv[tok] ?? tok))
        .join('');
    },
  },
  {
    id: 'a1z26',
    name: 'Номера букв (A1Z26 / А1Я33)',
    aliases: ['a1z26', 'номера', 'а1я33', 'numbers'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'alpha',
        label: 'Алфавит',
        type: 'select',
        defaultValue: 'ru33',
        options: [
          { value: 'ru33', label: 'RU (1-33 с Ё)' },
          { value: 'ru32', label: 'RU (1-32 без Ё)' },
          { value: 'en26', label: 'EN (1-26)' },
        ],
      },
      { key: 'sep', label: 'Разделитель', type: 'text', defaultValue: '-' },
    ],
    encode: (input, p) => {
      const alpha =
        p.alpha === 'en26'
          ? A1Z26_EN
          : p.alpha === 'ru32'
            ? A1Z26_RU.replace('Ё', '')
            : A1Z26_RU;
      const sep = p.sep || '-';
      return Array.from(input.toUpperCase())
        .map((ch) => {
          const norm = p.alpha === 'ru32' && ch === 'Ё' ? 'Е' : ch;
          const idx = alpha.indexOf(norm);
          if (idx !== -1) return String(idx + 1);
          if (ch === ' ') return '/';
          return ch;
        })
        .join(sep);
    },
    decode: (input, p) => {
      const alpha =
        p.alpha === 'en26'
          ? A1Z26_EN
          : p.alpha === 'ru32'
            ? A1Z26_RU.replace('Ё', '')
            : A1Z26_RU;
      return input
        .replace(/\//g, ' / ')
        .trim()
        .split(/[\s,._-]+/)
        .map((tok) => {
          if (tok === '/') return ' ';
          const n = Number(tok);
          if (!Number.isNaN(n) && n >= 1 && n <= alpha.length && /^\d+$/.test(tok)) {
            return alpha[n - 1];
          }
          return tok;
        })
        .join('');
    },
  },
  {
    id: 'phonetic',
    name: 'Фонетический алфавит (НАТО / Радистов)',
    aliases: ['nato', 'phonetic', 'нато', 'радист', 'позывные'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'lang',
        label: 'Таблица',
        type: 'select',
        defaultValue: 'ru',
        options: [
          { value: 'ru', label: 'RU' },
          { value: 'en', label: 'NATO (EN)' },
        ],
      },
    ],
    encode: (input, p) => {
      const map = p.lang === 'en' ? NATO_EN : PHONETIC_RU;
      return Array.from(input.toUpperCase().replaceAll('Ё', 'Е'))
        .map((ch) => (ch === ' ' ? '/' : map[ch] ?? ch))
        .join(' ');
    },
    decode: (input, p) => {
      const map = p.lang === 'en' ? NATO_EN : PHONETIC_RU;
      const inv: Record<string, string> = {};
      for (const [k, v] of Object.entries(map)) inv[v] = k;
      return input
        .toUpperCase()
        .trim()
        .split(/\s+/)
        .map((tok) => {
          if (tok === '/') return ' ';
          if (inv[tok]) return inv[tok];
          return tok[0] ?? '';
        })
        .join('');
    },
  },
  {
    id: 'braille',
    name: 'Брайль (Unicode)',
    aliases: ['braille', 'брайль'],
    category: 'signal',
    supportsEncode: true,
    params: [],
    encode: (input) =>
      Array.from(input.toUpperCase())
        .map((ch) => BRAILLE_MAP[ch] ?? ch)
        .join(''),
    decode: (input) =>
      Array.from(input)
        .map((ch) => BRAILLE_INV[ch] ?? ch)
        .join(''),
  },
  {
    id: 'layout',
    name: 'Раскладка клавиатуры (EN↔RU)',
    aliases: ['layout', 'раскладка', 'ghbdtn', 'qwerty', 'йцукен'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'dir',
        label: 'Направление',
        type: 'select',
        defaultValue: 'en2ru',
        options: [
          { value: 'en2ru', label: 'EN -> RU' },
          { value: 'ru2en', label: 'RU -> EN' },
        ],
      },
    ],
    encode: (input, p) => {
      const src = p.dir === 'ru2en' ? RU_LAYOUT : EN_LAYOUT;
      const dst = p.dir === 'ru2en' ? EN_LAYOUT : RU_LAYOUT;
      return Array.from(input)
        .map((ch) => {
          const idx = src.indexOf(ch);
          return idx === -1 ? ch : dst[idx];
        })
        .join('');
    },
    decode: (input, p) => {
      const src = p.dir === 'ru2en' ? RU_LAYOUT : EN_LAYOUT;
      const dst = p.dir === 'ru2en' ? EN_LAYOUT : RU_LAYOUT;
      return Array.from(input)
        .map((ch) => {
          const idx = src.indexOf(ch);
          return idx === -1 ? ch : dst[idx];
        })
        .join('');
    },
  },
  {
    id: 'keyshift',
    name: 'Сдвиг клавиш (QWERTY / ЙЦУКЕН)',
    aliases: ['keyshift', 'клавиатура', 'соседняя клавиша'],
    category: 'signal',
    supportsEncode: true,
    params: [
      {
        key: 'offset',
        label: 'Сдвиг (+1 вправо, -1 влево)',
        type: 'number',
        defaultValue: '-1',
      },
      {
        key: 'layout',
        label: 'Раскладка',
        type: 'select',
        defaultValue: 'ru',
        options: [
          { value: 'ru', label: 'ЙЦУКЕН' },
          { value: 'en', label: 'QWERTY' },
        ],
      },
    ],
    encode: (input, p) => {
      const rows =
        p.layout === 'en'
          ? ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./']
          : ['1234567890-=', 'йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю.'];
      const off = Number(p.offset) || -1;
      return Array.from(input)
        .map((ch) => {
          const lower = ch.toLowerCase();
          for (const row of rows) {
            const idx = row.indexOf(lower);
            if (idx !== -1) {
              const ni = ((idx + off) % row.length + row.length) % row.length;
              return ch !== lower ? row[ni].toUpperCase() : row[ni];
            }
          }
          return ch;
        })
        .join('');
    },
    decode: (input, p) => {
      const rows =
        p.layout === 'en'
          ? ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./']
          : ['1234567890-=', 'йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю.'];
      const off = -(Number(p.offset) || -1);
      return Array.from(input)
        .map((ch) => {
          const lower = ch.toLowerCase();
          for (const row of rows) {
            const idx = row.indexOf(lower);
            if (idx !== -1) {
              const ni = ((idx + off) % row.length + row.length) % row.length;
              return ch !== lower ? row[ni].toUpperCase() : row[ni];
            }
          }
          return ch;
        })
        .join('');
    },
  },
];
