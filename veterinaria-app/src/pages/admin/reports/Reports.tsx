import { Box, Button, Card, CardContent, Grid, MenuItem, Stack, TextField, Typography, useTheme } from "@mui/material";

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
  getVisitStatusLabel,
} from "../../../utils/format";
import { api } from "../../../lib/api";

function firstDayOfCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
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
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [reportError, setReportError] = useState(false);

  const periodValid = Boolean(periodFrom) && Boolean(periodTo) && periodFrom <= periodTo;

  const handleDownloadPeriodReport = async () => {
    if (!periodValid) return;

    setReportError(false);
    setDownloadingReport(true);

    try {
      const clientSuffix = periodClientId ? `&clientId=${periodClientId}` : "";
      const blob = await api.getBlob(
        `/transactions/report/pdf?from=${periodFrom}&to=${periodTo}${clientSuffix}`,
      );
      const selectedClient = clients.find((c) => c.id === periodClientId);
      const clientNameSuffix = selectedClient
        ? `-${selectedClient.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`
        : "";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `extrato-financeiro${clientNameSuffix}-${periodFrom}-a-${periodTo}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setReportError(true);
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
              onChange={(event) => setPeriodClientId(event.target.value)}
              sx={{ maxWidth: { sm: 320 } }}
            >
              <MenuItem value="">Todos os clientes</MenuItem>

              {clients.map((clientOption) => (
                <MenuItem key={clientOption.id} value={clientOption.id}>
                  {clientOption.name}
                </MenuItem>
              ))}
            </TextField>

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
          </Stack>

          {!periodValid && periodFrom && periodTo && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
              A data final deve ser igual ou posterior à data inicial.
            </Typography>
          )}

          {reportError && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
              Não foi possível gerar o PDF do extrato. Tente novamente.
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
