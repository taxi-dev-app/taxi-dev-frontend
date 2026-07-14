'use client';

import { useEffect } from 'react';
import { useLocaleStore, type Language } from '@/store/locale';

const htmlLang: Record<Language, string> = {
  en: 'en',
  kh: 'km',
  cn: 'zh-CN',
};

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const language = useLocaleStore((state) => state.language);
  const initialize = useLocaleStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    document.documentElement.lang = htmlLang[language];
    document.documentElement.dataset.locale = language;
  }, [language]);

  return <>{children}</>;
}
