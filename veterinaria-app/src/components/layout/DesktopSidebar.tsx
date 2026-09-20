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
import { useAuth } from '../../hooks/useAuth';
import { useThemeMode } from '../../theme/ThemeModeContext';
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
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        borderRight: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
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

      <Divider />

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

      <Divider />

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
              sx={{
                mx: 1,
                borderRadius: 2,
                mb: 0.5,
              }}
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
            <Divider sx={{ my: 1 }} />

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                px: 3,
                py: 1,
                display: 'block',
                fontWeight: 600,
                textTransform: 'uppercase',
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
                  sx={{
                    mx: 1,
                    borderRadius: 2,
                    mb: 0.5,
                  }}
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
        <Divider sx={{ mb: 1 }} />

        <ListItemButton
          onClick={toggleMode}
          sx={{
            borderRadius: 2,
            mb: 0.5,
          }}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
          </ListItemIcon>

          <ListItemText primary={mode === 'dark' ? 'Modo claro' : 'Modo escuro'} />
        </ListItemButton>

        <ListItemButton
          onClick={() => navigate('/account/password')}
          sx={{
            borderRadius: 2,
            mb: 0.5,
          }}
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
          sx={{
            borderRadius: 2,
          }}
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
