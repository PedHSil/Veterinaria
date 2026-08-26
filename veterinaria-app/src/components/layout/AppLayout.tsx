import { useState } from 'react';
import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';

import DesktopSidebar from './DesktopSidebar';
import MobileHeader from './MobileHeader';
import MobileNavigation from './MobileNavigation';
import MobileDrawer from './MobileDrawer';

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: 'background.default',
      }}
    >
      <DesktopSidebar />

      <MobileHeader onMenuClick={() => setDrawerOpen(true)} />

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <Box
        component="main"
        sx={{
          minHeight: '100vh',

          ml: {
            xs: 0,
            md: '260px',
          },

          pt: {
            xs: '64px',
            md: 0,
          },

          pb: {
            xs: '72px',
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
          <Outlet />
        </Box>
      </Box>

      <MobileNavigation onMoreClick={() => setDrawerOpen(true)} />
    </Box>
  );
}
