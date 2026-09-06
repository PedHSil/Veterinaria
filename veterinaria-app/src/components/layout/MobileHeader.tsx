import {
  AppBar,
  Box,
  IconButton,
  Toolbar,
} from '@mui/material';

import MenuIcon from '@mui/icons-material/Menu';

import logo from '../../assets/giardellivet-logo.png';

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
        borderBottom: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
      }}
    >
      <Toolbar
        sx={{
          minHeight: '64px !important',
          justifyContent: 'space-between',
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
            sx={{ height: 36, width: 'auto' }}
          />
        </Box>

        <IconButton
          onClick={onMenuClick}
          aria-label="Abrir menu"
          color="inherit"
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}