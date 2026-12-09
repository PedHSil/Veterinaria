import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import DownloadIcon from "@mui/icons-material/Download";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useMemo, useState } from "react";

import { useVisitsQuery } from "../../../hooks/api/useVisits";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { useTransactionsQuery } from "../../../hooks/api/useTransactions";
import {
  formatCurrency,
  formatDateBR,
  getVisitStatusLabel,
} from "../../../utils/format";
import type { Client } from "../../../types/client";
import { downloadFromApi } from "../../../utils/download";

function firstDayOfCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoDate(year: number, monthIndex: number, day: number): string {
  // Dia 31 num mes de 30 dias (ou 29/30/31 em fevereiro) vira o ultimo dia do mes.
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, monthIndex, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/**
 * Periodo sugerido pra fatura de um cliente, pelo dia de fechamento dele
 * (Client.closingDay - ex: 10, 15, 30; vazio = fim do mes):
 * - ate: o fechamento mais recente que ja chegou (hoje ou antes);
 * - de: o dia seguinte ao ultimo periodo fechado (Client.closedThrough), ou
 *   o dia seguinte ao fechamento anterior quando nunca foi fechado.
 */
function suggestedClientPeriod(client: Client): { from: string; to: string } {
  const now = new Date();
  const todayIso = today();
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = client.closingDay ?? 31;

  let to = isoDate(year, month, day);
  if (to > todayIso) to = isoDate(year, month - 1, day);

  const previousClosing = (() => {
    const [toYear, toMonth] = to.split("-").map(Number);
    return isoDate(toYear, toMonth - 2, day);
  })();
  const from = client.closedThrough && client.closedThrough < to ? addDays(client.closedThrough, 1) : addDays(previousClosing, 1);

  return { from, to };
}

export default function Reports() {
  const theme = useTheme();

  const { data: visits = [] } = useVisitsQuery();
  const { data: clients = [] } = useClientsQuery();
  const { data: transactions = [] } = useTransactionsQuery();

  const [periodFrom, setPeriodFrom] = useState(firstDayOfCurrentMonth());
  const [periodTo, setPeriodTo] = useState(today());
  // "" = todos os clientes (extrato geral). Selecionando um cliente, o PDF
  // vem so com os lancamentos dele no periodo (fechamento financeiro do
  // cliente).
  const [periodClientId, setPeriodClientId] = useState("");
  // Fechamento por cliente: ao gerar a fatura de UM cliente, o periodo ate
  // a data final fica fechado - lancamento retroativo criado depois vai pra
  // proxima fatura dele (ver server/src/lib/billing.ts).
  const [closePeriod, setClosePeriod] = useState(true);
  const queryClient = useQueryClient();
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const periodValid = Boolean(periodFrom) && Boolean(periodTo) && periodFrom <= periodTo;
  const selectedPeriodClient = clients.find((clientOption) => clientOption.id === periodClientId);

  const handleDownloadPeriodReport = async () => {
    if (!periodValid) return;

    setReportError(null);
    setDownloadingReport(true);

    try {
      const clientSuffix = periodClientId
        ? `&clientId=${encodeURIComponent(periodClientId)}${closePeriod ? "&close=1" : ""}`
        : "";
      const selectedClient = clients.find((c) => c.id === periodClientId);
      const clientNameSuffix = selectedClient
        ? `-${selectedClient.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`
        : "";
      await downloadFromApi(
        `/transactions/report/pdf?from=${periodFrom}&to=${periodTo}${clientSuffix}`,
        `extrato-financeiro${clientNameSuffix}-${periodFrom}-a-${periodTo}.pdf`,
      );
      if (periodClientId && closePeriod) {
        await queryClient.invalidateQueries({ queryKey: ["clients"] });
      }
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Não foi possível gerar o relatório.");
    } finally {
      setDownloadingReport(false);
    }
  };

  const visitsByStatus = useMemo(() => {
    const counts = new Map<string, number>();

    for (const visit of visits) {
      const label = getVisitStatusLabel(visit.status);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return Array.from(counts, ([status, total]) => ({ status, total }));
  }, [visits]);

  const clientsByStatus = useMemo(() => {
    const active = clients.filter((c) => c.status === "ATIVO").length;
    const inactive = clients.length - active;

    return [
      { name: "Ativos", value: active, color: theme.palette.success.main },
      { name: "Inativos", value: inactive, color: theme.palette.grey[500] },
    ].filter((entry) => entry.value > 0);
  }, [clients, theme]);

  const financialSummary = useMemo(() => {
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

  const financialData = [
    { name: "Receitas", value: financialSummary.totalReceitas, color: theme.palette.success.main },
    { name: "Despesas", value: financialSummary.totalDespesas, color: theme.palette.error.main },
  ];

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
        Relatórios
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Visão geral da clínica com base nos dados cadastrados.
      </Typography>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
            Extrato financeiro por período
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Gere um PDF com tudo que entrou no Financeiro no período escolhido: atendimentos,
            insumos, cobranças avulsas, mensalidades e lançamentos manuais. Selecione um cliente
            para fechar o financeiro só dele - ou deixe em "Todos os clientes" para o extrato geral.
          </Typography>

          <Stack spacing={2}>
            <TextField
              select
              fullWidth
              label="Cliente"
              value={periodClientId}
              onChange={(event) => {
                const clientId = event.target.value;
                setPeriodClientId(clientId);
                const selected = clients.find((clientOption) => clientOption.id === clientId);
                if (selected) {
                  const period = suggestedClientPeriod(selected);
                  setPeriodFrom(period.from);
                  setPeriodTo(period.to);
                } else {
                  setPeriodFrom(firstDayOfCurrentMonth());
                  setPeriodTo(today());
                }
              }}
              sx={{ maxWidth: { sm: 320 } }}
            >
              <MenuItem value="">Todos os clientes</MenuItem>

              {clients.map((clientOption) => (
                <MenuItem key={clientOption.id} value={clientOption.id}>
                  {clientOption.name}
                </MenuItem>
              ))}
            </TextField>

            {selectedPeriodClient && (
              <Typography variant="body2" color="text.secondary">
                Fecha {selectedPeriodClient.closingDay ? `todo dia ${selectedPeriodClient.closingDay}` : "no fim do mês"}
                {selectedPeriodClient.closedThrough
                  ? ` · último fechamento até ${formatDateBR(selectedPeriodClient.closedThrough)}`
                  : " · ainda sem fechamento"}
                . O período abaixo já vem sugerido por isso.
              </Typography>
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
              <TextField
                type="date"
                label="De"
                value={periodFrom}
                onChange={(event) => setPeriodFrom(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />

              <TextField
                type="date"
                label="Até"
                value={periodTo}
                onChange={(event) => setPeriodTo(event.target.value)}
                error={Boolean(periodFrom) && Boolean(periodTo) && periodFrom > periodTo}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />

              <Button
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadPeriodReport}
                disabled={!periodValid || downloadingReport}
                sx={{ minHeight: 40 }}
              >
                {downloadingReport ? "Gerando PDF..." : "Gerar PDF"}
              </Button>
            </Stack>

            {selectedPeriodClient && (
              <FormControlLabel
                control={<Checkbox checked={closePeriod} onChange={(event) => setClosePeriod(event.target.checked)} />}
                label={`Fechar a cobrança de ${selectedPeriodClient.name} até ${periodTo ? formatDateBR(periodTo) : "a data final"} (lançamentos retroativos vão para a próxima fatura)`}
              />
            )}
          </Stack>

          {!periodValid && periodFrom && periodTo && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
              A data final deve ser igual ou posterior à data inicial.
            </Typography>
          )}

          {reportError && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
              Não foi possível gerar o PDF do extrato: {reportError}
            </Typography>
          )}
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Visitas por status
              </Typography>

              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={visitsByStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                    <XAxis dataKey="status" stroke={theme.palette.text.secondary} fontSize={12} />
                    <YAxis allowDecimals={false} stroke={theme.palette.text.secondary} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="total" fill={theme.palette.primary.main} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Clientes por status
              </Typography>

              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={clientsByStatus}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {clientsByStatus.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Financeiro
              </Typography>

              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={financialData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                    <XAxis type="number" stroke={theme.palette.text.secondary} fontSize={12} />
                    <YAxis dataKey="name" type="category" stroke={theme.palette.text.secondary} fontSize={12} />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {financialData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>

              <Stack direction="row" spacing={3} sx={{ mt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Saldo: <strong>{formatCurrency(financialSummary.saldo)}</strong>
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Pendências: <strong>{financialSummary.pendentes}</strong>
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
