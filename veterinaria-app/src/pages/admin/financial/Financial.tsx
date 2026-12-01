import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  IconButton,
  MenuItem,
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
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import CheckIcon from "@mui/icons-material/Check";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useTransactionsQuery } from "../../../hooks/api/useTransactions";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { useClinicSettingsQuery } from "../../../hooks/api/useClinicSettings";
import {
  useFillAttendanceServiceValueMutation,
  useFillKmValueMutation,
  usePendingAttendanceServicesQuery,
} from "../../../hooks/api/useVisitAttendance";
import type { Transaction } from "../../../types/financial";
import {
  formatCurrency,
  formatDateBR,
  getTransactionStatusColor,
  getTransactionStatusLabel,
} from "../../../utils/format";

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

type TypeFilter = "TODOS" | Transaction["type"];
type StatusFilter = "TODOS" | Transaction["status"];

export default function Financial() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("TODOS");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("TODOS");
  const [clientFilter, setClientFilter] = useState<string>("TODOS");

  const { data: transactions = [], isLoading, isError } = useTransactionsQuery();
  const { data: clients = [] } = useClientsQuery();

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.dueDate.slice(0, 7) === month),
    [transactions, month],
  );

  const summary = useMemo(() => {
    const receitas = monthTransactions.filter((t) => t.type === "RECEITA");
    const despesas = monthTransactions.filter((t) => t.type === "DESPESA");

    const totalReceitas = receitas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const totalDespesas = despesas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return {
      totalReceitas,
      totalDespesas,
      saldo: totalReceitas - totalDespesas,
      pendentes: monthTransactions.filter((t) => t.status === "PENDENTE" || t.status === "ATRASADO").length,
    };
  }, [monthTransactions]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    return monthTransactions.filter((t) => {
      if (typeFilter !== "TODOS" && t.type !== typeFilter) return false;
      if (statusFilter !== "TODOS" && t.status !== statusFilter) return false;
      if (clientFilter !== "TODOS" && t.clientId !== clientFilter) return false;
      if (term && !t.description.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [search, monthTransactions, typeFilter, statusFilter, clientFilter]);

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

          <Typography color="text.secondary">Fechamento do mês, receitas e despesas da clínica.</Typography>
        </Box>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <Button
            variant="outlined"
            startIcon={<ReceiptLongIcon />}
            onClick={() => navigate("/admin/financial/charges/new")}
          >
            Nova cobrança
          </Button>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/admin/financial/new")}
          >
            Novo lançamento
          </Button>
        </Stack>
      </Box>

      <PendingServicesCard />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 2, backgroundColor: "success.main", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <TrendingUpIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">Receitas do mês</Typography>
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
                  <Typography variant="body2" color="text.secondary">Despesas do mês</Typography>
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
                  <Typography variant="body2" color="text.secondary">Saldo do mês</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{formatCurrency(summary.saldo)}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={1.5}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                type="month"
                label="Mês do fechamento"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: { xs: "100%", sm: 220 } }}
              />

              <TextField
                fullWidth
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por descrição..."
                slotProps={{
                  input: { startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} /> },
                }}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                select
                label="Tipo"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
                sx={{ width: { xs: "100%", sm: 200 } }}
              >
                <MenuItem value="TODOS">Todos os tipos</MenuItem>
                <MenuItem value="RECEITA">Receita</MenuItem>
                <MenuItem value="DESPESA">Despesa</MenuItem>
              </TextField>

              <TextField
                select
                label="Status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                sx={{ width: { xs: "100%", sm: 200 } }}
              >
                <MenuItem value="TODOS">Todos os status</MenuItem>
                <MenuItem value="PENDENTE">Pendente</MenuItem>
                <MenuItem value="PAGO">Pago</MenuItem>
                <MenuItem value="ATRASADO">Atrasado</MenuItem>
              </TextField>

              <TextField
                select
                label="Cliente"
                value={clientFilter}
                onChange={(event) => setClientFilter(event.target.value)}
                sx={{ width: { xs: "100%", sm: 220 } }}
              >
                <MenuItem value="TODOS">Todos os clientes</MenuItem>
                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>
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
                  <TableCell sx={{ fontWeight: 600 }}>
                    {transaction.description}
                    {transaction.origin === "COBRANCA_AVULSA" && (
                      <Chip label="Cobrança avulsa" size="small" sx={{ ml: 1 }} />
                    )}
                  </TableCell>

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
                  Nenhum lançamento encontrado com os filtros aplicados.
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

                    {transaction.origin === "COBRANCA_AVULSA" && (
                      <Chip label="Cobrança avulsa" size="small" sx={{ mt: 0.5 }} />
                    )}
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
                Nenhum lançamento encontrado com os filtros aplicados.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}

