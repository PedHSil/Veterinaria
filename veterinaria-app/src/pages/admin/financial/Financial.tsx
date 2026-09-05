import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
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
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useTransactionsQuery } from "../../../hooks/api/useTransactions";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { formatCurrency, formatDateBR, getTransactionStatusColor, getTransactionStatusLabel } from "../../../utils/format";

export default function Financial() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: transactions = [], isLoading, isError } = useTransactionsQuery();
  const { data: clients = [] } = useClientsQuery();

  const summary = useMemo(() => {
    const receitas = transactions.filter((t) => t.type === "RECEITA");
    const despesas = transactions.filter((t) => t.type === "DESPESA");

    const totalReceitas = receitas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const totalDespesas = despesas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return {
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
      pendentes: transactions.filter((t) => t.status === "PENDENTE" || t.status === "ATRASADO").length,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return transactions;

    return transactions.filter((t) => t.description.toLowerCase().includes(term));
  }, [search, transactions]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando lançamentos...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar os lançamentos.</Typography>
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
            Financeiro
          </Typography>

          <Typography color="text.secondary">Receitas e despesas da clínica.</Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/admin/financial/new")}
        >
          Novo lançamento
        </Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 2, backgroundColor: "success.main", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <TrendingUpIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">Receitas</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{formatCurrency(summary.totalReceitas)}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 2, backgroundColor: "error.main", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <TrendingDownIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">Despesas</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{formatCurrency(summary.totalDespesas)}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 2, backgroundColor: "primary.main", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <AccountBalanceWalletIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">Saldo</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{formatCurrency(summary.saldo)}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por descrição..."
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
              <TableCell>Descrição</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell>Vencimento</TableCell>
              <TableCell align="right">Valor</TableCell>
              <TableCell>Status</TableCell>
              <TableCell padding="checkbox" />
            </TableRow>
          </TableHead>

          <TableBody>
            {filtered.map((transaction) => {
              const client = clients.find((c) => c.id === transaction.clientId);

              return (
                <TableRow
                  key={transaction.id}
                  hover
                  sx={{ cursor: "pointer" }}
                  onClick={() => navigate(`/admin/financial/${transaction.id}`)}
                >
                  <TableCell sx={{ fontWeight: 600 }}>{transaction.description}</TableCell>

                  <TableCell>{client?.name ?? "-"}</TableCell>

                  <TableCell>{formatDateBR(transaction.dueDate)}</TableCell>

                  <TableCell
                    align="right"
                    sx={{ color: transaction.type === "RECEITA" ? "success.main" : "error.main", fontWeight: 600 }}
                  >
                    {transaction.type === "RECEITA" ? "+" : "-"} {formatCurrency(transaction.amount)}
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={getTransactionStatusLabel(transaction.status)}
                      color={getTransactionStatusColor(transaction.status)}
                      size="small"
                    />
                  </TableCell>

                  <TableCell padding="checkbox">
                    <ChevronRightIcon color="action" fontSize="small" />
                  </TableCell>
                </TableRow>
              );
            })}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  Nenhum lançamento encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Lista em cards (mobile) */}
      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {filtered.map((transaction) => {
          const client = clients.find((c) => c.id === transaction.clientId);

          return (
            <Card
              key={transaction.id}
              sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
              onClick={() => navigate(`/admin/financial/${transaction.id}`)}
            >
              <CardContent>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {transaction.description}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {client ? `${client.name} • ` : ""}Vencimento: {formatDateBR(transaction.dueDate)}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                    <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                      <Typography sx={{ fontWeight: 700, color: transaction.type === "RECEITA" ? "success.main" : "error.main" }}>
                        {transaction.type === "RECEITA" ? "+" : "-"} {formatCurrency(transaction.amount)}
                      </Typography>

                      <Chip
                        label={getTransactionStatusLabel(transaction.status)}
                        color={getTransactionStatusColor(transaction.status)}
                        size="small"
                      />
                    </Stack>

                    <ChevronRightIcon color="action" />
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <Card>
            <CardContent>
              <Typography sx={{ py: 3, textAlign: "center", color: "text.secondary" }}>
                Nenhum lançamento encontrado.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
