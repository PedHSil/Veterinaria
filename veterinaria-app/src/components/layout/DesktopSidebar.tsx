import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import LogoutIcon from '@mui/icons-material/Logout';
import LockIcon from '@mui/icons-material/Lock';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';

import { useLocation, useNavigate } from 'react-router-dom';
import { DURATION, EASE_STANDARD } from '../../theme/motion';
import { useAuth } from '../../hooks/useAuth';
import { useThemeMode } from '../../theme/useThemeMode';
import { adminNavItems, mainNavItems } from './navItems';
import logo from '../../assets/giardellivet-logo.png';

export default function DesktopSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }

    return location.pathname.startsWith(path);
  };

  // Item de navegação em formato de pílula - quando selecionado, ganha um
  // fundo tintado com a cor da marca em vez da barra lateral genérica.
  const navItemSx = {
    mx: 1.5,
    mb: 0.5,
    borderRadius: '999px',
    // Cor/fundo muda devagarinho (mudanca de estado), mas o "press" ao
    // clicar tem que ser quase imperceptivel - duracoes diferentes pra
    // cada uma, nao um valor generico pros dois.
    transition: `background-color ${DURATION.navSelect}ms ${EASE_STANDARD}, color ${DURATION.navSelect}ms ${EASE_STANDARD}, transform ${DURATION.press}ms ${EASE_STANDARD}`,

    '&.Mui-selected': {
      backgroundColor: (theme: import('@mui/material').Theme) =>
        theme.palette.mode === 'dark'
          ? 'rgba(95, 160, 96, 0.18)'
          : 'rgba(53, 96, 53, 0.1)',

      // So reage ao hover em quem tem mouse de verdade - em touch o hover
      // "gruda" depois do toque e isso não faz sentido aqui.
      '@media (hover: hover) and (pointer: fine)': {
        '&:hover': {
          backgroundColor: (theme: import('@mui/material').Theme) =>
            theme.palette.mode === 'dark'
              ? 'rgba(95, 160, 96, 0.24)'
              : 'rgba(53, 96, 53, 0.14)',
        },
      },
    },

    '&:active': {
      transform: 'scale(0.98)',
    },
  };

  return (
    <Box
      sx={{
        display: {
          xs: 'none',
          md: 'flex',
        },
        width: 260,
        flexShrink: 0,
        flexDirection: 'column',
        position: 'fixed',
        left: 16,
        top: 16,
        bottom: 16,
        // "Flutuante/destacada" em vez de colada na borda - cantos bem
        // arredondados e sombra suave tintada no lugar da linha reta.
        borderRadius: '28px',
        overflow: 'hidden',
        backgroundColor: 'background.paper',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark'
            ? 'inset 0 1px 0 rgba(255,255,255,0.04), 0 20px 48px -20px rgba(0,0,0,0.6)'
            : 'inset 0 1px 0 rgba(255,255,255,0.6), 0 20px 48px -20px rgba(53,96,53,0.22)',
      }}
    >
      {/* Logo */}
      <Box
        sx={{
          height: 96,
          display: 'flex',
          alignItems: 'center',
          px: 3,
        }}
      >
        <Box
          component="img"
          src={logo}
          alt="GiardelliVet"
          sx={{ height: 76, width: 'auto' }}
        />
      </Box>

      <Divider sx={{ opacity: 0.5 }} />

      {/* Usuário */}
      <Box
        sx={{
          px: 3,
          py: 2,
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Bem-vindo
        </Typography>

        <Typography
          sx={{fontWeight: 600,}}
          noWrap
        >
          {user?.name}
        </Typography>

        <Typography
          variant="caption"
          color="text.secondary"
        >
          {user?.role === 'ADMIN'
            ? 'Administrador'
            : 'Veterinário'}
        </Typography>
      </Box>

      <Divider sx={{ opacity: 0.5 }} />

      {/* Navegação */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          py: 1,
        }}
      >
        <List>
          {mainNavItems.map((item) => (
            <ListItemButton
              key={item.path}
              selected={isActive(item.path)}
              onClick={() => navigate(item.path)}
              sx={navItemSx}
            >
              <ListItemIcon
                sx={{
                  minWidth: 42,
                  color: isActive(item.path)
                    ? 'primary.main'
                    : 'text.secondary',
                }}
              >
                <item.Icon />
              </ListItemIcon>

              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>

        {/* Administração */}
        {user?.role === 'ADMIN' && (
          <>
            <Divider sx={{ my: 1, opacity: 0.5 }} />

            <Typography
              variant="overline"
              color="text.secondary"
              sx={{
                mx: 3,
                mb: 1,
                display: 'inline-block',
              }}
            >
              Administração
            </Typography>

            <List>
              {adminNavItems.map((item) => (
                <ListItemButton
                  key={item.path}
                  selected={isActive(item.path)}
                  onClick={() => navigate(item.path)}
                  sx={navItemSx}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 42,
                      color: isActive(item.path)
                        ? 'primary.main'
                        : 'text.secondary',
                    }}
                  >
                    <item.Icon />
                  </ListItemIcon>

                  <ListItemText primary={item.label} />
                </ListItemButton>
              ))}
            </List>
          </>
        )}
      </Box>

      {/* Conta */}
      <Box sx={{ p: 1 }}>
        <Divider sx={{ mb: 1, opacity: 0.5 }} />

        <ListItemButton
          onClick={toggleMode}
          sx={navItemSx}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
          </ListItemIcon>

          <ListItemText primary={mode === 'dark' ? 'Modo claro' : 'Modo escuro'} />
        </ListItemButton>

        <ListItemButton
          onClick={() => navigate('/account/password')}
          sx={navItemSx}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            <LockIcon />
          </ListItemIcon>

          <ListItemText primary="Trocar senha" />
        </ListItemButton>

        <ListItemButton
          onClick={() => {
            logout();
            navigate('/login');
          }}
          sx={navItemSx}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText primary="Sair" />
        </ListItemButton>
      </Box>
    </Box>
  );
}
