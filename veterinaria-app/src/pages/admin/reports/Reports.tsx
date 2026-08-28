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

import { visitsMock } from "../../../mocks/visits";
import { clientsMock } from "../../../mocks/clients";
import { animalsMock } from "../../../mocks/animals";
import { getFinancialSummary } from "../../../mocks/financial";
import {
  formatCurrency,
  formatSpecies,
  getVisitStatusLabel,
} from "../../../utils/format";

export default function Reports() {
  const theme = useTheme();

  const visitsByStatus = useMemo(() => {
    const counts = new Map<string, number>();

    for (const visit of visitsMock) {
      const label = getVisitStatusLabel(visit.status);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return Array.from(counts, ([status, total]) => ({ status, total }));
  }, []);

  const clientsByStatus = useMemo(() => {
    const active = clientsMock.filter((c) => c.status === "ATIVO").length;
    const inactive = clientsMock.length - active;

    return [
      { name: "Ativos", value: active, color: theme.palette.success.main },
      { name: "Inativos", value: inactive, color: theme.palette.grey[500] },
    ].filter((entry) => entry.value > 0);
  }, [theme]);

  const animalsBySpecies = useMemo(() => {
    const counts = new Map<string, number>();

    for (const animal of animalsMock) {
      const label = formatSpecies(animal.species);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return Array.from(counts, ([species, total]) => ({ species, total }));
  }, []);

  const financialSummary = useMemo(() => getFinancialSummary(), []);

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
