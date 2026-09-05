import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useClientsQuery } from "../../hooks/api/useClients";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useUpdateVisitMutation, useVisitQuery } from "../../hooks/api/useVisits";
import { formatSpecies } from "../../utils/format";
import type { Visit } from "../../types/visit";

export default function EditVisit() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: visit, isLoading } = useVisitQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando visita...</Typography>
      </Box>
    );
  }

  if (!visit) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/visits")} sx={{ mb: 2 }}>
          Voltar para visitas
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Visita não encontrada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                A visita que você está tentando acessar não existe ou foi removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (visit.status === "FINALIZADA" || visit.status === "CANCELADA") {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/visits/${visit.id}`)}
          sx={{ mb: 2 }}
        >
          Voltar para a visita
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Esta visita não pode mais ser editada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                Visitas finalizadas ou canceladas não podem ser editadas.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <EditVisitForm key={visit.id} visit={visit} />;
}

function EditVisitForm({ visit }: { visit: Visit }) {
  const navigate = useNavigate();

  const [clientId, setClientId] = useState(visit.clientId);
  const [selectedAnimals, setSelectedAnimals] = useState<string[]>(visit.animalIds);
  const [date, setDate] = useState(visit.date);
  const [time, setTime] = useState(visit.time);
  const [type, setType] = useState(visit.type);
  const [notes, setNotes] = useState(visit.notes);
  const [touched, setTouched] = useState(false);

  const { data: clients = [] } = useClientsQuery();
  const { data: clientAnimals = [] } = useAnimalsQuery(clientId || undefined);

  const updateVisit = useUpdateVisitMutation();

  const toggleAnimal = (animalId: string) => {
    setSelectedAnimals((current) => {
      if (current.includes(animalId)) {
        return current.filter((animId) => animId !== animalId);
      }

      return [...current, animalId];
    });
  };

  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    setSelectedAnimals([]);
  };

  const canSave = clientId !== "" && selectedAnimals.length > 0 && type.trim() !== "";

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updateVisit.isPending) return;

    await updateVisit.mutateAsync({
      id: visit.id,
      input: {
        clientId,
        animalIds: selectedAnimals,
        date,
        time,
        type,
        notes,
      },
    });

    navigate(`/visits/${visit.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: { xs: 4, md: 0 } }}>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/visits/${visit.id}`)}
          sx={{ mb: 1 }}
        >
          Voltar para a visita
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Editar visita
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Cliente
              </Typography>

              <TextField
                fullWidth
                label="Cliente"
                select
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                error={touched && clientId === ""}
                helperText={touched && clientId === "" ? "Selecione o cliente" : " "}
              >
                <MenuItem value="">Selecione o cliente</MenuItem>

                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Animais
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {clientId
                    ? "Selecione um ou mais animais para esta visita."
                    : "Selecione um cliente para ver os animais disponíveis."}
                </Typography>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {clientAnimals.map((animal) => {
                  const selected = selectedAnimals.includes(animal.id);

                  return (
                    <Box
                      key={animal.id}
                      onClick={() => toggleAnimal(animal.id)}
                      sx={{
                        border: "1px solid",
                        borderColor: selected ? "primary.main" : "divider",
                        borderRadius: 2,
                        p: 1.25,
                        cursor: "pointer",
                        backgroundColor: selected ? "action.selected" : "transparent",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Checkbox
                          checked={selected}
                          onChange={() => toggleAnimal(animal.id)}
                          onClick={(event) => event.stopPropagation()}
                        />

                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: selected ? "primary.main" : "action.hover",
                            color: selected ? "primary.contrastText" : "text.secondary",
                            flexShrink: 0,
                          }}
                      >
                        <PetsIcon fontSize="small" />
                        </Box>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>

                          <Typography variant="body2" color="text.secondary">
                            {animal.identification} • {formatSpecies(animal.species)} •{" "}
                            {animal.breed}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}

                {clientId !== "" && clientAnimals.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Este cliente ainda não tem animais cadastrados.
                  </Typography>
                )}
              </Stack>

              <Typography variant="body2" color="text.secondary">
                {selectedAnimals.length}{" "}
                {selectedAnimals.length === 1 ? "animal selecionado" : "animais selecionados"}
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Agendamento
              </Typography>

              <TextField
                fullWidth
                label="Tipo de atendimento"
                value={type}
                onChange={(event) => setType(event.target.value)}
                error={touched && type.trim() === ""}
                helperText={touched && type.trim() === "" ? "Informe o tipo de atendimento" : " "}
              />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Data"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <TextField
                  fullWidth
                  label="Horário"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <TextField
              fullWidth
              label="Observações"
              multiline
              minRows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </CardContent>
        </Card>

        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={updateVisit.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {updateVisit.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Selecione um cliente, ao menos um animal e informe o tipo de atendimento.
          </Typography>
        )}

        {updateVisit.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
