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
import InventoryIcon from "@mui/icons-material/Inventory";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useInventoryQuery } from "../../../hooks/api/useInventory";
import { isExpiringSoon, isLowStock } from "../../../mocks/inventory";
import { formatDateBR, formatInventoryCategory } from "../../../utils/format";

export default function Inventory() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: inventory = [], isLoading, isError } = useInventoryQuery();

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return inventory;

    return inventory.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        item.supplier.toLowerCase().includes(term),
    );
  }, [search, inventory]);

  const lowStockCount = inventory.filter(isLowStock).length;
  const expiringCount = inventory.filter((item) => isExpiringSoon(item)).length;

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando estoque...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar o estoque.</Typography>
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
            Estoque
          </Typography>

          <Typography color="text.secondary">
            Medicamentos, vacinas e materiais disponíveis.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/admin/inventory/new")}
        >
          Novo item
        </Button>
      </Box>

      {(lowStockCount > 0 || expiringCount > 0) && (
        <Card sx={{ mb: 2, borderLeft: "4px solid", borderColor: "warning.main" }}>
          <CardContent>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <WarningAmberIcon color="warning" />

              <Typography variant="body2">
                {lowStockCount > 0 && `${lowStockCount} ${lowStockCount === 1 ? "item" : "itens"} com estoque baixo`}
                {lowStockCount > 0 && expiringCount > 0 && " • "}
                {expiringCount > 0 && `${expiringCount} ${expiringCount === 1 ? "item" : "itens"} vencendo em até 30 dias`}
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      )}

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por item ou fornecedor..."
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
              <TableCell>Item</TableCell>
              <TableCell>Categoria</TableCell>
              <TableCell>Fornecedor</TableCell>
              <TableCell>Validade</TableCell>
              <TableCell align="right">Quantidade</TableCell>
              <TableCell>Situação</TableCell>
              <TableCell padding="checkbox" />
            </TableRow>
          </TableHead>

          <TableBody>
            {filtered.map((item) => (
              <TableRow
                key={item.id}
                hover
                sx={{ cursor: "pointer" }}
                onClick={() => navigate(`/admin/inventory/${item.id}`)}
              >
                <TableCell sx={{ fontWeight: 600 }}>{item.name}</TableCell>

                <TableCell>{formatInventoryCategory(item.category)}</TableCell>

                <TableCell>{item.supplier || "-"}</TableCell>

                <TableCell>{item.expirationDate ? formatDateBR(item.expirationDate) : "-"}</TableCell>

                <TableCell align="right">
                  {item.quantity} {item.unit}
                </TableCell>

                <TableCell>
                  <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap" }}>
                    {isLowStock(item) && <Chip label="Estoque baixo" color="warning" size="small" />}
                    {isExpiringSoon(item) && <Chip label="Vencendo" color="error" size="small" />}
                    {!isLowStock(item) && !isExpiringSoon(item) && (
                      <Chip label="Normal" color="success" size="small" variant="outlined" />
                    )}
                  </Stack>
                </TableCell>

                <TableCell padding="checkbox">
                  <ChevronRightIcon color="action" fontSize="small" />
                </TableCell>
              </TableRow>
            ))}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  Nenhum item encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Lista em cards (mobile) */}
      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {filtered.map((item) => (
          <Card
            key={item.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/admin/inventory/${item.id}`)}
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
                    <InventoryIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {item.name}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" noWrap>
                      {formatInventoryCategory(item.category)} • {item.supplier}
                    </Typography>

                    {item.expirationDate && (
                      <Typography variant="body2" color="text.secondary">
                        Validade: {formatDateBR(item.expirationDate)}
                      </Typography>
                    )}
                  </Box>
                </Box>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {item.quantity} {item.unit}
                    </Typography>

                    {isLowStock(item) && <Chip label="Estoque baixo" color="warning" size="small" />}

                    {isExpiringSoon(item) && <Chip label="Vencendo" color="error" size="small" />}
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
                Nenhum item encontrado.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
