import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import PetsIcon from "@mui/icons-material/Pets";
import PeopleIcon from "@mui/icons-material/People";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";

import { useVisitsQuery } from "../../../hooks/api/useVisits";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { usePrescriptionsQuery } from "../../../hooks/api/usePrescriptions";
import { usePendingAttendanceServicesQuery } from "../../../hooks/api/useVisitAttendance";
import {
  getVisitStatusColor,
  getVisitStatusLabel,
  todayIso,
} from "../../../utils/format";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";

  const today = todayIso();

  const { data: visits = [] } = useVisitsQuery();
  const { data: clients = [] } = useClientsQuery();
  const { data: prescriptions = [] } = usePrescriptionsQuery();
  // So busca pendências quando é admin - a rota é admin-only no servidor.
  const { data: pendingServices = [] } = usePendingAttendanceServicesQuery(isAdmin);

  const visitsToday = useMemo(
    () => visits.filter((visit) => visit.date === today),
    [today, visits],
  );

  const upcomingVisits = useMemo(() => {
    return visits
      .filter((visit) => visit.status === "AGENDADA" || visit.status === "ABERTA")
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 4);
  }, [visits]);

  return (
    <Box>
      {/* Cabeçalho */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: {
            xs: "flex-start",
            md: "center",
          },
          flexDirection: {
            xs: "column",
            md: "row",
          },
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
            }}
          >
            Olá, {user?.name?.split(" ")[0]} 👋
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Aqui está o resumo dos seus atendimentos.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/visits/new")}
          sx={{
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          Nova visita
        </Button>
      </Box>

      {/* Aviso de valores pendentes - só admin, e só quando existe algo pendente */}
      {isAdmin && pendingServices.length > 0 && (
        <Alert
          severity="warning"
          variant="outlined"
          onClick={() => navigate("/admin/financial")}
          action={
            <Button color="warning" variant="contained" size="small" onClick={() => navigate("/admin/financial")}>
              Preencher agora
            </Button>
          }
          sx={{ mb: 3, cursor: "pointer", alignItems: "center" }}
        >
          <AlertTitle sx={{ fontWeight: 700 }}>
            {pendingServices.length === 1
              ? "1 atendimento aguardando valor"
              : `${pendingServices.length} atendimentos aguardando valor`}
          </AlertTitle>
          Veterinários lançaram serviços sem valor. Vá em Financeiro para preencher e gerar a cobrança.
        </Alert>
      )}

      {/* Indicadores */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    backgroundColor: "primary.main",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PetsIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Visitas hoje
                  </Typography>

                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    {visitsToday.length}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    backgroundColor: "secondary.main",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PeopleIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Clientes
                  </Typography>

                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {clients.length}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    backgroundColor: "success.main",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ReceiptLongIcon />
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Receitas
                  </Typography>

                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {prescriptions.length}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Próximas visitas */}
      <Card>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 2,
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Próximas visitas
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Seus próximos atendimentos
              </Typography>
            </Box>

            <Button
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate("/visits")}
            >
              Ver todas
            </Button>
          </Box>

          <Stack spacing={1.5}>
            {upcomingVisits.map((visit) => {
              const client = clients.find((c) => c.id === visit.clientId);

              return (
                <Box
                  key={visit.id}
                  onClick={() => navigate(`/visits/${visit.id}`)}
                  sx={{
                    p: 2,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                    cursor: "pointer",

                    "&:hover": {
                      backgroundColor: "action.hover",
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>
                        {client?.name ?? "Cliente não encontrado"}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {visit.animalIds.length}{" "}
                        {visit.animalIds.length === 1 ? "animal" : "animais"}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Box sx={{ textAlign: "right" }}>
                        <Typography sx={{ fontWeight: 700 }}>
                          {visit.time}
                        </Typography>

                        <Chip
                          label={getVisitStatusLabel(visit.status)}
                          color={getVisitStatusColor(visit.status)}
                          size="small"
                          sx={{ mt: 0.5 }}
                        />
                      </Box>

                      <ChevronRightIcon color="action" />
                    </Stack>
                  </Stack>
                </Box>
              );
            })}

            {upcomingVisits.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                Nenhuma visita agendada no momento.
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Administração */}
      {isAdmin && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
              Administração
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Acesso rápido às funções administrativas.
            </Typography>

            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              spacing={1}
            >
              <Button
                variant="outlined"
                onClick={() => navigate("/admin/inventory")}
              >
                Estoque
              </Button>

              <Button
                variant="outlined"
                onClick={() => navigate("/admin/financial")}
              >
                Financeiro
              </Button>

              <Button
                variant="outlined"
                onClick={() => navigate("/admin/reports")}
              >
                Relatórios
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
