import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import LogoutIcon from '@mui/icons-material/Logout';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';

import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useThemeMode } from '../../theme/useThemeMode';
import { adminNavItems, mainNavItems } from './navItems';
import logo from '../../assets/giardellivet-logo.png';
import { DURATION, EASE_DRAWER } from '../../theme/motion';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function MobileDrawer({ open, onClose }: MobileDrawerProps) {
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

  const goTo = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <Drawer
      anchor="left"
      open={open}
      onClose={onClose}
      // Duracao/curva do skill de animacao pra drawers (200-500ms, curva
      // "ease-drawer") em vez da transicao Material padrao do MUI.
      transitionDuration={{ enter: DURATION.drawerEnter, exit: DURATION.drawerExit }}
      slotProps={{ transition: { easing: { enter: EASE_DRAWER, exit: EASE_DRAWER } } }}
      sx={{
        display: { xs: 'block', md: 'none' },
      }}
    >
      <Box sx={{ width: 280 }} role="presentation">
        <Box sx={{ px: 3, py: 2.5 }}>
          <Box
            component="img"
            src={logo}
            alt="GiardelliVet"
            sx={{ height: 64, width: 'auto', mb: 1 }}
          />

          <Typography sx={{ fontWeight: 600, mt: 1 }} noWrap>
            {user?.name}
          </Typography>

          <Typography variant="caption" color="text.secondary">
            {user?.role === 'ADMIN' ? 'Administrador' : 'Veterinário'}
          </Typography>
        </Box>

        <Divider />

        <List>
          {mainNavItems.map((item) => (
            <ListItemButton
              key={item.path}
              selected={isActive(item.path)}
              onClick={() => goTo(item.path)}
            >
              <ListItemIcon
                sx={{
                  minWidth: 42,
                  color: isActive(item.path) ? 'primary.main' : 'text.secondary',
                }}
              >
                <item.Icon />
              </ListItemIcon>

              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>

        {user?.role === 'ADMIN' && (
          <>
            <Divider />

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ px: 3, py: 1, display: 'block', fontWeight: 600, textTransform: 'uppercase' }}
            >
              Administração
            </Typography>

            <List>
              {adminNavItems.map((item) => (
                <ListItemButton
                  key={item.path}
                  selected={isActive(item.path)}
                  onClick={() => goTo(item.path)}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 42,
                      color: isActive(item.path) ? 'primary.main' : 'text.secondary',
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

        <Divider />

        <List>
          <ListItemButton onClick={toggleMode}>
            <ListItemIcon sx={{ minWidth: 42 }}>
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </ListItemIcon>

            <ListItemText primary={mode === 'dark' ? 'Modo claro' : 'Modo escuro'} />
          </ListItemButton>

          <ListItemButton
            onClick={() => {
              logout();
              onClose();
              navigate('/login');
            }}
          >
            <ListItemIcon sx={{ minWidth: 42 }}>
              <LogoutIcon />
            </ListItemIcon>

            <ListItemText primary="Sair" />
          </ListItemButton>
        </List>
      </Box>
    </Drawer>
  );
}
