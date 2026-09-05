import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useSystemUsersQuery } from "../../../hooks/api/useSystemUsers";

export default function Users() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: users = [], isLoading, isError } = useSystemUsersQuery();

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return users;

    return users.filter(
      (user) => user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
    );
  }, [search, users]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando usuários...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar os usuários.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Usuários
          </Typography>

          <Typography color="text.secondary">Pessoas com acesso ao sistema.</Typography>
        </Box>

        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate("/admin/users/new")}>
          Novo usuário
        </Button>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome ou e-mail..."
            slotProps={{
              input: { startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} /> },
            }}
          />
        </CardContent>
      </Card>

      {/* Tabela (telas médias e maiores) */}
      <TableContainer
        component={Card}
        sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nome</TableCell>
              <TableCell>E-mail</TableCell>
              <TableCell>Telefone</TableCell>
              <TableCell>Papel</TableCell>
              <TableCell>Status</TableCell>
              <TableCell padding="checkbox" />
            </TableRow>
          </TableHead>

          <TableBody>
            {filtered.map((user) => (
              <TableRow
                key={user.id}
                hover
                sx={{ cursor: "pointer" }}
                onClick={() => navigate(`/admin/users/${user.id}`)}
              >
                <TableCell sx={{ fontWeight: 600 }}>{user.name}</TableCell>

                <TableCell>{user.email}</TableCell>

                <TableCell>{user.phone}</TableCell>

                <TableCell>
                  <Chip
                    label={user.role === "ADMIN" ? "Administrador" : "Veterinário"}
                    size="small"
                    color={user.role === "ADMIN" ? "primary" : "default"}
                  />
                </TableCell>

                <TableCell>
                  <Chip
                    label={user.active ? "Ativo" : "Inativo"}
                    size="small"
                    color={user.active ? "success" : "default"}
                  />
                </TableCell>

                <TableCell padding="checkbox">
                  <ChevronRightIcon color="action" fontSize="small" />
                </TableCell>
              </TableRow>
            ))}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  Nenhum usuário encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Lista em cards (mobile) */}
      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {filtered.map((user) => (
          <Card
            key={user.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/admin/users/${user.id}`)}
          >
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "action.hover",
                      flexShrink: 0,
                    }}
                  >
                    <PersonIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {user.name}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" noWrap>
                      {user.email}
                    </Typography>
                  </Box>
                </Box>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                    <Chip
                      label={user.role === "ADMIN" ? "Administrador" : "Veterinário"}
                      size="small"
                      color={user.role === "ADMIN" ? "primary" : "default"}
                    />

                    <Chip
                      label={user.active ? "Ativo" : "Inativo"}
                      size="small"
                      color={user.active ? "success" : "default"}
                    />
                  </Stack>

                  <ChevronRightIcon color="action" />
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))}

        {filtered.length === 0 && (
          <Card>
            <CardContent>
              <Typography sx={{ py: 3, textAlign: "center", color: "text.secondary" }}>
                Nenhum usuário encontrado.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
