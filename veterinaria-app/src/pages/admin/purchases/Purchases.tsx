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
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { usePurchasesQuery } from "../../../hooks/api/usePurchases";
import { getPurchaseTotal } from "../../../mocks/purchases";
import { formatCurrency, formatDateBR, getPurchaseStatusColor, getPurchaseStatusLabel } from "../../../utils/format";

export default function Purchases() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: purchases = [], isLoading, isError } = usePurchasesQuery();

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return purchases;

    return purchases.filter((purchase) => purchase.supplier.toLowerCase().includes(term));
  }, [search, purchases]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando compras...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar as compras.</Typography>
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
            Compras
          </Typography>

          <Typography color="text.secondary">
            Pedidos de reposição de estoque junto a fornecedores.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/admin/purchases/new")}
        >
          Nova compra
        </Button>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por fornecedor..."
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
              <TableCell>Fornecedor</TableCell>
              <TableCell>Data</TableCell>
              <TableCell align="right">Itens</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell padding="checkbox" />
            </TableRow>
          </TableHead>

          <TableBody>
            {filtered.map((purchase) => (
              <TableRow
                key={purchase.id}
                hover
                sx={{ cursor: "pointer" }}
                onClick={() => navigate(`/admin/purchases/${purchase.id}`)}
              >
                <TableCell sx={{ fontWeight: 600 }}>{purchase.supplier}</TableCell>

                <TableCell>{formatDateBR(purchase.date)}</TableCell>

                <TableCell align="right">{purchase.items.length}</TableCell>

                <TableCell align="right">{formatCurrency(getPurchaseTotal(purchase))}</TableCell>

                <TableCell>
                  <Chip
                    label={getPurchaseStatusLabel(purchase.status)}
                    color={getPurchaseStatusColor(purchase.status)}
                    size="small"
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
                  Nenhuma compra encontrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Lista em cards (mobile) */}
      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {filtered.map((purchase) => (
          <Card
            key={purchase.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/admin/purchases/${purchase.id}`)}
          >
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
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
                    <ShoppingCartIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {purchase.supplier}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {formatDateBR(purchase.date)} • {purchase.items.length}{" "}
                      {purchase.items.length === 1 ? "item" : "itens"}
                    </Typography>
                  </Box>
                </Box>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {formatCurrency(getPurchaseTotal(purchase))}
                    </Typography>

                    <Chip
                      label={getPurchaseStatusLabel(purchase.status)}
                      color={getPurchaseStatusColor(purchase.status)}
                      size="small"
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
                Nenhuma compra encontrada.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
