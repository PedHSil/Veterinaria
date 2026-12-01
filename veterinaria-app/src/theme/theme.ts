import { createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

import { DURATION, EASE_IN_OUT, EASE_OUT, EASE_STANDARD } from './motion';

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
            default: '#F5F6F3',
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
      // "Plus Jakarta Sans" no lugar de Inter - fonte com mais presença,
      // mesma legibilidade pra telas com bastante dado (tabelas/valores) e
      // combina com a direção visual "premium/suave" escolhida. Carregada
      // em index.html.
      fontFamily: [
        '"Plus Jakarta Sans"',
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        'Arial',
        'sans-serif',
      ].join(','),

      h1: {
        fontSize: '2.1rem',
        fontWeight: 700,
        letterSpacing: '-0.02em',
        lineHeight: 1.15,
      },

      h2: {
        fontSize: '1.65rem',
        fontWeight: 700,
        letterSpacing: '-0.015em',
        lineHeight: 1.2,
      },

      h3: {
        fontSize: '1.35rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
        lineHeight: 1.25,
      },

      // h4 e o titulo de pagina em todas as telas - antes 1.15rem, quase o
      // mesmo tamanho do titulo de um card (h6), entao a pagina nao tinha
      // hierarquia clara.
      h4: {
        fontSize: '1.75rem',
        fontWeight: 700,
        letterSpacing: '-0.025em',
        lineHeight: 1.2,
      },

      h5: {
        fontSize: '1.25rem',
        fontWeight: 700,
        letterSpacing: '-0.015em',
      },

      // Titulo de secao/card.
      h6: {
        fontSize: '1.02rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },

      body1: {
        fontSize: '0.95rem',
      },

      body2: {
        fontSize: '0.875rem',
      },

      // Variante usada como "etiqueta"/eyebrow acima de um título (ex: cards
      // de Configurações da clínica) - por padrão o MUI deixa isso em
      // caixa-alta, que é um padrão bem "IA genérica". Troca pra minúsculas
      // com leve espaçamento entre letras, igual SaaS premium costuma fazer.
      // Virou uma "etiqueta" em formato de pilula (pill) acima dos titulos,
      // em vez de so texto em caixa-alta - visual "premium/suave" (padding e
      // fundo entram via MuiTypography.styleOverrides abaixo, ja que
      // variantMapping nao da pra declarar fundo/padding aqui).
      overline: {
        textTransform: 'none',
        letterSpacing: '0.04em',
        fontWeight: 600,
        fontSize: '0.7rem',
      },

      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },

    shape: {
      borderRadius: 12,
    },

    // Curvas de animacao usadas por TODOS os componentes MUI que animam
    // via tema (Dialog, Drawer, Menu, Snackbar, Tooltip, etc.) - troca as
    // curvas Material padrao (fracas) pelas do design system (ver
    // src/theme/motion.ts), sem precisar customizar cada componente um a
    // um. As duracoes padrao do MUI (195-300ms) ja ficam dentro do
    // esperado pra modais/drawers/dropdowns, entao so as curvas mudam.
    transitions: {
      easing: {
        easeOut: EASE_OUT,
        easeInOut: EASE_IN_OUT,
      },
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // Numeros tabulares (largura fixa por digito) pra valores em
          // dinheiro e datas nao "dancarem" lado a lado em tabelas/listas -
          // ver skill de redesign (secao "Typography").
          body: {
            fontVariantNumeric: 'tabular-nums',
          },

          // Quem pediu "reduzir movimento" no sistema operacional continua
          // vendo transicoes (so mais curtas/suaves) - nunca zera tudo de
          // uma vez, so deixa mais discreto.
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '80ms !important',
              scrollBehavior: 'auto !important',
            },
          },
        },
      },

      // Pilula de etiqueta (eyebrow) nos lugares que usam variant="overline" -
      // fundo suave tintado com a cor primaria, padding e cantos
      // arredondados, em vez de so texto em caixa-alta solto.
      MuiTypography: {
        styleOverrides: {
          overline: {
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(95, 160, 96, 0.16)' : 'rgba(53, 96, 53, 0.08)',
          },
        },
      },

      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },

        styleOverrides: {
          root: {
            minHeight: 40,
            // Botao em formato de pilula (cantos totalmente arredondados) -
            // visual "premium/suave".
            borderRadius: 10,
            paddingLeft: 18,
            paddingRight: 18,
            // Feedback de toque e algo disparado dezenas de vezes por dia -
            // tem que ser quase imperceptivel (130ms, nao os 220ms de
            // antes), e usa a curva simples de hover/cor, nao a curva de
            // drawer que estava aqui por engano.
            transition: `transform ${DURATION.press}ms ${EASE_STANDARD}, box-shadow ${DURATION.hoverColor}ms ${EASE_STANDARD}, background-color ${DURATION.hoverColor}ms ${EASE_STANDARD}`,

            // Efeito de "pressionar" fisico ao clicar.
            '&:active': {
              transform: 'scale(0.97)',
            },

            // Sombra tintada (brand) nos botoes "contained" primarios -
            // via seletor de classe (em vez da chave 'containedPrimary',
            // que o typing de ButtonClasses dessa versao do MUI nao aceita
            // dentro de styleOverrides.root). O hover só se aplica a quem
            // tem mouse de verdade - em touch não faz sentido (e pode
            // "grudar" o estado de hover depois do toque).
            '&.MuiButton-containedPrimary': {
              boxShadow: isDark
                ? '0 6px 20px -6px rgba(95, 160, 96, 0.45)'
                : '0 6px 20px -6px rgba(53, 96, 53, 0.35)',

              '@media (hover: hover) and (pointer: fine)': {
                '&:hover': {
                  boxShadow: isDark
                    ? '0 8px 24px -4px rgba(95, 160, 96, 0.5)'
                    : '0 8px 24px -4px rgba(53, 96, 53, 0.4)',
                },
              },
            },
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
              transition: 'box-shadow 200ms ease, border-color 200ms ease',
            },
          },
        },
      },

      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            // Cartoes mais calmos: borda fina definida + sombra curta e
            // discreta. Antes a sombra grande e difusa em TODO cartao (e a
            // tela e quase so cartoes) deixava tudo "flutuando" e pesado.
            borderRadius: 16,
            border: isDark ? '1px solid rgba(255,255,255,0.07)' : '1px solid #E6E9E4',
            // "Double-bezel": sombra difusa pra fora (profundidade, tintada
            // com a cor da marca em vez de preto chapado) + um brilho
            // interno sutil no topo (como uma placa de vidro dentro de uma
            // bandeja), tudo numa unica declaracao de boxShadow.
            boxShadow: isDark ? '0 1px 2px rgba(0,0,0,0.3)' : '0 1px 2px rgba(31, 41, 51, 0.04)',
            transition: `border-color ${DURATION.hoverColor}ms ${EASE_STANDARD}, box-shadow ${DURATION.hoverColor}ms ${EASE_STANDARD}`,
          },
        },
      },

      MuiCardContent: {
        styleOverrides: {
          root: {
            padding: 20,
            '&:last-child': { paddingBottom: 20 },
          },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, borderRadius: 8 },
          sizeSmall: { height: 22, fontSize: '0.72rem' },
        },
      },

      MuiDivider: {
        styleOverrides: {
          root: { borderColor: isDark ? '#2B3036' : '#ECEEEA' },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },

      MuiButtonBase: {
        styleOverrides: {
          root: {
            // Anel de foco visivel pra navegacao por teclado (acessibilidade) -
            // o ripple do MUI sozinho nao ajuda quem navega sem mouse.
            '&.Mui-focusVisible': {
              outline: `2px solid ${isDark ? '#8FBF8E' : '#356035'}`,
              outlineOffset: 2,
            },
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
