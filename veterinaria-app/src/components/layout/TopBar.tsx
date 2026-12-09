import { Box, Stack, Switch, Typography } from '@mui/material';

import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';

import { useAuth } from '../../hooks/useAuth';
import { useThemeMode } from '../../theme/useThemeMode';
import { greeting, longDate } from '../../utils/greeting';
import { SERIF } from '../../theme/theme';

/**
 * Cabecalho fixo do topo (desktop), presente em todas as telas: data do dia
 * + saudacao com o primeiro nome do usuario, e o modo escuro como um switch.
 * No celular o topo continua sendo o MobileHeader (logo + menu).
 */
export default function TopBar() {
  const { user } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === 'dark';
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? '';

  return (
    <Box
      component="header"
      sx={{
        display: { xs: 'none', md: 'flex' },
        position: 'sticky',
        top: 0,
        zIndex: (theme) => theme.zIndex.appBar - 1,
        height: 72,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        px: { md: 4, lg: 5 },
        borderBottom: '1px solid',
        borderColor: 'divider',
        backdropFilter: 'blur(12px)',
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark' ? 'rgba(20, 22, 26, 0.85)' : 'rgba(238, 231, 217, 0.82)',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, display: 'block', lineHeight: 1.3 }}>
          {longDate()}
        </Typography>
        <Typography noWrap sx={{ fontFamily: SERIF, fontSize: '1.6rem', fontWeight: 400, lineHeight: 1.1, letterSpacing: '-0.01em' }}>
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </Typography>
      </Box>

      <Stack
        component="label"
        direction="row"
        spacing={0.5}
        sx={{
          alignItems: 'center',
          cursor: 'pointer',
          pl: 1.5,
          pr: 0.5,
          py: 0.25,
          borderRadius: '999px',
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          color: 'text.secondary',
        }}
      >
        {isDark ? <DarkModeOutlinedIcon fontSize="small" /> : <LightModeOutlinedIcon fontSize="small" />}
        <Typography variant="body2" sx={{ fontWeight: 500, userSelect: 'none' }}>
          Modo escuro
        </Typography>
        <Switch
          size="small"
          checked={isDark}
          onChange={toggleMode}
          slotProps={{ input: { 'aria-label': 'Modo escuro' } }}
        />
      </Stack>
    </Box>
  );
}
