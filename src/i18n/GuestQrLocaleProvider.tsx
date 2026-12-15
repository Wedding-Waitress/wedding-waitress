import React, { useEffect, useState } from 'react';
import { createInstance } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

type Catalogue = { default: Record<string, string> };
// QR copy is in its feature modules. Only common strings are shared with the
// rest of the site; landing and dashboard catalogues are not used in this flow.
const catalogues = import.meta.glob<Catalogue>('./locales/*/common.json', { eager: true });
const resources = Object.fromEntries(Object.entries(catalogues).map(([file, catalogue]) => [
  file.split('/')[2], { common: catalogue.default },
]));

function createQrLocale() {
  const instance = createInstance();
  void instance.use(LanguageDetector).init({
    resources,
    fallbackLng: 'en',
    defaultNS: 'common',
    initImmediate: false,
    interpolation: { escapeValue: false },
    detection: { order: ['localStorage', 'navigator'], caches: [] },
  });
  return instance;
}

export function GuestQrLocaleProvider({ children }: React.PropsWithChildren) {
  const { pathname } = useLocation();
  const [qrI18n] = useState(createQrLocale);
  const { i18n } = useTranslation('common', { i18n: qrI18n });
  const language = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language, pathname]);
  return <I18nextProvider i18n={qrI18n}>{children}</I18nextProvider>;
}
