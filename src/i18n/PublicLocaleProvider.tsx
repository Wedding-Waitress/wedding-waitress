import React, { useEffect } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import publicI18n from './config';

export function PublicLocaleProvider({ children }: React.PropsWithChildren) {
  const { pathname } = useLocation();
  const { i18n } = useTranslation('common', { i18n: publicI18n });
  const language = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language, pathname]);
  return <I18nextProvider i18n={publicI18n}>{children}</I18nextProvider>;
}
