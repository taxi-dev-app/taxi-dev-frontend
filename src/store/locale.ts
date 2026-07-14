import { create } from 'zustand';

export type Language = 'en' | 'kh' | 'cn';

interface LocaleState {
  language: Language;
  setLanguage: (lang: Language) => void;
  initialize: () => void;
}

export const useLocaleStore = create<LocaleState>((set) => ({
  language: 'en',
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_lang', lang);
    }
    set({ language: lang });
  },
  initialize: () => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('app_lang') as Language;
      if (saved && (saved === 'en' || saved === 'kh' || saved === 'cn')) {
        set({ language: saved });
      }
    }
  },
}));