/**
 * Serviços de atendimento lançados por um VETERINARIO sem valor (fica em
 * aberto até o admin preencher). Some da tela quando não há nada pendente.
 */
interface PendingDraft {
  value: string;
  installmentsCount: string;
  firstDueDate: string;
}

function PendingServicesCard() {
  const { data: pending = [] } = usePendingAttendanceServicesQuery();
  const { data: clinicSettings } = useClinicSettingsQuery();
  const fillValue = useFillAttendanceServiceValueMutation();
  const fillKm = useFillKmValueMutation();
  const [drafts, setDrafts] = useState<Record<string, PendingDraft>>({});
  const [kmDrafts, setKmDrafts] = useState<Record<string, { value: string; targetServiceId: string }>>({});
  const navigate = useNavigate();

  if (pending.length === 0) return null;

  // Sugestao de valor pro km pendente: km rodado * valor por km configurado
  // em Configuracoes da clinica, pra nao digitar o mesmo valor toda vez.
  // So preenche quando os dois numeros fazem sentido - senao fica em branco,
  // igual antes.
  const suggestedKmValue = (item: (typeof pending)[number]): string => {
    const rate = Number(clinicSettings?.kmRate ?? 0);
    const distance = Number(item.kmDistance ?? "");
    if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(distance) || distance <= 0) return "";
    return (rate * distance).toFixed(2);
  };

  const getDraft = (item: (typeof pending)[number]): PendingDraft =>
    drafts[item.id] ?? { value: "", installmentsCount: "1", firstDueDate: item.visitDate };

  const updateDraft = (itemId: string, patch: Partial<PendingDraft>, item: (typeof pending)[number]) => {
    setDrafts((current) => ({
      ...current,
      [itemId]: { ...getDraft(item), ...current[itemId], ...patch },
    }));
  };

  const handleSave = async (item: (typeof pending)[number]) => {
    const draft = getDraft(item);
    if (!draft.value || !Number.isFinite(Number(draft.value)) || Number(draft.value) <= 0) return;

    const installmentsCount = Math.max(1, Number(draft.installmentsCount) || 1);

    await fillValue.mutateAsync({
      visitId: item.visitId,
      animalId: item.animalId,
      serviceId: item.id,
      value: draft.value,
      installmentsCount,
      firstDueDate: installmentsCount > 1 ? draft.firstDueDate || item.visitDate : undefined,
    });

    setDrafts((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  const getKmDraft = (item: (typeof pending)[number]) =>
    kmDrafts[item.id] ?? { value: suggestedKmValue(item), targetServiceId: item.eligibleTargets?.[0]?.id ?? "" };

  const updateKmDraft = (
    itemId: string,
    patch: Partial<{ value: string; targetServiceId: string }>,
    item: (typeof pending)[number],
  ) => {
    setKmDrafts((current) => ({
      ...current,
      [itemId]: { ...getKmDraft(item), ...current[itemId], ...patch },
    }));
  };

  const handleSaveKm = async (item: (typeof pending)[number]) => {
    const draft = getKmDraft(item);
    if (!draft.value || !Number.isFinite(Number(draft.value)) || Number(draft.value) <= 0) return;
    if (!draft.targetServiceId) return;

    await fillKm.mutateAsync({
      visitId: item.visitId,
      animalId: item.animalId,
      serviceId: item.id,
      value: draft.value,
      targetServiceId: draft.targetServiceId,
    });

    setKmDrafts((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  return (
    <Card sx={{ mb: 3, borderColor: "warning.main", borderWidth: 1, borderStyle: "solid" }}>
      <CardContent>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1.5 }}>
          <HourglassEmptyIcon color="warning" />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Pendências de valor
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Serviços lançados por veterinários que ainda precisam de um valor. Preencha para
              gerar a cobrança no Financeiro.
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={1}>
          {pending.map((item) => {
            const draft = getDraft(item);
            const hasInstallments = Number(draft.installmentsCount) > 1;

            return (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  gap: 1.5,
                  alignItems: { xs: "stretch", sm: "center" },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  p: 1.5,
                }}
              >
                <Box
                  sx={{ flex: 1, minWidth: 0, cursor: "pointer" }}
                  onClick={() => navigate(`/visits/${item.visitId}`)}
                >
                  <Typography sx={{ fontWeight: 600 }}>
                    {item.isKm ? `Km rodado — ${item.kmDistance ?? "?"} km` : item.description}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {item.animalName} • {item.clientName} • {formatDateBR(item.visitDate)}
                  </Typography>
                </Box>

                {item.isKm ? (
                  (() => {
                    const kmDraft = getKmDraft(item);
                    const targets = item.eligibleTargets ?? [];

                    if (targets.length === 0) {
                      return (
                        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
                          Aguardando outro serviço com valor neste atendimento para somar o km.
                        </Typography>
                      );
                    }

                    return (
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { xs: "stretch", sm: "center" } }}>
                        <TextField
                          select
                          size="small"
                          label="Somar ao serviço"
                          value={kmDraft.targetServiceId}
                          onChange={(event) => updateKmDraft(item.id, { targetServiceId: event.target.value }, item)}
                          sx={{ width: { xs: "100%", sm: 200 } }}
                        >
                          {targets.map((target) => (
                            <MenuItem key={target.id} value={target.id}>
                              {target.description} ({formatCurrency(target.value ?? 0)})
                            </MenuItem>
                          ))}
                        </TextField>

                        <TextField
                          type="number"
                          size="small"
                          label="Valor do km (R$)"
                          value={kmDraft.value}
                          onChange={(event) => updateKmDraft(item.id, { value: event.target.value }, item)}
                          sx={{ width: { xs: "100%", sm: 130 } }}
                        />

                        <IconButton
                          color="primary"
                          onClick={() => handleSaveKm(item)}
                          disabled={fillKm.isPending || !kmDraft.value || !kmDraft.targetServiceId}
                        >
                          <CheckIcon />
                        </IconButton>
                      </Stack>
                    );
                  })()
                ) : (
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { xs: "stretch", sm: "center" } }}>
                    <TextField
                      type="number"
                      size="small"
                      label="Valor (R$)"
                      value={draft.value}
                      onChange={(event) => updateDraft(item.id, { value: event.target.value }, item)}
                      sx={{ width: { xs: "100%", sm: 120 } }}
                    />

                    <TextField
                      type="number"
                      size="small"
                      label="Parcelas"
                      value={draft.installmentsCount}
                      onChange={(event) => updateDraft(item.id, { installmentsCount: event.target.value }, item)}
                      sx={{ width: { xs: "100%", sm: 90 } }}
                    />

                    {hasInstallments && (
                      <TextField
                        type="date"
                        size="small"
                        label="1º vencimento"
                        value={draft.firstDueDate}
                        onChange={(event) => updateDraft(item.id, { firstDueDate: event.target.value }, item)}
                        slotProps={{ inputLabel: { shrink: true } }}
                        sx={{ width: { xs: "100%", sm: 160 } }}
                      />
                    )}

                    <IconButton
                      color="primary"
                      onClick={() => handleSave(item)}
                      disabled={fillValue.isPending || !draft.value}
                    >
                      <CheckIcon />
                    </IconButton>
                  </Stack>
                )}
              </Box>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
