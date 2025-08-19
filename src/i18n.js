import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';

i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    supportedLngs: ['en', 'es'],
    ns: ['header', 'sidebar', 'dashboard', 'integrations', 'permissions', 'common', 'userLevels'],
    defaultNS: 'header',
    load: 'languageOnly',
    // Disable i18next debug logs by default. Enable only if REACT_APP_I18N_DEBUG=true
    debug: process.env.REACT_APP_I18N_DEBUG === 'true',
    interpolation: { escapeValue: false },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
    detection: {
      // order and from where user language should be detected
      order: ['querystring', 'localStorage', 'cookie', 'navigator', 'htmlTag'],
      // keys or params to lookup language from
      lookupQuerystring: 'lng',
      caches: ['localStorage', 'cookie'],
    },
  });

export default i18n;
