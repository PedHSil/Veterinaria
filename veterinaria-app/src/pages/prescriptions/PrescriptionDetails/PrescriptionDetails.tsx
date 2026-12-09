import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CancelIcon from "@mui/icons-material/Cancel";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Prescription, PrescriptionStatus } from "../../../types/prescription";
import {
  useDeletePrescriptionMutation,
  usePrescriptionQuery,
  useUpdatePrescriptionMutation,
} from "../../../hooks/api/usePrescriptions";
import { useAnimalQuery } from "../../../hooks/api/useAnimals";
import { useClientQuery } from "../../../hooks/api/useClients";
import {
  formatDateBR,
  getPrescriptionStatusColor,
  getPrescriptionStatusLabel,
} from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import { useAuth } from "../../../hooks/useAuth";
import { downloadFromApi } from "../../../utils/download";

export default function PrescriptionDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: prescription, isLoading } = usePrescriptionQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando receita...</Typography>
      </Box>
    );
  }

  if (!prescription) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/prescriptions")} sx={{ mb: 2 }}>
          Voltar para receitas
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Receita não encontrada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                A receita que você está tentando acessar não existe ou foi removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <PrescriptionDetailsContent key={prescription.id} prescription={prescription} />
  );
}

/** "Angel Girl" -> "angel-girl" (nome do arquivo do PDF). */
function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function PrescriptionDetailsContent({ prescription }: { prescription: Prescription }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [status, setStatus] = useState<PrescriptionStatus>(prescription.status);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: animal } = useAnimalQuery(prescription.animalId);
  const { data: client } = useClientQuery(prescription.clientId);
  const updatePrescription = useUpdatePrescriptionMutation();
  const deletePrescription = useDeletePrescriptionMutation();

  const handleFinalize = async () => {
    try {
      await updatePrescription.mutateAsync({ id: prescription.id, input: { status: "FINALIZADA" } });
      setStatus("FINALIZADA");
    } catch {
      // Mensagem exibida abaixo dos botoes (updatePrescription.isError).
    }
  };

  const handleCancel = async () => {
    try {
      await updatePrescription.mutateAsync({ id: prescription.id, input: { status: "CANCELADA" } });
      setStatus("CANCELADA");
    } catch {
      // Mensagem exibida abaixo dos botoes (updatePrescription.isError).
    }
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Antes nao havia como baixar/imprimir a receita fora do PDF do
  // atendimento - ver GET /prescriptions/:id/pdf no servidor.
  const handleDownloadPdf = async () => {
    setPdfError(null);
    setDownloadingPdf(true);
    try {
      await downloadFromApi(
        `/prescriptions/${prescription.id}/pdf`,
        `receita-${animal ? `${slug(animal.name)}-` : ""}${prescription.date}.pdf`,
      );
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "Não foi possível gerar o PDF da receita.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDelete = async () => {
    await deletePrescription.mutateAsync(prescription.id);
    navigate("/prescriptions");
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/prescriptions")} sx={{ mb: 2 }}>
        Voltar para receitas
      </Button>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                {/* Nome amigavel (antes era "Receita #<id interno>"). */}
                {animal ? `Receita de ${animal.name}` : "Receita"}
              </Typography>

              <Typography color="text.secondary">
                {formatDateBR(prescription.date)} • {prescription.veterinarian}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip
                label={getPrescriptionStatusLabel(status)}
                color={getPrescriptionStatusColor(status)}
              />

              <Button
                variant="outlined"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
              >
                {downloadingPdf ? "Gerando PDF..." : "Baixar PDF"}
              </Button>

              {status === "ATIVA" && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/prescriptions/${prescription.id}/edit`)}
                >
                  Editar
                </Button>
              )}

              {isAdmin && (
                <Button
                  variant="outlined"
                  size="small"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Excluir
                </Button>
              )}
            </Stack>
          </Box>

          {pdfError && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
              {pdfError}
            </Typography>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir receita?"
        description="Tem certeza que deseja excluir esta receita? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Paciente
          </Typography>

          <Typography sx={{ fontWeight: 600 }}>
            {animal?.name ?? "Animal não encontrado"}
          </Typography>

          <Typography color="text.secondary">
            {client?.name ?? "Cliente não encontrado"}
            {client ? ` • ${client.responsible}` : ""}
          </Typography>
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Medicamentos
          </Typography>

          <Stack spacing={0}>
            {prescription.medications.map((medication, index) => (
              <Box key={index}>
                {index > 0 && <Divider sx={{ my: 1.5 }} />}

                <Typography sx={{ fontWeight: 700 }}>{medication.name}</Typography>

                <Typography variant="body2" color="text.secondary">
                  {medication.dosage}
                  {medication.frequency ? ` • ${medication.frequency}` : ""}
                  {medication.duration ? ` • ${medication.duration}` : ""}
                </Typography>

                {medication.instructions && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {medication.instructions}
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {prescription.notes && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Observações
            </Typography>

            <Typography color="text.secondary">{prescription.notes}</Typography>
          </CardContent>
        </Card>
      )}

      {status === "ATIVA" && (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            variant="contained"
            startIcon={<CheckCircleIcon />}
            onClick={handleFinalize}
            disabled={updatePrescription.isPending}
            fullWidth
          >
            Marcar como finalizada
          </Button>

          <Button
            variant="outlined"
            color="error"
            startIcon={<CancelIcon />}
            onClick={handleCancel}
            disabled={updatePrescription.isPending}
            fullWidth
          >
            Cancelar receita
          </Button>
        </Stack>
      )}

      {updatePrescription.isError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
          {updatePrescription.error instanceof Error ? updatePrescription.error.message : "Não foi possível atualizar a receita."}
        </Typography>
      )}
    </Box>
  );
}
