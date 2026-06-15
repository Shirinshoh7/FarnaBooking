import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ru, type Dict } from './ru';
import { tj } from './tj';
import { en } from './en';

export type Lang = 'ru' | 'tj' | 'en';
export const DICTS: Record<Lang, Dict> = { ru, tj, en };
export const LANGS: Lang[] = ['ru', 'tj', 'en'];

interface LangState { lang: Lang; setLang: (l: Lang) => void; }
export const useLangStore = create<LangState>()(
  persist((set) => ({ lang: 'ru', setLang: (lang) => set({ lang }) }), { name: 'farna-lang' }),
);

export function useT() {
  const { lang, setLang } = useLangStore();
  return { t: DICTS[lang], lang, setLang };
}

export function localized<T extends Record<string, any>>(obj: T, base: string, lang: Lang): string {
  const suffix = lang === 'ru' ? 'Ru' : lang === 'tj' ? 'Tj' : 'En';
  return obj[`${base}${suffix}`] ?? obj[`${base}Ru`] ?? '';
}
