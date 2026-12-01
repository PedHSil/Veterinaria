import { Suspense, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { Outlet } from 'react-router-dom';

import DesktopSidebar from './DesktopSidebar';
import TopBar from './TopBar';
import { SIDEBAR_WIDTH } from './navItems';
import MobileHeader from './MobileHeader';
import MobileNavigation from './MobileNavigation';
import MobileDrawer from './MobileDrawer';

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        backgroundColor: 'background.default',
      }}
    >
      <DesktopSidebar />

      <MobileHeader onMenuClick={() => setMobileMenuOpen(true)} />

      <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <Box
        component="main"
        sx={{
          minHeight: '100dvh',

          // Desktop: menu lateral fixo colado na borda (DesktopSidebar).
          ml: {
            xs: 0,
            md: `${SIDEBAR_WIDTH}px`,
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
            <Outlet />
          </Suspense>
        </Box>
      </Box>

      <MobileNavigation />
    </Box>
  );
}
