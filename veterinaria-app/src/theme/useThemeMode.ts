import { createContext, useContext } from 'react';
import type { PaletteMode } from '@mui/material';

// Contexto e hook ficam fora de ThemeModeContext.tsx pelo mesmo motivo de
// contexts/AuthContext.ts: o Fast Refresh do Vite so consegue atualizar um
// arquivo .tsx sem recarregar a pagina quando ele exporta apenas componentes.

export interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
}

export const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error('useThemeMode precisa ser usado dentro de um ThemeModeProvider');
  }
  return context;
}
