export type AlphabetId = 'ru33' | 'ru32' | 'en26' | 'uk33' | 'tok14';

export interface AlphabetDef {
  id: AlphabetId;
  label: string;
  chars: string;
  frequencies: Record<string, number>;
}

export const ALPHABETS: Record<AlphabetId, AlphabetDef> = {
  ru33: {
    id: 'ru33',
    label: 'RU (33, с Ё)',
    chars: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
    frequencies: {
      О: 10.97, Е: 8.45, А: 8.01, И: 7.35, Н: 6.7, Т: 6.26, С: 5.47, Р: 4.73,
      В: 4.54, Л: 4.4, К: 3.49, М: 3.21, Д: 2.98, П: 2.81, У: 2.62, Я: 2.01,
      Ы: 1.9, Ь: 1.74, Г: 1.7, З: 1.65, Б: 1.59, Ч: 1.44, Й: 1.21, Х: 0.97,
      Ж: 0.94, Ш: 0.73, Ю: 0.64, Ц: 0.48, Щ: 0.36, Э: 0.32, Ф: 0.26, Ъ: 0.04,
      Ё: 0.04,
    },
  },
  ru32: {
    id: 'ru32',
    label: 'RU (32, без Ё)',
    chars: 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
    frequencies: {
      О: 10.97, Е: 8.49, А: 8.01, И: 7.35, Н: 6.7, Т: 6.26, С: 5.47, Р: 4.73,
      В: 4.54, Л: 4.4, К: 3.49, М: 3.21, Д: 2.98, П: 2.81, У: 2.62, Я: 2.01,
      Ы: 1.9, Ь: 1.74, Г: 1.7, З: 1.65, Б: 1.59, Ч: 1.44, Й: 1.21, Х: 0.97,
      Ж: 0.94, Ш: 0.73, Ю: 0.64, Ц: 0.48, Щ: 0.36, Э: 0.32, Ф: 0.26, Ъ: 0.04,
    },
  },
  en26: {
    id: 'en26',
    label: 'EN (26)',
    chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    frequencies: {
      E: 12.7, T: 9.06, A: 8.17, O: 7.51, I: 6.97, N: 6.75, S: 6.33, H: 6.09,
      R: 5.99, D: 4.25, L: 4.03, C: 2.78, U: 2.76, M: 2.41, W: 2.36, F: 2.23,
      G: 2.02, Y: 1.97, P: 1.93, B: 1.29, V: 0.98, K: 0.77, J: 0.15, X: 0.15,
      Q: 0.1, Z: 0.07,
    },
  },
  uk33: {
    id: 'uk33',
    label: 'UK (33)',
    chars: 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ',
    frequencies: {
      О: 9.28, А: 8.34, Н: 7.1, І: 6.8, И: 6.0, Е: 4.59, Т: 4.77, В: 5.5,
      Р: 5.48, С: 4.57, К: 3.54, М: 3.02, Л: 3.69, П: 2.84, У: 3.38, Д: 3.06,
      Я: 2.16, З: 2.1, Б: 1.53, Г: 1.59, Ч: 1.15, Й: 1.24, Х: 1.17, Ж: 0.71,
      Ш: 0.71, Ю: 0.7, Ь: 1.83, Є: 0.39, Ї: 0.6, Ц: 0.6, Щ: 0.32, Ф: 0.35,
      Ґ: 0.01,
    },
  },
  tok14: {
    id: 'tok14',
    label: 'Toki Pona (14)',
    chars: 'AEIJKLMNOPSTUW',
    frequencies: {
      A: 17.2, I: 14.8, N: 11.6, E: 9.8, L: 9.1, O: 7.9, K: 6.8, T: 5.9,
      S: 4.8, M: 4.3, P: 3.1, U: 2.5, J: 1.2, W: 1.0,
    },
  },
};

export function normalizeForAlphabet(ch: string, alpha: AlphabetDef): string {
  const up = ch.toUpperCase();
  if (alpha.id === 'ru32' && up === 'Ё') return 'Е';
  return up;
}

export function isLowerCaseChar(ch: string): boolean {
  return ch !== ch.toUpperCase() && ch === ch.toLowerCase();
}

export function matchCase(mapped: string, original: string): string {
  return isLowerCaseChar(original) ? mapped.toLowerCase() : mapped;
}

export function detectAlphabet(text: string): AlphabetId {
  const up = text.toUpperCase();
  if (/[ҐЄЇІ]/.test(up)) return 'uk33';
  if (/[Ё]/.test(up)) return 'ru33';
  if (/[А-Я]/.test(up)) return 'ru32';
  return 'en26';
}

export const BABEL_ALPHABETS: Record<'ru' | 'en' | 'uk' | 'tok', string> = {
  ru: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя ,.',
  en: 'abcdefghijklmnopqrstuvwxyz ,.',
  uk: 'абвгґдеєжзиіїйклмнопрстуфхцчшщьюя ,.',
  tok: 'aeijklmnopstuw ,.',
};
