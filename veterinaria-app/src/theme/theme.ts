import { createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

import { DURATION, EASE_IN_OUT, EASE_OUT, EASE_STANDARD } from './motion';

/**
 * Mesma linguagem visual da tela de login (pedido da clinica: "o mesmo
 * padrao no resto da plataforma"): fundo bege com brilhos suaves e textura
 * de papel, cartoes marfim com profundidade (sombras em camadas tingidas de
 * marrom, nada de preto chapado), menu lateral verde-floresta e titulos de
 * pagina na serifada (Instrument Serif, carregada em index.html).
 */
export const SERIF = '"Instrument Serif", "Times New Roman", serif';

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;

// Tinta das sombras no modo claro (marrom quente, combinando com o bege).
const INK = '84, 62, 30';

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
            // Bege (fundo) e marfim (cartoes) no lugar do branco.
            default: '#EEE7D9',
            paper: '#FAF6EE',
          },

      text: isDark
        ? {
            primary: '#ECEFF1',
            secondary: '#A7AFB6',
          }
        : {
            // Cinzas quentes (mesma familia do bege) em vez de cinza-azulado.
            primary: '#23261F',
            secondary: '#6E685A',
          },

      divider: isDark ? '#33383D' : '#E2D9C8',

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
      // Titulo de pagina na serifada, igual ao titulo do painel do login.
      h4: {
        fontFamily: SERIF,
        fontSize: '2.35rem',
        fontWeight: 400,
        letterSpacing: '-0.01em',
        lineHeight: 1.08,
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
            // Brilhos suaves no fundo (verde no alto, areia embaixo) - mesma
            // profundidade do fundo da tela de login.
            ...(!isDark && {
              backgroundImage: `radial-gradient(60% 50% at 95% 0%, rgba(110, 137, 107, 0.16) 0%, transparent 70%),
                radial-gradient(55% 45% at 40% 100%, rgba(196, 160, 107, 0.16) 0%, transparent 70%)`,
              backgroundAttachment: 'fixed',
            }),
          },

          // Textura de papel por cima do fundo (atras de todo o conteudo).
          'body::before': {
            content: '""',
            position: 'fixed',
            inset: 0,
            zIndex: -1,
            pointerEvents: 'none',
            backgroundImage: GRAIN,
            opacity: isDark ? 0.035 : 0.06,
            mixBlendMode: isDark ? 'normal' : 'multiply',
          },

          // A serifada so tem peso 400 - varias telas passam fontWeight 700
          // pro titulo (h4) via sx, o que deixaria a fonte "negritada" falsa.
          '.MuiTypography-h4': {
            fontWeight: '400 !important',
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
            borderRadius: 18,
            border: isDark ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(120, 92, 52, 0.12)',
            // Profundidade igual ao cartao do login: brilho interno no topo
            // (placa marfim) + sombra curta de contato + sombra longa e
            // difusa, tingida de marrom (nada de preto chapado no claro).
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 2px rgba(0,0,0,0.35), 0 14px 30px -20px rgba(0,0,0,0.65)'
              : `inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 2px rgba(${INK}, 0.06), 0 14px 30px -20px rgba(${INK}, 0.32)`,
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
          root: { borderColor: isDark ? '#2B3036' : '#E6DECF' },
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
