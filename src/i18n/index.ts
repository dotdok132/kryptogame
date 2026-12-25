import { ru } from './ru';
import type { Dictionary, LocaleCode } from './types';

const dictionaries: Partial<Record<LocaleCode, Dictionary>> = {
  ru,
};

export function getDictionary(locale: LocaleCode = 'ru'): Dictionary {
  return dictionaries[locale] ?? ru;
}

export type { Dictionary, LocaleCode };
