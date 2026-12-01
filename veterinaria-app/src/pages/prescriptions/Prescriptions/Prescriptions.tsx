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
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { usePrescriptionsQuery } from "../../../hooks/api/usePrescriptions";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { formatDateBR, getPrescriptionStatusColor, getPrescriptionStatusLabel } from "../../../utils/format";

export default function Prescriptions() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: prescriptions = [], isLoading, isError } = usePrescriptionsQuery();
  const { data: animals = [] } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();

  const rows = useMemo(
    () =>
      prescriptions.map((prescription) => ({
        prescription,
        animal: animals.find((item) => item.id === prescription.animalId),
        client: clients.find((item) => item.id === prescription.clientId),
      })),
    [prescriptions, animals, clients],
  );

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return rows;

    return rows.filter(
      ({ animal, client }) =>
        animal?.name.toLowerCase().includes(term) ||
        client?.name.toLowerCase().includes(term),
    );
  }, [rows, search]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando receitas...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar as receitas.</Typography>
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
            Receitas
          </Typography>

          <Typography color="text.secondary">
            Consulte e emita receitas para os animais atendidos.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/prescriptions/new")}
        >
          Nova receita
        </Button>
      </Box>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por animal ou cliente..."
            slotProps={{
              input: { startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} /> },
            }}
          />
        </CardContent>
      </Card>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        {filtered.map(({ prescription, animal, client }) => (
          <Card
            key={prescription.id}
            sx={{ cursor: "pointer", "&:hover": { boxShadow: 4 } }}
            onClick={() => navigate(`/prescriptions/${prescription.id}`)}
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
                    <ReceiptLongIcon />
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {animal?.name ?? "Animal não encontrado"}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" noWrap>
                      {client?.name ?? "Cliente não encontrado"} • {formatDateBR(prescription.date)}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {prescription.medications.length}{" "}
                      {prescription.medications.length === 1 ? "medicamento" : "medicamentos"}
                    </Typography>
                  </Box>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <Chip
                    label={getPrescriptionStatusLabel(prescription.status)}
                    color={getPrescriptionStatusColor(prescription.status)}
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
                Nenhuma receita encontrada.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
}
