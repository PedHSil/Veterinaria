import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider, type PaletteMode } from '@mui/material';

import { getTheme } from './theme';

const STORAGE_KEY = 'giardellivet-theme-mode';

interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

function readStoredMode(): PaletteMode {
  if (typeof window === 'undefined') return 'light';

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // localStorage indisponível (modo privado, etc.) - segue com o padrão.
  }

  return 'light';
}

/**
 * Guarda o modo claro/escuro escolhido pelo usuário (persistido no
 * localStorage do navegador, por dispositivo) e monta o tema do MUI a
 * partir dele. Envolve toda a aplicação em App.tsx - qualquer tela pode
 * ler/trocar o modo com `useThemeMode()` (usado no botão de alternância na
 * barra lateral / menu mobile).
 */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PaletteMode>(() => readStoredMode());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // segue sem persistir se o navegador bloquear o localStorage.
    }
  }, [mode]);

  const theme = useMemo(() => getTheme(mode), [mode]);

  const value = useMemo<ThemeModeContextValue>(
    () => ({
      mode,
      toggleMode: () => setMode((current) => (current === 'light' ? 'dark' : 'light')),
    }),
    [mode],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error('useThemeMode precisa ser usado dentro de um ThemeModeProvider');
  }
  return context;
}
