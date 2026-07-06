import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getTranslation, getLanguageTranslations } from '../locales/translations';

export const usePreferencesStore = create(
  persist(
    (set, get) => ({
      // Theme settings
      theme: 'light', // 'light', 'dark', 'system'
      
      // Localization settings
      language: 'en-US',
      timezone: 'America/Los_Angeles',
      dateFormat: 'MM/DD/YYYY',
      currency: 'USD',
      
      // Actions
      setTheme: (theme) => {
        set({ theme });
        get().applyTheme();
      },
      
      setLanguage: (language) => set({ language }),
      
      setTimezone: (timezone) => set({ timezone }),
      
      setDateFormat: (dateFormat) => set({ dateFormat }),
      
      setCurrency: (currency) => set({ currency }),
      
      updatePreferences: (preferences) => {
        set(preferences);
        if (preferences.theme) {
          get().applyTheme();
        }
      },
      
      // Translation helper
      t: (key) => {
        const { language } = get();
        return getTranslation(language, key);
      },
      
      // Get all translations for current language
      translations: () => {
        const { language } = get();
        return getLanguageTranslations(language);
      },
      
      // Apply theme to document
      applyTheme: () => {
        const { theme } = get();
        const root = document.documentElement;
        
        if (theme === 'system') {
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          root.classList.toggle('dark', prefersDark);
        } else {
          root.classList.toggle('dark', theme === 'dark');
        }
      },
      
      // Format date according to preferences
      formatDate: (date) => {
        const { dateFormat, timezone } = get();
        const d = new Date(date);
        
        try {
          const options = {
            timeZone: timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          };
          
          const formatted = d.toLocaleDateString('en-US', options);
          
          // Convert to selected format
          const [month, day, year] = formatted.split('/');
          
          switch (dateFormat) {
            case 'DD/MM/YYYY':
              return `${day}/${month}/${year}`;
            case 'YYYY-MM-DD':
              return `${year}-${month}-${day}`;
            case 'MM/DD/YYYY':
            default:
              return `${month}/${day}/${year}`;
          }
        } catch (error) {
          return date;
        }
      },
      
      // Format time according to timezone
      formatTime: (date) => {
        const { timezone } = get();
        const d = new Date(date);
        
        try {
          return d.toLocaleTimeString('en-US', {
            timeZone: timezone,
            hour: '2-digit',
            minute: '2-digit',
          });
        } catch (error) {
          return date;
        }
      },
      
      // Format datetime according to preferences
      formatDateTime: (date) => {
        const { dateFormat, timezone } = get();
        const d = new Date(date);
        
        try {
          return d.toLocaleString('en-US', {
            timeZone: timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });
        } catch (error) {
          return date;
        }
      },
      
      // Format currency according to preferences
      formatCurrency: (amount) => {
        const { currency } = get();
        
        const currencyConfig = {
          USD: { symbol: '$', locale: 'en-US' },
          EUR: { symbol: '€', locale: 'de-DE' },
          GBP: { symbol: '£', locale: 'en-GB' },
          JPY: { symbol: '¥', locale: 'ja-JP' },
          INR: { symbol: '₹', locale: 'en-IN' },
        };
        
        const config = currencyConfig[currency] || currencyConfig.USD;
        
        try {
          return new Intl.NumberFormat(config.locale, {
            style: 'currency',
            currency: currency,
          }).format(amount);
        } catch (error) {
          return `${config.symbol}${amount}`;
        }
      },
    }),
    {
      name: 'user-preferences',
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        timezone: state.timezone,
        dateFormat: state.dateFormat,
        currency: state.currency,
      }),
    }
  )
);

// Initialize theme on app load
if (typeof window !== 'undefined') {
  const store = usePreferencesStore.getState();
  store.applyTheme();
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (store.theme === 'system') {
      store.applyTheme();
    }
  });
}
