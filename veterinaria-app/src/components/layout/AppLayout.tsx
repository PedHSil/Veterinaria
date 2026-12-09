import { Suspense, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { Outlet, useLocation } from 'react-router-dom';

import { EASE_OUT } from '../../theme/motion';

import DesktopSidebar from './DesktopSidebar';
import TopBar from './TopBar';
import { SIDEBAR_INSET, SIDEBAR_WIDTH } from './navItems';

// Troca de tela: o conteudo sobe de leve e aparece (como o formulario do
// login). Navegacao acontece dezenas de vezes por dia, entao e curto e
// discreto (8px, 260ms) - so pra tela nova nao "pular" de uma vez.
const pageIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
`;
// (Termina em "transform: none", nao translateY(0): um transform que fica
// aplicado vira referencia de position:fixed pros elementos de dentro da
// pagina - barras/botoes fixos sairiam do lugar.)
import MobileHeader from './MobileHeader';
import MobileNavigation from './MobileNavigation';
import MobileDrawer from './MobileDrawer';

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    // Sem cor de fundo propria: o fundo bege com brilhos e textura vem do
    // body (ver MuiCssBaseline no tema).
    <Box sx={{ minHeight: '100dvh' }}>
      <DesktopSidebar />

      <MobileHeader onMenuClick={() => setMobileMenuOpen(true)} />

      <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <Box
        component="main"
        sx={{
          minHeight: '100dvh',

          // Desktop: menu lateral flutuante (DesktopSidebar), com margem.
          ml: {
            xs: 0,
            md: `${SIDEBAR_WIDTH + SIDEBAR_INSET}px`,
          },

          // Mobile: header e navegação inferior agora são pílulas
          // flutuantes com margem, não mais barras coladas nas bordas -
          // o conteúdo precisa de mais respiro pra não ficar colado nelas.
          pt: {
            xs: '84px',
            md: 0,
          },

          pb: {
            xs: '92px',
            md: 0,
          },
        }}
      >
        <TopBar />

        <Box
          sx={{
            width: '100%',
            maxWidth: 1280,
            mx: 'auto',
            p: {
              xs: 2,
              sm: 3,
              md: 4,
            },
          }}
        >
          {/* Tela sob demanda (ver routes/AppRoutes.tsx): o menu continua na tela enquanto ela carrega. */}
          <Suspense
            fallback={
              <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
                <CircularProgress />
              </Box>
            }
          >
            <Box
              key={location.pathname}
              sx={{
                animation: `${pageIn} 260ms ${EASE_OUT} both`,
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            >
              <Outlet />
            </Box>
          </Suspense>
        </Box>
      </Box>

      <MobileNavigation />
    </Box>
  );
}
