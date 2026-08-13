import {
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

import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";

const visits = [
  {
    id: 1,
    time: "09:00",
    client: "Fazenda Boa Vista",
    animals: 3,
    status: "Agendada",
  },
  {
    id: 2,
    time: "14:00",
    client: "Haras Primavera",
    animals: 5,
    status: "Agendada",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";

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
                    2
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
                    24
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
                    8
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
            {visits.map((visit) => (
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
                      {visit.client}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {visit.animals} animais
                    </Typography>
                  </Box>

                  <Box sx={{ textAlign: "right" }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {visit.time}
                    </Typography>

                    <Chip label={visit.status} size="small" sx={{ mt: 0.5 }} />
                  </Box>
                </Stack>
              </Box>
            ))}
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
