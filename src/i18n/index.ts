import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './fr.json';
import en from './en.json';

// The i18n configuration loads French and English translations and
// selects the language based on the URL query parameter `?lang=en`.
// French is the default language when the parameter is absent or
// unrecognised.  Translations are added under the "translation"
// namespace for convenience.
void i18n
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
    },
    lng: (() => {
      try {
        const params = new URLSearchParams(window.location.search);
        return params.get('lang') === 'en' ? 'en' : 'fr';
      } catch {
        return 'fr';
      }
    })(),
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;