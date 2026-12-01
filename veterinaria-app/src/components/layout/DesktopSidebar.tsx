import {
  Avatar,
  Box,
  ButtonBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';

import LogoutIcon from '@mui/icons-material/Logout';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import { useState } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';
import { DURATION, EASE_STANDARD } from '../../theme/motion';
import { useAuth } from '../../hooks/useAuth';
import { adminNavItems, mainNavItems, SIDEBAR_WIDTH, type NavItem } from './navItems';
import logo from '../../assets/giardellivet-logo.png';

function initials(name: string | undefined) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/**
 * Menu lateral do desktop.
 *
 * Antes: logo grande + bloco "Bem-vindo" + 3 acoes de conta empilhadas
 * ocupavam tanto espaco que a lista de navegacao rolava por dentro e a
 * secao Administracao ficava cortada. Agora a navegacao e mais densa, a
 * conta do usuario vira uma linha compacta no rodape (avatar + nome +
 * acoes em icones) e tudo cabe sem rolagem em telas de notebook.
 */
export default function DesktopSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null);
  const closeAccount = () => setAccountAnchor(null);

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const renderItem = (item: NavItem) => {
    const active = isActive(item.path);

    return (
      <ListItemButton
        key={item.path}
        selected={active}
        onClick={() => navigate(item.path)}
        sx={{
          mx: 1.25,
          mb: 0.25,
          minHeight: 38,
          '@media (max-height: 800px)': { minHeight: 34 },
          px: 1.5,
          borderRadius: '12px',
          position: 'relative',
          color: active ? 'text.primary' : 'text.secondary',
          transition: `background-color ${DURATION.navSelect}ms ${EASE_STANDARD}, color ${DURATION.navSelect}ms ${EASE_STANDARD}, transform ${DURATION.press}ms ${EASE_STANDARD}`,

          '@media (hover: hover) and (pointer: fine)': {
            '&:hover': { color: 'text.primary' },
          },

          '&.Mui-selected': {
            backgroundColor: (theme) =>
              theme.palette.mode === 'dark' ? 'rgba(95, 160, 96, 0.16)' : 'rgba(53, 96, 53, 0.08)',
            '@media (hover: hover) and (pointer: fine)': {
              '&:hover': {
                backgroundColor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(95, 160, 96, 0.22)' : 'rgba(53, 96, 53, 0.12)',
              },
            },
            // Marcador vertical da pagina atual.
            '&::before': {
              content: '""',
              position: 'absolute',
              left: -10,
              top: 10,
              bottom: 10,
              width: 3,
              borderRadius: 3,
              backgroundColor: 'primary.main',
            },
          },

          '&:active': { transform: 'scale(0.98)' },
        }}
      >
        <ListItemIcon sx={{ minWidth: 34, color: active ? 'primary.main' : 'inherit' }}>
          <item.Icon fontSize="small" />
        </ListItemIcon>

        <ListItemText
          primary={item.label}
          slotProps={{ primary: { sx: { fontSize: '0.875rem', fontWeight: active ? 600 : 500 } } }}
        />
      </ListItemButton>
    );
  };

  const sectionLabel = (text: string) => (
    <Typography
      sx={{
        px: 2.75,
        pt: 1.5,
        pb: 0.75,
        fontSize: '0.7rem',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'text.disabled',
        '@media (max-height: 800px)': { pt: 0.75, pb: 0.5 },
      }}
    >
      {text}
    </Typography>
  );

  return (
    <Box
      component="nav"
      aria-label="Navegação principal"
      sx={{
        display: { xs: 'none', md: 'flex' },
        width: SIDEBAR_WIDTH,
        flexDirection: 'column',
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
        backgroundColor: 'background.paper',
        borderRight: '1px solid',
        borderColor: 'divider',
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      {/* Logo */}
      {/* O logo e alto (cavalo em cima do nome, 387x252): com altura fixa de
          52px ele ficava com ~80px de largura e o nome ilegivel. Agora ocupa a
          largura util do menu, centralizado. */}
      <Box
        component="button"
        type="button"
        onClick={() => navigate('/dashboard')}
        aria-label="Ir para o início"
        sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mx: 2,
          mt: 1.5,
          '@media (max-height: 800px)': { mt: 1 },
          mb: 0.5,
          p: 0,
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          borderRadius: '12px',
        }}
      >
        <Box
          component="img"
          src={logo}
          alt="Giardelli Vet - Clínica de Equinos"
          sx={(theme) => ({
            display: 'block',
            width: 132,
            '@media (max-height: 800px)': { width: 100 },
            maxWidth: '100%',
            height: 'auto',
            // Logo verde-escuro com fundo branco: no modo escuro vira uma placa clara arredondada.
            ...(theme.palette.mode === 'dark' && { backgroundColor: '#FFFFFF', borderRadius: '12px', p: 0.75, width: 148 }),
          })}
        />
      </Box>

      {/* Navegacao */}
      <Box sx={{ flex: 1, overflowY: 'auto', pb: 1, '@media (max-height: 800px)': { pb: 0 } }}>
        {sectionLabel('Clínica')}
        <List disablePadding>{mainNavItems.map(renderItem)}</List>

        {user?.role === 'ADMIN' && (
          <>
            {sectionLabel('Administração')}
            <List disablePadding>{adminNavItems.map(renderItem)}</List>
          </>
        )}
      </Box>

      {/* Conta: linha compacta que abre as acoes (tema, senha, sair) */}
      <Box sx={{ flexShrink: 0, borderTop: '1px solid', borderColor: 'divider', p: 1.25 }}>
        <ButtonBase
          onClick={(event) => setAccountAnchor(event.currentTarget)}
          aria-haspopup="menu"
          aria-expanded={Boolean(accountAnchor)}
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            p: 1,
            borderRadius: '12px',
            textAlign: 'left',
            transition: `background-color ${DURATION.hoverColor}ms ${EASE_STANDARD}`,
            '@media (hover: hover) and (pointer: fine)': { '&:hover': { backgroundColor: 'action.hover' } },
          }}
        >
          <Avatar
            sx={{
              width: 34,
              height: 34,
              fontSize: '0.8rem',
              fontWeight: 700,
              borderRadius: '10px',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            {initials(user?.name)}
          </Avatar>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.25 }}>
              {user?.name}
            </Typography>
            <Typography noWrap sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              {user?.role === 'ADMIN' ? 'Administrador' : 'Veterinário'}
            </Typography>
          </Box>

          <UnfoldMoreIcon fontSize="small" sx={{ color: 'text.disabled' }} />
        </ButtonBase>

        <Menu
          anchorEl={accountAnchor}
          open={Boolean(accountAnchor)}
          onClose={closeAccount}
          anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          slotProps={{ paper: { sx: { width: SIDEBAR_WIDTH - 20, mt: -1, borderRadius: '12px' } } }}
        >
          <MenuItem
            onClick={() => {
              closeAccount();
              navigate('/account/password');
            }}
          >
            <ListItemIcon>
              <LockOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Trocar senha
          </MenuItem>

          <MenuItem
            onClick={() => {
              closeAccount();
              logout();
              navigate('/login');
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            Sair
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
}
