import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',

    // Verde extraído do logo da GiardelliVet (letras "G"/"V" e moldura).
    primary: {
      main: '#356035',
      light: '#6E896B',
      dark: '#203B20',
      contrastText: '#FFFFFF',
    },

    secondary: {
      main: '#8B6F47',
      light: '#A88D67',
      dark: '#654E31',
      contrastText: '#FFFFFF',
    },

    background: {
      default: '#F7F8F6',
      paper: '#FFFFFF',
    },

    text: {
      primary: '#1F2933',
      secondary: '#68737D',
    },

    divider: '#E5E7EB',

    error: {
      main: '#C94A4A',
    },

    warning: {
      main: '#D99A2B',
    },

    success: {
      main: '#3E8E63',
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
          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.05)',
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

export default theme;