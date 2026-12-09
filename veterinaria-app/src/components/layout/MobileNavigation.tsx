import {
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from '@mui/material';

import HomeIcon from '@mui/icons-material/Home';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import PeopleIcon from '@mui/icons-material/People';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

import { useLocation, useNavigate } from 'react-router-dom';
import { DURATION, EASE_STANDARD } from '../../theme/motion';

export default function MobileNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const getValue = () => {
    if (location.pathname.startsWith('/visits')) {
      return '/visits';
    }

    if (location.pathname.startsWith('/clients')) {
      return '/clients';
    }

    if (
      location.pathname.startsWith('/animals') ||
      location.pathname.startsWith('/prescriptions') ||
      location.pathname.startsWith('/purchase-exams') ||
      location.pathname.startsWith('/admin') ||
      location.pathname === '/more'
    ) {
      return '/more';
    }

    return '/dashboard';
  };

  return (
    <Paper
      sx={{
        display: {
          xs: 'block',
          md: 'none',
        },
        position: 'fixed',
        // Pílula flutuante destacada do rodapé, com desfoque sutil, em vez
        // de barra colada na borda.
        bottom: 12,
        left: 12,
        right: 12,
        borderRadius: '999px',
        overflow: 'hidden',
        backdropFilter: 'blur(16px)',
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark'
            ? 'rgba(30, 32, 30, 0.82)'
            : 'rgba(250, 246, 238, 0.86)',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark'
            ? '0 12px 32px -12px rgba(0,0,0,0.55)'
            : '0 12px 32px -12px rgba(53,96,53,0.25)',
        zIndex: 1200,
      }}
      elevation={0}
    >
      <BottomNavigation
        value={getValue()}
        onChange={(_, value) => navigate(value)}
        showLabels
        sx={{
          backgroundColor: 'transparent',
          height: 64,

          '& .MuiBottomNavigationAction-root': {
            // Cor muda devagarinho (mudanca de estado), "press" ao tocar
            // tem que ser quase imperceptivel - duracoes diferentes.
            transition: `color ${DURATION.navSelect}ms ${EASE_STANDARD}, transform ${DURATION.press}ms ${EASE_STANDARD}`,
            borderRadius: '999px',
            mx: 0.5,
            my: 0.75,

            '&.Mui-selected': {
              backgroundColor: (theme) =>
                theme.palette.mode === 'dark'
                  ? 'rgba(95, 160, 96, 0.18)'
                  : 'rgba(53, 96, 53, 0.1)',
            },

            '&:active': {
              transform: 'scale(0.95)',
            },
          },
        }}
      >
        <BottomNavigationAction
          label="Início"
          value="/dashboard"
          icon={<HomeIcon />}
        />

        <BottomNavigationAction
          label="Visitas"
          value="/visits"
          icon={<EventNoteIcon />}
        />

        <BottomNavigationAction
          label="Clientes"
          value="/clients"
          icon={<PeopleIcon />}
        />

        <BottomNavigationAction
          label="Mais"
          value="/more"
          icon={<MoreHorizIcon />}
        />
      </BottomNavigation>
    </Paper>
  );
}
