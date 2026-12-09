import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { THEMES, ThemeId, ThemeColors } from './theme';

const THEME_STORAGE_KEY = 'boundary_theme_id_v2';

interface ThemeContextValue {
  themeId: ThemeId;
  colors: ThemeColors;
  setThemeId: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: 'ICC_NIGHT',
  colors: THEMES.ICC_NIGHT.colors,
  setThemeId: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeId, setThemeIdState] = useState<ThemeId>('ICC_NIGHT');

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      if (saved && THEMES[saved]) {
        setThemeIdState(saved);
      }
    }
  }, []);

  const setThemeId = (id: ThemeId) => {
    setThemeIdState(id);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        colors: THEMES[themeId].colors,
        setThemeId,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
