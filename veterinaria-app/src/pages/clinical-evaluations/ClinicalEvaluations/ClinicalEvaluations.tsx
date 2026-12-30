import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeartOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useClinicalEvaluationsQuery } from "../../../hooks/api/useClinicalEvaluations";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { formatDateBR } from "../../../utils/format";

export default function ClinicalEvaluations() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: evaluations = [], isLoading, isError } = useClinicalEvaluationsQuery();
  const { data: animals = [] } = useAnimalsQuery();

  const animalsById = useMemo(() => new Map(animals.map((a) => [a.id, a])), [animals]);

  const rows = useMemo(
    () =>
      evaluations.map((evaluation) => ({
        evaluation,
        animal: evaluation.animalId ? animalsById.get(evaluation.animalId) : undefined,
      })),
    [evaluations, animalsById],
  );

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return rows;
    return rows.filter(({ evaluation, animal }) => {
      const animalName = (animal?.name ?? evaluation.animalName ?? "").toLowerCase();
      return animalName.includes(term) || (evaluation.ownerName ?? "").toLowerCase().includes(term);
    });
  }, [rows, search]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando avaliações...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error">Não foi possível carregar as avaliações clínicas.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Avaliação clínica
          </Typography>
          <Typography color="text.secondary">
            Laudos de avaliação clínica e locomotora dos animais.
          </Typography>
        </Box>

        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate("/clinical-evaluations/new")}>
          Nova avaliação
        </Button>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por animal ou proprietário..."
            slotProps={{ input: { startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} /> } }}
          />
        </CardContent>
      </Card>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        {filtered.map(({ evaluation, animal }) => (
          <Card
            key={evaluation.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/clinical-evaluations/${evaluation.id}`)}
          >
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "action.hover",
                      flexShrink: 0,
                    }}
                  >
                    <MonitorHeartIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {animal?.name ?? (evaluation.animalId ? "Animal não encontrado" : evaluation.animalName || "Animal não informado")}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {formatDateBR(evaluation.date)}
                      {evaluation.ownerName ? ` • ${evaluation.ownerName}` : ""}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {evaluation.veterinarian}
                    </Typography>
                  </Box>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <ChevronRightIcon color="action" />
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))}

        {filtered.length === 0 && (
          <Card>
            <CardContent>
              <Typography sx={{ py: 3, textAlign: "center", color: "text.secondary" }}>
                Nenhuma avaliação clínica encontrada.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
}
