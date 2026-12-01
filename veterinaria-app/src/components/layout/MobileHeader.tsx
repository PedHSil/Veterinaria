import {
  AppBar,
  Box,
  IconButton,
  Toolbar,
} from '@mui/material';

import MenuIcon from '@mui/icons-material/Menu';

import logo from '../../assets/giardellivet-logo.png';
import { DURATION, EASE_STANDARD } from '../../theme/motion';

interface MobileHeaderProps {
  onMenuClick: () => void;
}

export default function MobileHeader({
  onMenuClick,
}: MobileHeaderProps) {
  return (
    <AppBar
      position="fixed"
      color="inherit"
      elevation={0}
      sx={{
        display: {
          xs: 'flex',
          md: 'none',
        },
        // Pílula flutuante destacada do topo, em vez de barra colada na
        // borda - com leve desfoque do que passa por trás.
        top: 12,
        left: 12,
        right: 12,
        width: 'auto',
        borderRadius: '999px',
        border: 'none',
        backdropFilter: 'blur(16px)',
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark'
            ? 'rgba(30, 32, 30, 0.82)'
            : 'rgba(255, 255, 255, 0.82)',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark'
            ? '0 12px 32px -12px rgba(0,0,0,0.55)'
            : '0 12px 32px -12px rgba(53,96,53,0.25)',
      }}
    >
      <Toolbar
        sx={{
          minHeight: '56px !important',
          justifyContent: 'space-between',
          px: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Box
            component="img"
            src={logo}
            alt="GiardelliVet"
            sx={{ height: 44, width: 'auto' }}
          />
        </Box>

        <IconButton
          onClick={onMenuClick}
          aria-label="Abrir menu"
          color="inherit"
          sx={{
            backgroundColor: (theme) =>
              theme.palette.mode === 'dark'
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(53,96,53,0.06)',
            transition: `transform ${DURATION.press}ms ${EASE_STANDARD}, background-color ${DURATION.hoverColor}ms ${EASE_STANDARD}`,

            '&:active': {
              transform: 'scale(0.94)',
            },
          }}
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}
