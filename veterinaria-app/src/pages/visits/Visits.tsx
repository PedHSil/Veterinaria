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

import { visitsMock } from "../../mocks/visits";
import { getAnimalById } from "../../mocks/animals";
import { getClientById } from "../../mocks/clients";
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

  const rows = useMemo<VisitRow[]>(() => {
    return visitsMock.map((visit) => {
      const client = getClientById(visit.clientId);
      const animals = visit.animalIds.map((animalId) => getAnimalById(animalId)).filter(Boolean);

      const animalLabel =
        animals.length === 1 ? animals[0]!.name : "Rebanho";

      const speciesLabel =
        animals.length > 0 ? formatSpecies(animals[0]!.species) : "-";

      return {
        visit,
        clientName: client?.name ?? "Cliente não encontrado",
        animalLabel,
        speciesLabel,
      };
    });
  }, []);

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
            {todayVisits.length > 0 ? "Outras visitas" : "Todas as visitas"}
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
