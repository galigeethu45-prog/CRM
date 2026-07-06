import { usePreferencesStore } from '../store/preferencesStore';

/**
 * Custom hook to easily access preference-aware formatting functions
 */
export function usePreferences() {
  const { 
    formatDate, 
    formatTime, 
    formatDateTime, 
    formatCurrency,
    t,
    translations,
    theme,
    language,
    timezone,
    dateFormat,
    currency
  } = usePreferencesStore();

  return {
    // Formatting functions
    formatDate,
    formatTime,
    formatDateTime,
    formatCurrency,
    
    // Translation functions
    t, // Translate a single key
    translations, // Get all translations
    
    // Current preferences
    theme,
    language,
    timezone,
    dateFormat,
    currency,
  };
}
