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

import "./Visits.css";

interface Visit {
  id: number;
  date: string;
  time: string;
  client: string;
  animal: string;
  species: string;
  animals: number;
  status: "AGENDADA" | "ABERTA" | "FINALIZADA";
}

const visitsMock: Visit[] = [
  {
    id: 1,
    date: "17/08/2026",
    time: "09:00",
    client: "Fazenda Boa Vista",
    animal: "Rebanho",
    species: "Bovinos",
    animals: 3,
    status: "ABERTA",
  },
  {
    id: 2,
    date: "17/08/2026",
    time: "14:00",
    client: "Haras Primavera",
    animal: "Rebanho",
    species: "Equinos",
    animals: 5,
    status: "AGENDADA",
  },
  {
    id: 3,
    date: "18/08/2026",
    time: "08:30",
    client: "Sítio São José",
    animal: "Thor",
    species: "Canino",
    animals: 1,
    status: "AGENDADA",
  },
  {
    id: 4,
    date: "16/08/2026",
    time: "10:00",
    client: "Fazenda Santa Maria",
    animal: "Rebanho",
    species: "Bovinos",
    animals: 8,
    status: "FINALIZADA",
  },
];

function getStatusLabel(status: Visit["status"]) {
  switch (status) {
    case "ABERTA":
      return "Aberta";

    case "AGENDADA":
      return "Agendada";

    case "FINALIZADA":
      return "Finalizada";
  }
}

function getStatusColor(status: Visit["status"]) {
  switch (status) {
    case "ABERTA":
      return "success";

    case "AGENDADA":
      return "warning";

    case "FINALIZADA":
      return "default";
  }
}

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
        visit.client.toLowerCase().includes(value) ||
        visit.animal.toLowerCase().includes(value) ||
        visit.species.toLowerCase().includes(value) ||
        visit.status.toLowerCase().includes(value),
    );
  }, [search]);

  const todayVisits = filteredVisits.filter(
    (visit) => visit.date === "17/08/2026",
  );

  const otherVisits = filteredVisits.filter(
    (visit) => visit.date !== "17/08/2026",
  );

  const renderVisitCard = (visit: Visit) => (
    <Card
      key={visit.id}
      className="visit-card"
      onClick={() => navigate(`/visits/${visit.id}`)}
    >
      <CardContent>
        <Stack spacing={1.5}>
          <Box className="visit-card-header">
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
              {visit.client}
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
                {visit.animal} • {visit.species}
              </Typography>
            </Box>
          </Box>

          <Box className="visit-card-footer">
            <Typography variant="body2" color="text.secondary">
              {visit.animals} {visit.animals === 1 ? "animal" : "animais"}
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
    <Box className="visits-page">
      {/* Cabeçalho */}
      <Box className="visits-header">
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
        >
          Nova visita
        </Button>
      </Box>

      {/* Busca */}
      <Box className="visits-search">
        <TextField
          fullWidth
          placeholder="Buscar cliente, animal ou espécie..."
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
        <Box className="visits-section">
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
        <Box className="visits-section">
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
            <Box className="visits-empty">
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
                Tente buscar por outro cliente ou animal.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
