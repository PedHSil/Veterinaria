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
import ScienceIcon from "@mui/icons-material/Science";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { usePurchaseExamsQuery } from "../../../hooks/api/usePurchaseExams";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { formatDateBR, getPurchaseExamResultColor, getPurchaseExamResultLabel } from "../../../utils/format";

export default function PurchaseExams() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: exams = [], isLoading, isError } = usePurchaseExamsQuery();
  const { data: animals = [] } = useAnimalsQuery();

  const animalsById = useMemo(
    () => new Map(animals.map((animal) => [animal.id, animal])),
    [animals],
  );

  const rows = useMemo(
    () =>
      exams.map((exam) => ({
        exam,
        animal: exam.animalId ? animalsById.get(exam.animalId) : undefined,
      })),
    [exams, animalsById],
  );

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return rows;

    return rows.filter(({ exam, animal }) => {
      const animalName = (animal?.name ?? exam.animalName ?? "").toLowerCase();
      return animalName.includes(term) || exam.requesterName.toLowerCase().includes(term);
    });
  }, [rows, search]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando exames...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error">Não foi possível carregar os exames de compra.</Typography>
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
            Exames de compra
          </Typography>

          <Typography color="text.secondary">
            Exames solicitados por interessados na compra de um animal.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/purchase-exams/new")}
        >
          Novo exame
        </Button>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por animal ou solicitante..."
            slotProps={{
              input: { startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} /> },
            }}
          />
        </CardContent>
      </Card>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        {filtered.map(({ exam, animal }) => (
          <Card
            key={exam.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/purchase-exams/${exam.id}`)}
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
                    <ScienceIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {animal?.name ?? (exam.animalId ? "Animal não encontrado" : exam.animalName || "Animal não informado")}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" noWrap>
                      Solicitante: {exam.requesterName} • {formatDateBR(exam.date)}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {exam.examTypes.join(", ")}
                    </Typography>
                  </Box>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <Chip
                    label={getPurchaseExamResultLabel(exam.result)}
                    color={getPurchaseExamResultColor(exam.result)}
                    size="small"
                  />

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
                Nenhum exame de compra encontrado.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
}
