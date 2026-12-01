import { Suspense, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { Outlet } from 'react-router-dom';

import DesktopSidebar from './DesktopSidebar';
import MobileHeader from './MobileHeader';
import MobileNavigation from './MobileNavigation';
import MobileDrawer from './MobileDrawer';

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: 'background.default',
      }}
    >
      <DesktopSidebar />

      <MobileHeader onMenuClick={() => setMobileMenuOpen(true)} />

      <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <Box
        component="main"
        sx={{
          minHeight: '100vh',

          // Desktop: sidebar agora é flutuante (left: 16, width: 260,
          // gap de 16 até o conteúdo) em vez de colada na borda.
          ml: {
            xs: 0,
            md: '292px',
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
        <Box
          sx={{
            width: '100%',
            maxWidth: 1440,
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
