import {
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from '@mui/material';

import HomeIcon from '@mui/icons-material/Home';
import PetsIcon from '@mui/icons-material/Pets';
import PeopleIcon from '@mui/icons-material/People';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

import { useLocation, useNavigate } from 'react-router-dom';

interface MobileNavigationProps {
  onMoreClick: () => void;
}

export default function MobileNavigation({ onMoreClick }: MobileNavigationProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const getValue = () => {
    if (location.pathname.startsWith('/visits')) {
      return '/visits';
    }

    if (location.pathname.startsWith('/clients')) {
      return '/clients';
    }

    return '/dashboard';
  };

  const handleChange = (value: string) => {
    if (value === '/more') {
      onMoreClick();
      return;
    }

    navigate(value);
  };

  return (
    <Paper
      sx={{
        display: {
          xs: 'block',
          md: 'none',
        },
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1200,
      }}
      elevation={8}
    >
      <BottomNavigation
        value={getValue()}
        onChange={(_, value) => handleChange(value)}
        showLabels
      >
        <BottomNavigationAction
          label="Início"
          value="/dashboard"
          icon={<HomeIcon />}
        />

        <BottomNavigationAction
          label="Visitas"
          value="/visits"
          icon={<PetsIcon />}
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
