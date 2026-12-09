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
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import { useState } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';
import { DURATION, EASE_STANDARD } from '../../theme/motion';
import { useAuth } from '../../hooks/useAuth';
import { adminNavItems, mainNavItems, SIDEBAR_INSET, SIDEBAR_WIDTH, type NavItem } from './navItems';
import logo from '../../assets/giardellivet-logo.png';

// Mesma paleta do painel da marca na tela de login - o menu e o "painel
// verde" da plataforma, igual no modo claro e no escuro.
const BRAND = {
  deep: '#14261A',
  base: '#1F3A25',
  sage: 'rgba(110, 137, 107, 0.34)',
  goldGlow: 'rgba(196, 160, 107, 0.18)',
  gold: '#C4A06B',
  cream: '#F3F1EA',
  creamMuted: 'rgba(243, 241, 234, 0.68)',
  creamFaint: 'rgba(243, 241, 234, 0.42)',
  hairline: 'rgba(243, 241, 234, 0.12)',
};

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;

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
          color: active ? BRAND.cream : BRAND.creamMuted,
          transition: `background-color ${DURATION.navSelect}ms ${EASE_STANDARD}, color ${DURATION.navSelect}ms ${EASE_STANDARD}, transform ${DURATION.press}ms ${EASE_STANDARD}`,

          '@media (hover: hover) and (pointer: fine)': {
            '&:hover': { color: BRAND.cream, backgroundColor: 'rgba(243, 241, 234, 0.06)' },
          },

          '&.Mui-selected': {
            backgroundColor: 'rgba(243, 241, 234, 0.11)',
            boxShadow: `inset 0 0 0 1px ${BRAND.hairline}, inset 0 1px 0 rgba(255,255,255,0.06)`,
            '@media (hover: hover) and (pointer: fine)': {
              '&:hover': { backgroundColor: 'rgba(243, 241, 234, 0.15)' },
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
              backgroundColor: BRAND.gold,
            },
          },

          '&:active': { transform: 'scale(0.98)' },
        }}
      >
        <ListItemIcon sx={{ minWidth: 34, color: active ? BRAND.gold : 'inherit' }}>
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
        color: BRAND.creamFaint,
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
        left: SIDEBAR_INSET,
        top: SIDEBAR_INSET,
        bottom: SIDEBAR_INSET,
        overflow: 'hidden',
        borderRadius: '24px',
        color: BRAND.cream,
        // Painel verde-floresta flutuando com margem (como o painel da marca
        // no login): vinheta nas bordas, brilhos sage/dourado e granulado.
        background: `
          radial-gradient(140% 90% at 50% 30%, transparent 55%, rgba(5, 12, 7, 0.32) 100%),
          radial-gradient(120% 60% at 0% 0%, ${BRAND.sage} 0%, transparent 60%),
          radial-gradient(110% 50% at 100% 100%, ${BRAND.goldGlow} 0%, transparent 65%),
          linear-gradient(170deg, ${BRAND.base} 0%, ${BRAND.deep} 100%)
        `,
        boxShadow: `
          inset 0 1px 0 rgba(255,255,255,0.08),
          inset 0 0 0 1px rgba(255,255,255,0.04),
          0 2px 4px rgba(20, 38, 26, 0.12),
          0 30px 60px -30px rgba(20, 38, 26, 0.55)
        `,
        zIndex: (theme) => theme.zIndex.appBar,

        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          backgroundImage: GRAIN,
          opacity: 0.08,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
        },
        '& > *': { position: 'relative', zIndex: 1 },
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
          mt: 2,
          '@media (max-height: 800px)': { mt: 1.25 },
          mb: 1,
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
          sx={{
            display: 'block',
            width: 150,
            '@media (max-height: 800px)': { width: 116 },
            maxWidth: '100%',
            height: 'auto',
            // Letras do logo sao pretas: no painel verde ele fica numa placa
            // bege, igual na tela de login.
            backgroundColor: '#F6F0E3',
            borderRadius: '14px',
            px: 1.25,
            py: 0.75,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 10px 24px -12px rgba(0,0,0,0.5)',
          }}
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
      <Box sx={{ flexShrink: 0, borderTop: `1px solid ${BRAND.hairline}`, p: 1.25 }}>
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
            '@media (hover: hover) and (pointer: fine)': { '&:hover': { backgroundColor: 'rgba(243, 241, 234, 0.08)' } },
          }}
        >
          <Avatar
            sx={{
              width: 34,
              height: 34,
              fontSize: '0.8rem',
              fontWeight: 700,
              borderRadius: '10px',
              bgcolor: BRAND.gold,
              color: BRAND.deep,
            }}
          >
            {initials(user?.name)}
          </Avatar>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.25 }}>
              {user?.name}
            </Typography>
            <Typography noWrap sx={{ fontSize: '0.72rem', color: BRAND.creamMuted }}>
              {user?.role === 'ADMIN' ? 'Administrador' : 'Veterinário'}
            </Typography>
          </Box>

          <UnfoldMoreIcon fontSize="small" sx={{ color: BRAND.creamFaint }} />
        </ButtonBase>

        <Menu
          anchorEl={accountAnchor}
          open={Boolean(accountAnchor)}
          onClose={closeAccount}
          anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          slotProps={{ paper: { sx: { width: SIDEBAR_WIDTH - 20, mt: -1, borderRadius: '12px' } } }}
        >
          {/* "Trocar senha" saiu daqui: o administrador define as senhas de
              todos em Usuarios > (usuario) > Definir nova senha. */}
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
