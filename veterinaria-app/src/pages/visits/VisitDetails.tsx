import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CancelIcon from "@mui/icons-material/Cancel";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { deleteVisit, getVisitById, updateVisit } from "../../mocks/visits";
import { getAnimalById } from "../../mocks/animals";
import { getClientById } from "../../mocks/clients";
import {
  formatDateBR,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
} from "../../utils/format";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import type { VisitStatus } from "../../types/visit";

interface AnimalAttendance {
  complaint: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
}

const emptyAttendance: AnimalAttendance = {
  complaint: "",
  observations: "",
  diagnosis: "",
  procedures: "",
  recommendations: "",
};

export default function VisitDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const visit = getVisitById(id);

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
                A visita que você está tentando acessar não existe ou foi
                removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <VisitAttendance key={visit.id} visitId={visit.id} />;
}

function VisitAttendance({ visitId }: { visitId: string }) {
  const navigate = useNavigate();

  const visit = getVisitById(visitId)!;
  const client = getClientById(visit.clientId);

  const animals = visit.animalIds
    .map((animalId) => getAnimalById(animalId))
    .filter((animal): animal is NonNullable<typeof animal> => Boolean(animal));

  const [selectedAnimalId, setSelectedAnimalId] = useState<string | undefined>(
    animals[0]?.id,
  );

  const [attendance, setAttendance] = useState<AnimalAttendance>(emptyAttendance);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<VisitStatus>(visit.status);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const selectedAnimal = animals.find((animal) => animal.id === selectedAnimalId);

  const canEditOrCancel = status !== "FINALIZADA" && status !== "CANCELADA";

  const handleDelete = () => {
    deleteVisit(visit.id);
    navigate("/visits");
  };

  const handleCancelVisit = () => {
    updateVisit(visit.id, { status: "CANCELADA" });
    setStatus("CANCELADA");
    setCancelOpen(false);
  };

  const handleChange = (field: keyof AnimalAttendance, value: string) => {
    setAttendance((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  };

  const handleSelectAnimal = (animalId: string) => {
    setSelectedAnimalId(animalId);
    setAttendance(emptyAttendance);
    setSaved(false);
  };

  const handleSave = () => {
    /*
     * Por enquanto os dados ficam somente no front.
     * Depois vamos enviar este objeto para a API.
     */
    console.log("Atendimento salvo:", {
      visitId: visit.id,
      animalId: selectedAnimalId,
      animal: selectedAnimal,
      attendance,
    });

    setSaved(true);
  };

  return (
    <Box sx={{ width: "100%", pb: { xs: 3, md: 0 } }}>
      {/* Cabeçalho */}
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/visits")} sx={{ mb: 1 }}>
          Voltar para visitas
        </Button>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            gap: 1,
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Atendimento
          </Typography>

          <Chip label={`Visita #${visit.id}`} size="small" color="primary" />
        </Box>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Registre o atendimento realizado durante a visita.
        </Typography>
      </Box>

      {/* Informações da visita */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="overline" color="text.secondary">
              Cliente
            </Typography>

            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {client?.name ?? "Cliente não encontrado"}
            </Typography>

            {client && (
              <Typography color="text.secondary">
                Responsável: {client.responsible}
              </Typography>
            )}

            <Divider sx={{ my: 1 }} />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 0.5, sm: 3 }}
              sx={{ alignItems: { xs: "flex-start", sm: "center" } }}
            >
              <Typography variant="body2">
                <strong>Data:</strong> {formatDateBR(visit.date)}
              </Typography>

              <Typography variant="body2">
                <strong>Horário:</strong> {visit.time}
              </Typography>

              <Chip
                label={getVisitStatusLabel(status)}
                color={getVisitStatusColor(status)}
                size="small"
              />
            </Stack>

            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {canEditOrCancel && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/visits/${visit.id}/edit`)}
                >
                  Editar
                </Button>
              )}

              {canEditOrCancel && (
                <Button
                  variant="outlined"
                  size="small"
                  color="warning"
                  startIcon={<CancelIcon />}
                  onClick={() => setCancelOpen(true)}
                >
                  Cancelar visita
                </Button>
              )}

              <Button
                variant="outlined"
                size="small"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setDeleteOpen(true)}
              >
                Excluir
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir visita?"
        description="Tem certeza que deseja excluir esta visita? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Cancelar visita?"
        description="Tem certeza que deseja cancelar esta visita? Ela ficará marcada como cancelada."
        confirmLabel="Cancelar visita"
        destructive
        onConfirm={handleCancelVisit}
        onCancel={() => setCancelOpen(false)}
      />

      {/* Animais da visita */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={2}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animais da visita
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Selecione o animal que será atendido.
              </Typography>
            </Box>

            <Stack spacing={1}>
              {animals.map((animal) => {
                const isSelected = animal.id === selectedAnimalId;

                return (
                  <Box
                    key={animal.id}
                    onClick={() => handleSelectAnimal(animal.id)}
                    sx={{
                      border: "1px solid",
                      borderColor: isSelected ? "primary.main" : "divider",
                      borderRadius: 2,
                      p: 1.5,
                      cursor: "pointer",
                      backgroundColor: isSelected ? "action.selected" : "transparent",
                      transition: "background-color 0.15s ease, border-color 0.15s ease",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: isSelected ? "primary.main" : "action.hover",
                          color: isSelected ? "primary.contrastText" : "text.secondary",
                          flexShrink: 0,
                        }}
                      >
                        <PetsIcon />
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.identification} • {formatSpecies(animal.species)}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.breed}
                        </Typography>
                      </Box>

                      {isSelected && <CheckCircleIcon color="primary" />}
                    </Box>
                  </Box>
                );
              })}

              {animals.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Nenhum animal vinculado a esta visita.
                </Typography>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Atendimento do animal */}
      {selectedAnimal && (
        <Card>
          <CardContent>
            <Stack spacing={3}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Atendimento
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {selectedAnimal.name} • {selectedAnimal.identification}
                </Typography>
              </Box>

              <Divider />

              <TextField
                fullWidth
                label="Queixa / motivo da visita"
                multiline
                minRows={3}
                value={attendance.complaint}
                onChange={(event) => handleChange("complaint", event.target.value)}
                placeholder="Descreva o motivo do atendimento..."
              />

              <TextField
                fullWidth
                label="Observações"
                multiline
                minRows={4}
                value={attendance.observations}
                onChange={(event) => handleChange("observations", event.target.value)}
                placeholder="Registre as observações realizadas durante o atendimento..."
              />

              <TextField
                fullWidth
                label="Diagnóstico"
                multiline
                minRows={3}
                value={attendance.diagnosis}
                onChange={(event) => handleChange("diagnosis", event.target.value)}
                placeholder="Informe o diagnóstico..."
              />

              <TextField
                fullWidth
                label="Procedimentos realizados"
                multiline
                minRows={3}
                value={attendance.procedures}
                onChange={(event) => handleChange("procedures", event.target.value)}
                placeholder="Informe os procedimentos realizados..."
              />

              <TextField
                fullWidth
                label="Recomendações"
                multiline
                minRows={3}
                value={attendance.recommendations}
                onChange={(event) => handleChange("recommendations", event.target.value)}
                placeholder="Informe as recomendações para o cliente..."
              />

              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<SaveIcon />}
                onClick={handleSave}
                sx={{ minHeight: 52 }}
              >
                Salvar atendimento
              </Button>

              {saved && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    backgroundColor: "success.light",
                    color: "success.dark",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Atendimento salvo localmente.
                  </Typography>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
