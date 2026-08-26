import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import PetsIcon from "@mui/icons-material/Pets";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { visitsMock } from "../../mocks/visits";
import type { Visit, VisitStatus } from "../../types/visit";

function getStatusLabel(status: VisitStatus) {
  switch (status) {
    case "ABERTA":
      return "Aberta";

    case "AGENDADA":
      return "Agendada";

    case "FINALIZADA":
      return "Finalizada";

    case "CANCELADA":
      return "Cancelada";

    default:
      return status;
  }
}

function getStatusColor(
  status: VisitStatus,
): "success" | "warning" | "default" {
  switch (status) {
    case "ABERTA":
      return "success";

    case "AGENDADA":
      return "warning";

    case "FINALIZADA":
      return "default";

    case "CANCELADA":
      return "default";

    default:
      return "default";
  }
}

const TODAY = "17/08/2026";

export default function Visits() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const filteredVisits = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) {
      return visitsMock;
    }

    return visitsMock.filter(
      (visit) =>
        visit.clientName.toLowerCase().includes(value) ||
        visit.type.toLowerCase().includes(value) ||
        visit.status.toLowerCase().includes(value),
    );
  }, [search]);

  const todayVisits = filteredVisits.filter((visit) => visit.date === TODAY);

  const otherVisits = filteredVisits.filter((visit) => visit.date !== TODAY);

  const renderVisitCard = (visit: Visit) => (
    <Card
      key={visit.id}
      sx={{
        cursor: "pointer",
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
        "&:hover": {
          transform: "translateY(-1px)",
          boxShadow: 4,
        },
      }}
      onClick={() => navigate(`/visits/${visit.id}`)}
    >
      <CardContent>
        <Stack spacing={1.5}>
          <Box
            sx={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                {visit.time}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {visit.date}
              </Typography>
            </Box>

            <Chip
              label={getStatusLabel(visit.status)}
              color={getStatusColor(visit.status)}
              size="small"
            />
          </Box>

          <Box>
            <Typography
              variant="body1"
              sx={{
                fontWeight: 700,
              }}
            >
              {visit.clientName}
            </Typography>

            <Box
              sx={{
                mt: 0.5,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <PetsIcon fontSize="small" color="action" />

              <Typography variant="body2" color="text.secondary">
                {visit.type}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              pt: 1,
              borderTop: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {visit.animalsCount}{" "}
              {visit.animalsCount === 1 ? "animal" : "animais"}
            </Typography>

            <Button
              size="small"
              endIcon={<ArrowForwardIcon />}
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/visits/${visit.id}`);
              }}
            >
              Abrir visita
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ width: "100%" }}>
      {/* Cabeçalho */}
      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            sm: "row",
          },
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
          justifyContent: "space-between",
          gap: 3,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
            }}
          >
            Visitas
          </Typography>

          <Typography variant="body1" color="text.secondary">
            Acompanhe e registre os atendimentos.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/visits/new")}
          sx={{
            minHeight: {
              xs: 48,
              sm: "auto",
            },
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          Nova visita
        </Button>
      </Box>

      {/* Busca */}
      <Box sx={{ width: "100%", mb: 4 }}>
        <TextField
          fullWidth
          placeholder="Buscar cliente, tipo ou status..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <SearchIcon
                  color="action"
                  sx={{
                    mr: 1,
                  }}
                />
              ),
            },
          }}
        />
      </Box>

      {/* Visitas de hoje */}
      {todayVisits.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 1.5,
            }}
          >
            Hoje
          </Typography>

          <Stack spacing={1.5}>{todayVisits.map(renderVisitCard)}</Stack>
        </Box>
      )}

      {/* Outras visitas */}
      {otherVisits.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 1.5,
            }}
          >
            Outras visitas
          </Typography>

          <Stack spacing={1.5}>{otherVisits.map(renderVisitCard)}</Stack>
        </Box>
      )}

      {/* Nenhum resultado */}
      {filteredVisits.length === 0 && (
        <Card>
          <CardContent>
            <Box
              sx={{
                minHeight: 240,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                textAlign: "center",
              }}
            >
              <PetsIcon
                sx={{
                  fontSize: 48,
                  color: "text.secondary",
                }}
              />

              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Nenhuma visita encontrada
              </Typography>

              <Typography color="text.secondary">
                Tente buscar por outro cliente ou status.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
