import { createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

/**
 * Tema claro/escuro da plataforma. Antes era um `createTheme` fixo (só
 * claro) - virou uma função `getTheme(mode)` pra dar pra montar os dois
 * modos com a mesma tipografia/forma/componentes, só trocando a paleta de
 * cores. Quem decide qual `mode` usar é o ThemeModeContext (persiste a
 * escolha do usuário em localStorage) - ver src/theme/ThemeModeContext.tsx.
 */
export function getTheme(mode: PaletteMode): Theme {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,

      // Verde extraído do logo da GiardelliVet (letras "G"/"V" e moldura) -
      // no escuro, um pouco mais claro/saturado pra manter contraste com o
      // fundo escuro sem perder a identidade da marca.
      primary: isDark
        ? {
            main: '#5FA060',
            light: '#8FBF8E',
            dark: '#3E7A40',
            contrastText: '#0B140B',
          }
        : {
            main: '#356035',
            light: '#6E896B',
            dark: '#203B20',
            contrastText: '#FFFFFF',
          },

      secondary: isDark
        ? {
            main: '#C4A06B',
            light: '#D9BE92',
            dark: '#8B6F47',
            contrastText: '#1F160C',
          }
        : {
            main: '#8B6F47',
            light: '#A88D67',
            dark: '#654E31',
            contrastText: '#FFFFFF',
          },

      background: isDark
        ? {
            default: '#14161A',
            paper: '#1E2126',
          }
        : {
            default: '#F7F8F6',
            paper: '#FFFFFF',
          },

      text: isDark
        ? {
            primary: '#ECEFF1',
            secondary: '#A7AFB6',
          }
        : {
            primary: '#1F2933',
            secondary: '#68737D',
          },

      divider: isDark ? '#33383D' : '#E5E7EB',

      error: {
        main: isDark ? '#E57373' : '#C94A4A',
      },

      warning: {
        main: isDark ? '#F0B429' : '#D99A2B',
      },

      success: {
        main: isDark ? '#66BB86' : '#3E8E63',
      },
    },

    typography: {
      fontFamily: [
        'Inter',
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        'Arial',
        'sans-serif',
      ].join(','),

      h1: {
        fontSize: '2rem',
        fontWeight: 700,
      },

      h2: {
        fontSize: '1.6rem',
        fontWeight: 700,
      },

      h3: {
        fontSize: '1.35rem',
        fontWeight: 700,
      },

      h4: {
        fontSize: '1.15rem',
        fontWeight: 600,
      },

      body1: {
        fontSize: '0.95rem',
      },

      body2: {
        fontSize: '0.875rem',
      },

      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },

    shape: {
      borderRadius: 12,
    },

    components: {
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },

        styleOverrides: {
          root: {
            minHeight: 44,
            borderRadius: 10,
            paddingLeft: 18,
            paddingRight: 18,
          },
        },
      },

      MuiTextField: {
        defaultProps: {
          size: 'small',
        },

        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 10,
            },
          },
        },
      },

      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            boxShadow: isDark ? '0 2px 12px rgba(0, 0, 0, 0.4)' : '0 2px 12px rgba(0, 0, 0, 0.05)',
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },

    breakpoints: {
      values: {
        xs: 0,
        sm: 600,
        md: 900,
        lg: 1200,
        xl: 1536,
      },
    },
  });
}

export default getTheme('light');
