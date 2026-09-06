import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";

import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import type { Medication } from "../../../types/prescription";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useVisitsQuery } from "../../../hooks/api/useVisits";
import { useCreatePrescriptionMutation } from "../../../hooks/api/usePrescriptions";
import { useAuth } from "../../../hooks/useAuth";

const emptyMedication: Medication = {
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
};

export default function NewPrescription() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  // Quando a receita é aberta a partir de um atendimento (VisitDetails),
  // cliente/animal/visita já chegam pré-selecionados pela URL.
  const [clientId, setClientId] = useState(() => searchParams.get("clientId") ?? "");
  const [animalId, setAnimalId] = useState(() => searchParams.get("animalId") ?? "");
  const [visitId, setVisitId] = useState(() => searchParams.get("visitId") ?? "");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState<Medication[]>([{ ...emptyMedication }]);
  const [touched, setTouched] = useState(false);

  const { data: clients = [] } = useClientsQuery();
  const { data: animalsByClient = [] } = useAnimalsQuery(clientId || undefined);
  const { data: visitsByClient = [] } = useVisitsQuery(clientId || undefined);
  const createPrescription = useCreatePrescriptionMutation();

  const clientAnimals = useMemo(() => (clientId ? animalsByClient : []), [clientId, animalsByClient]);
  const clientVisits = useMemo(() => (clientId ? visitsByClient : []), [clientId, visitsByClient]);

  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    setAnimalId("");
    setVisitId("");
  };

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    setMedications((current) =>
      current.map((medication, i) => (i === index ? { ...medication, [field]: value } : medication)),
    );
  };

  const addMedicationRow = () => {
    setMedications((current) => [...current, { ...emptyMedication }]);
  };

  const removeMedicationRow = (index: number) => {
    setMedications((current) => current.filter((_, i) => i !== index));
  };

  const medicationsValid = medications.every((m) => m.name.trim() !== "" && m.dosage.trim() !== "");

  const canSave = clientId !== "" && animalId !== "" && medications.length > 0 && medicationsValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createPrescription.isPending) return;

    const prescription = await createPrescription.mutateAsync({
      clientId,
      animalId,
      visitId,
      date: new Date().toISOString().slice(0, 10),
      veterinarian: user?.name ?? "Veterinário",
      medications,
      notes,
    });

    // Se a receita foi aberta a partir de um atendimento, volta pra visita
    // em vez de ir para a tela de detalhes da receita.
    if (visitId) {
      navigate(`/visits/${visitId}`);
    } else {
      navigate(`/prescriptions/${prescription.id}`);
    }
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(visitId ? `/visits/${visitId}` : "/prescriptions")}
          sx={{ mb: 1 }}
        >
          {visitId ? "Voltar para a visita" : "Voltar para receitas"}
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Nova receita
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Selecione o animal e informe os medicamentos prescritos.
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Paciente
              </Typography>

              <TextField
                fullWidth
                required
                select
                label="Cliente"
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                error={touched && clientId === ""}
                helperText={touched && clientId === "" ? "Selecione o cliente" : " "}
              >
                <MenuItem value="">Selecione</MenuItem>

                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.name}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                fullWidth
                required
                select
                label="Animal"
                value={animalId}
                onChange={(event) => setAnimalId(event.target.value)}
                disabled={!clientId}
                error={touched && animalId === ""}
                helperText={touched && animalId === "" ? "Selecione o animal" : " "}
              >
                <MenuItem value="">Selecione</MenuItem>

                {clientAnimals.map((animal) => (
                  <MenuItem key={animal.id} value={animal.id}>
                    {animal.name} ({animal.identification})
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                fullWidth
                select
                label="Visita relacionada (opcional)"
                value={visitId}
                onChange={(event) => setVisitId(event.target.value)}
                disabled={!clientId}
              >
                <MenuItem value="">Nenhuma</MenuItem>

                {clientVisits.map((visit) => (
                  <MenuItem key={visit.id} value={visit.id}>
                    {visit.type} • {visit.date} {visit.time}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Medicamentos
                </Typography>

                <Button size="small" startIcon={<AddIcon />} onClick={addMedicationRow}>
                  Adicionar
                </Button>
              </Box>

              {medications.map((medication, index) => (
                <Box key={index}>
                  {index > 0 && <Divider sx={{ mb: 2 }} />}

                  <Stack spacing={1.5}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Medicamento {index + 1}
                      </Typography>

                      {medications.length > 1 && (
                        <IconButton size="small" onClick={() => removeMedicationRow(index)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>

                    <TextField
                      fullWidth
                      required
                      label="Medicamento"
                      value={medication.name}
                      onChange={(event) => updateMedication(index, "name", event.target.value)}
                      error={touched && medication.name.trim() === ""}
                    />

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                      <TextField
                        fullWidth
                        required
                        label="Dosagem"
                        value={medication.dosage}
                        onChange={(event) => updateMedication(index, "dosage", event.target.value)}
                        error={touched && medication.dosage.trim() === ""}
                      />

                      <TextField
                        fullWidth
                        label="Frequência"
                        value={medication.frequency}
                        onChange={(event) => updateMedication(index, "frequency", event.target.value)}
                        placeholder="Ex.: 12 em 12 horas"
                      />

                      <TextField
                        fullWidth
                        label="Duração"
                        value={medication.duration}
                        onChange={(event) => updateMedication(index, "duration", event.target.value)}
                        placeholder="Ex.: 7 dias"
                      />
                    </Stack>

                    <TextField
                      fullWidth
                      label="Instruções"
                      value={medication.instructions}
                      onChange={(event) => updateMedication(index, "instructions", event.target.value)}
                      placeholder="Ex.: Administrar com alimento."
                    />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Observações
              </Typography>

              <TextField
                fullWidth
                multiline
                minRows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Observações gerais da receita..."
              />
            </Stack>
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={createPrescription.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createPrescription.isPending ? "Salvando..." : "Salvar receita"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Selecione o paciente e preencha nome e dosagem de todos os medicamentos.
          </Typography>
        )}

        {createPrescription.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar a receita. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
