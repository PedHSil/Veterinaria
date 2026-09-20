import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import LockIcon from "@mui/icons-material/Lock";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { useThemeMode } from "../../theme/ThemeModeContext";
import { adminNavItems, mobileMoreNavItems } from "../../components/layout/navItems";

/**
 * Página exibida na aba "Mais" da navegação mobile, agrupando os itens que
 * não cabem nas 4 abas fixas da bottom navigation (ver MobileNavigation.tsx).
 * No desktop essas opções já aparecem diretamente na sidebar.
 */
export default function More() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
        Mais
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Outras áreas do sistema.
      </Typography>

      <List sx={{ bgcolor: "background.paper", borderRadius: 2 }}>
        {mobileMoreNavItems.map((item) => (
          <ListItemButton key={item.path} onClick={() => navigate(item.path)}>
            <ListItemIcon sx={{ minWidth: 42 }}>
              <item.Icon />
            </ListItemIcon>

            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>

      {user?.role === "ADMIN" && (
        <>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ px: 1, py: 1, mt: 2, display: "block", fontWeight: 600, textTransform: "uppercase" }}
          >
            Administração
          </Typography>

          <List sx={{ bgcolor: "background.paper", borderRadius: 2 }}>
            {adminNavItems.map((item) => (
              <ListItemButton key={item.path} onClick={() => navigate(item.path)}>
                <ListItemIcon sx={{ minWidth: 42 }}>
                  <item.Icon />
                </ListItemIcon>

                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        </>
      )}

      <Divider sx={{ my: 2 }} />

      <List sx={{ bgcolor: "background.paper", borderRadius: 2 }}>
        <ListItemButton onClick={toggleMode}>
          <ListItemIcon sx={{ minWidth: 42 }}>
            {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </ListItemIcon>

          <ListItemText primary={mode === "dark" ? "Modo claro" : "Modo escuro"} />
        </ListItemButton>

        <ListItemButton onClick={() => navigate("/account/password")}>
          <ListItemIcon sx={{ minWidth: 42 }}>
            <LockIcon />
          </ListItemIcon>

          <ListItemText primary="Trocar senha" />
        </ListItemButton>

        <ListItemButton
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText primary="Sair" />
        </ListItemButton>
      </List>
    </Box>
  );
}
