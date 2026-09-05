import { Box, Card, CardContent, Grid, Stack, Typography, useTheme } from "@mui/material";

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

import { useMemo } from "react";

import { useVisitsQuery } from "../../../hooks/api/useVisits";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useTransactionsQuery } from "../../../hooks/api/useTransactions";
import {
  formatCurrency,
  formatSpecies,
  getVisitStatusLabel,
} from "../../../utils/format";

export default function Reports() {
  const theme = useTheme();

  const { data: visits = [] } = useVisitsQuery();
  const { data: clients = [] } = useClientsQuery();
  const { data: animals = [] } = useAnimalsQuery();
  const { data: transactions = [] } = useTransactionsQuery();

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

  const animalsBySpecies = useMemo(() => {
    const counts = new Map<string, number>();

    for (const animal of animals) {
      const label = formatSpecies(animal.species);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return Array.from(counts, ([species, total]) => ({ species, total }));
  }, [animals]);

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
                Animais por espécie
              </Typography>

              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={animalsBySpecies}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                    <XAxis dataKey="species" stroke={theme.palette.text.secondary} fontSize={12} />
                    <YAxis allowDecimals={false} stroke={theme.palette.text.secondary} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="total" fill={theme.palette.secondary.main} radius={[4, 4, 0, 0]} />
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
