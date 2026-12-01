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

import { useVisitsQuery } from "../../hooks/api/useVisits";
import { useClientsQuery } from "../../hooks/api/useClients";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import {
  formatDateBR,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
  todayIso,
} from "../../utils/format";
import type { Visit } from "../../types/visit";

interface VisitRow {
  visit: Visit;
  clientName: string;
  animalLabel: string;
  speciesLabel: string;
}

export default function Visits() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const { data: visits = [], isLoading: visitsLoading, isError: visitsError } = useVisitsQuery();
  const { data: clients = [], isLoading: clientsLoading, isError: clientsError } = useClientsQuery();
  const { data: animals = [], isLoading: animalsLoading, isError: animalsError } = useAnimalsQuery();

  const isLoading = visitsLoading || clientsLoading || animalsLoading;
  const isError = visitsError || clientsError || animalsError;

  const rows = useMemo<VisitRow[]>(() => {
    return visits.map((visit) => {
      const client = clients.find((candidate) => candidate.id === visit.clientId);
      const visitAnimals = visit.animalIds
        .map((animalId) => animals.find((candidate) => candidate.id === animalId))
        .filter((animal): animal is NonNullable<typeof animal> => Boolean(animal));

      const animalLabel =
        visitAnimals.length === 1 ? visitAnimals[0]!.name : "Rebanho";

      const speciesLabel =
        visitAnimals.length > 0 ? formatSpecies(visitAnimals[0]!.species) : "-";

      return {
        visit,
        clientName: client?.name ?? "Cliente não encontrado",
        animalLabel,
        speciesLabel,
      };
    });
  }, [visits, clients, animals]);

  const filteredVisits = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) {
      return rows;
    }

    return rows.filter(
      (row) =>
        row.clientName.toLowerCase().includes(value) ||
        row.animalLabel.toLowerCase().includes(value) ||
        row.speciesLabel.toLowerCase().includes(value) ||
        row.visit.status.toLowerCase().includes(value),
    );
  }, [rows, search]);

  const today = todayIso();

  const todayVisits = filteredVisits.filter((row) => row.visit.date === today);
  const otherVisits = filteredVisits.filter((row) => row.visit.date !== today);

  const renderVisitCard = (row: VisitRow) => (
    <Card
      key={row.visit.id}
      className="visit-card"
      onClick={() => navigate(`/visits/${row.visit.id}`)}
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
                {row.visit.time}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {formatDateBR(row.visit.date)}
              </Typography>
            </Box>

            <Chip
              label={getVisitStatusLabel(row.visit.status)}
              color={getVisitStatusColor(row.visit.status)}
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
              {row.clientName}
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
                {row.animalLabel} • {row.speciesLabel}
              </Typography>
            </Box>
          </Box>

          <Box className="visit-card-footer">
            <Typography variant="body2" color="text.secondary">
              {row.visit.animalIds.length}{" "}
              {row.visit.animalIds.length === 1 ? "animal" : "animais"}
            </Typography>

            <Button
              size="small"
              endIcon={<ArrowForwardIcon />}
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/visits/${row.visit.id}`);
              }}
            >
              Abrir visita
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <Box className="visits-page">
        <Typography color="text.secondary">Carregando visitas...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box className="visits-page">
        <Typography color="error.main">Não foi possível carregar as visitas.</Typography>
      </Box>
    );
  }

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

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2, alignItems: "stretch" }}>{todayVisits.map(renderVisitCard)}</Box>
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
            {todayVisits.length > 0 ? "Outras visitas" : "Todas as visitas"}
          </Typography>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2, alignItems: "stretch" }}>{otherVisits.map(renderVisitCard)}</Box>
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
