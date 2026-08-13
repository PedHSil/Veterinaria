import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import HomeIcon from '@mui/icons-material/Home';
import PetsIcon from '@mui/icons-material/Pets';
import PeopleIcon from '@mui/icons-material/People';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ScienceIcon from '@mui/icons-material/Science';
import InventoryIcon from '@mui/icons-material/Inventory';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AssessmentIcon from '@mui/icons-material/Assessment';
import LogoutIcon from '@mui/icons-material/Logout';

import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function DesktopSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();

  const mainItems = [
    {
      label: 'Início',
      path: '/dashboard',
      icon: <HomeIcon />,
    },
    {
      label: 'Visitas',
      path: '/visits',
      icon: <PetsIcon />,
    },
    {
      label: 'Clientes',
      path: '/clients',
      icon: <PeopleIcon />,
    },
    {
      label: 'Animais',
      path: '/animals',
      icon: <PetsIcon />,
    },
    {
      label: 'Receitas',
      path: '/prescriptions',
      icon: <ReceiptLongIcon />,
    },
    {
      label: 'Exames',
      path: '/purchase-exams',
      icon: <ScienceIcon />,
    },
  ];

  const adminItems = [
    {
      label: 'Estoque',
      path: '/admin/inventory',
      icon: <InventoryIcon />,
    },
    {
      label: 'Compras',
      path: '/admin/purchases',
      icon: <ShoppingCartIcon />,
    },
    {
      label: 'Financeiro',
      path: '/admin/financial',
      icon: <AccountBalanceIcon />,
    },
    {
      label: 'Relatórios',
      path: '/admin/reports',
      icon: <AssessmentIcon />,
    },
  ];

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
          height: 72,
          display: 'flex',
          alignItems: 'center',
          px: 3,
        }}
      >
        <Typography
          variant="h5"
          sx={{fontWeight: 700,}}
          color="primary"
        >
          VetCare
        </Typography>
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
          {mainItems.map((item) => (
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
                {item.icon}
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
              {adminItems.map((item) => (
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
                    {item.icon}
                  </ListItemIcon>

                  <ListItemText primary={item.label} />
                </ListItemButton>
              ))}
            </List>
          </>
        )}
      </Box>

      {/* Logout */}
      <Box sx={{ p: 1 }}>
        <Divider sx={{ mb: 1 }} />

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