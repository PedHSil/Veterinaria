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
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  useDeleteVisitMutation,
  useUpdateVisitMutation,
  useVisitQuery,
} from "../../hooks/api/useVisits";
import {
  useSaveVisitAttendanceMutation,
  useVisitAttendanceQuery,
} from "../../hooks/api/useVisitAttendance";
import { useClientQuery } from "../../hooks/api/useClients";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import {
  formatDateBR,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
} from "../../utils/format";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import type { Visit, VisitStatus } from "../../types/visit";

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
                A visita que você está tentando acessar não existe ou foi
                removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <VisitAttendance key={visit.id} visit={visit} />;
}

function VisitAttendance({ visit }: { visit: Visit }) {
  const navigate = useNavigate();

  const { data: client } = useClientQuery(visit.clientId);
  const { data: clientAnimals = [] } = useAnimalsQuery(visit.clientId);

  const animals = clientAnimals.filter((animal) => visit.animalIds.includes(animal.id));

  const [selectedAnimalId, setSelectedAnimalId] = useState<string | undefined>(
    animals[0]?.id,
  );

  const [attendance, setAttendance] = useState<AnimalAttendance>(emptyAttendance);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<VisitStatus>(visit.status);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const deleteVisit = useDeleteVisitMutation();
  const updateVisit = useUpdateVisitMutation();
  const saveAttendance = useSaveVisitAttendanceMutation();

  const { data: existingAttendance } = useVisitAttendanceQuery(visit.id, selectedAnimalId);

  // Quando troca o animal selecionado (ou o atendimento salvo dele chega da API),
  // preenche o formulario com o que ja foi registrado - ou limpa, se for a primeira vez.
  useEffect(() => {
    setAttendance(
      existingAttendance
        ? {
            complaint: existingAttendance.complaint,
            observations: existingAttendance.observations,
            diagnosis: existingAttendance.diagnosis,
            procedures: existingAttendance.procedures,
            recommendations: existingAttendance.recommendations,
          }
        : emptyAttendance,
    );
    setSaved(false);
  }, [existingAttendance, selectedAnimalId]);

  const selectedAnimal = animals.find((animal) => animal.id === selectedAnimalId);

  const canEditOrCancel = status !== "FINALIZADA" && status !== "CANCELADA";
  const canRecordAttendance = status === "ABERTA";

  const handleDelete = async () => {
    await deleteVisit.mutateAsync(visit.id);
    navigate("/visits");
  };

  const handleCancelVisit = async () => {
    await updateVisit.mutateAsync({ id: visit.id, input: { status: "CANCELADA" } });
    setStatus("CANCELADA");
    setCancelOpen(false);
  };

  const handleStartVisit = async () => {
    await updateVisit.mutateAsync({ id: visit.id, input: { status: "ABERTA" } });
    setStatus("ABERTA");
  };

  const handleFinishVisit = async () => {
    await updateVisit.mutateAsync({ id: visit.id, input: { status: "FINALIZADA" } });
    setStatus("FINALIZADA");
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
    setSaved(false);
  };

  const handleSave = async () => {
    if (!selectedAnimalId) return;

    await saveAttendance.mutateAsync({
      visitId: visit.id,
      animalId: selectedAnimalId,
      input: attendance,
    });

    setSaved(true);
  };

  const handleCreatePrescription = () => {
    if (!selectedAnimalId) return;

    const params = new URLSearchParams({
      clientId: visit.clientId,
      animalId: selectedAnimalId,
      visitId: visit.id,
    });

    navigate(`/prescriptions/new?${params.toString()}`);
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
              {status === "AGENDADA" && (
                <Button
                  variant="contained"
                  size="small"
                  color="success"
                  startIcon={<PlayArrowIcon />}
                  onClick={handleStartVisit}
                  disabled={updateVisit.isPending}
                >
                  Iniciar atendimento
                </Button>
              )}

              {status === "ABERTA" && (
                <Button
                  variant="contained"
                  size="small"
                  color="success"
                  startIcon={<TaskAltIcon />}
                  onClick={handleFinishVisit}
                  disabled={updateVisit.isPending}
                >
                  Finalizar atendimento
                </Button>
              )}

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

            {status === "AGENDADA" && (
              <Typography variant="body2" color="text.secondary">
                Clique em "Iniciar atendimento" para liberar o registro do atendimento e a
                prescrição.
              </Typography>
            )}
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

              {!canRecordAttendance && (
                <Typography variant="body2" color="text.secondary">
                  {status === "AGENDADA"
                    ? 'A visita ainda não foi iniciada. Clique em "Iniciar atendimento" acima para poder registrar.'
                    : "Esta visita já foi encerrada, o atendimento não pode mais ser editado."}
                </Typography>
              )}

              <TextField
                fullWidth
                label="Queixa / motivo da visita"
                multiline
                minRows={3}
                value={attendance.complaint}
                onChange={(event) => handleChange("complaint", event.target.value)}
                placeholder="Descreva o motivo do atendimento..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Observações"
                multiline
                minRows={4}
                value={attendance.observations}
                onChange={(event) => handleChange("observations", event.target.value)}
                placeholder="Registre as observações realizadas durante o atendimento..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Diagnóstico"
                multiline
                minRows={3}
                value={attendance.diagnosis}
                onChange={(event) => handleChange("diagnosis", event.target.value)}
                placeholder="Informe o diagnóstico..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Procedimentos realizados"
                multiline
                minRows={3}
                value={attendance.procedures}
                onChange={(event) => handleChange("procedures", event.target.value)}
                placeholder="Informe os procedimentos realizados..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Recomendações"
                multiline
                minRows={3}
                value={attendance.recommendations}
                onChange={(event) => handleChange("recommendations", event.target.value)}
                placeholder="Informe as recomendações para o cliente..."
                disabled={!canRecordAttendance}
              />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  startIcon={<SaveIcon />}
                  onClick={handleSave}
                  disabled={!canRecordAttendance || saveAttendance.isPending}
                  sx={{ minHeight: 52 }}
                >
                  {saveAttendance.isPending ? "Salvando..." : "Salvar atendimento"}
                </Button>

                <Button
                  variant="outlined"
                  size="large"
                  fullWidth
                  startIcon={<ReceiptLongIcon />}
                  onClick={handleCreatePrescription}
                  sx={{ minHeight: 52 }}
                >
                  Criar receita
                </Button>
              </Stack>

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
                    Atendimento salvo.
                  </Typography>
                </Box>
              )}

              {saveAttendance.isError && (
                <Typography variant="body2" sx={{ color: "error.main" }}>
                  Não foi possível salvar o atendimento. Tente novamente.
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
