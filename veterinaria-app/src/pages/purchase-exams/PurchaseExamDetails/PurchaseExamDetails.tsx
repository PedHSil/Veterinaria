import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Link,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { PurchaseExam, PurchaseExamResult } from "../../../types/purchaseExam";
import {
  useDeletePurchaseExamMutation,
  usePurchaseExamQuery,
  useUpdatePurchaseExamMutation,
} from "../../../hooks/api/usePurchaseExams";
import { useAnimalQuery } from "../../../hooks/api/useAnimals";
import { useClientsQuery } from "../../../hooks/api/useClients";
import {
  formatCurrency,
  formatDateBR,
  formatSpecies,
  getPurchaseExamResultColor,
  getPurchaseExamResultLabel,
} from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import { api } from "../../../lib/api";
import { useAuth } from "../../../hooks/useAuth";

export default function PurchaseExamDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: exam, isLoading } = usePurchaseExamQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando exame...</Typography>
      </Box>
    );
  }

  if (!exam) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/purchase-exams")} sx={{ mb: 2 }}>
          Voltar para exames
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O exame que você está tentando acessar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <PurchaseExamDetailsContent key={exam.id} exam={exam} />;
}

function PurchaseExamDetailsContent({ exam }: { exam: PurchaseExam }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  const deletePurchaseExam = useDeletePurchaseExamMutation();
  const updatePurchaseExam = useUpdatePurchaseExamMutation();

  const { data: animal } = useAnimalQuery(exam.animalId ?? undefined);
  const { data: clients = [] } = useClientsQuery();
  const owners = animal ? clients.filter((client) => animal.ownerIds.includes(client.id)) : [];

  const result = exam.result;

  const handleDownloadPdf = async () => {
    setPdfError(false);
    setDownloadingPdf(true);

    try {
      const blob = await api.getBlob(`/purchase-exams/${exam.id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `exame-compra-${exam.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setPdfError(true);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const setExamResult = async (value: PurchaseExamResult) => {
    await updatePurchaseExam.mutateAsync({ id: exam.id, input: { result: value } });
    handleDownloadPdf();
  };

  const handleDelete = async () => {
    await deletePurchaseExam.mutateAsync(exam.id);
    navigate("/purchase-exams");
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/purchase-exams")} sx={{ mb: 2 }}>
        Voltar para exames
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
                Exame de Compra #{exam.id}
              </Typography>

              <Typography color="text.secondary">
                {formatDateBR(exam.date)} • {exam.veterinarian}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip label={getPurchaseExamResultLabel(result)} color={getPurchaseExamResultColor(result)} />

              {result === "PENDENTE" && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/purchase-exams/${exam.id}/edit`)}
                >
                  Editar
                </Button>
              )}

              <Button
                variant="outlined"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
              >
                {downloadingPdf ? "Gerando PDF..." : "Baixar PDF"}
              </Button>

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
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir exame?"
        description="Tem certeza que deseja excluir este exame de compra? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Animal examinado
          </Typography>

          {exam.animalId ? (
            <>
              <Typography sx={{ fontWeight: 600 }}>{animal?.name ?? "Animal não encontrado"}</Typography>

              {animal && (
                <Typography color="text.secondary">
                  {animal.identification} • {formatSpecies(animal.species)} • {animal.breed}
                </Typography>
              )}

              {owners.length > 0 && (
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {owners.length === 1 ? "Proprietário atual: " : "Proprietários atuais: "}
                  {owners.map((owner) => owner.name).join(", ")}
                </Typography>
              )}
            </>
          ) : (
            <>
              <Typography sx={{ fontWeight: 600 }}>{exam.animalName || "Nome não informado"}</Typography>

              <Chip label="Animal não cadastrado na plataforma" size="small" sx={{ mt: 0.5 }} />
            </>
          )}
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Solicitante
          </Typography>

          <Typography sx={{ fontWeight: 600 }}>{exam.requesterName}</Typography>

          <Typography color="text.secondary">{exam.requesterPhone}</Typography>
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Detalhes do exame
          </Typography>

          <Typography color="text.secondary">Tipos: {exam.examTypes.join(", ")}</Typography>

          <Typography color="text.secondary">Valor: {formatCurrency(exam.price)}</Typography>

          {exam.notes && (
            <Typography sx={{ mt: 1 }}>{exam.notes}</Typography>
          )}

          {/* So vira link clicavel se for http(s) - um "javascript:..." salvo
              no campo nao pode virar um link executavel. */}
          {exam.imagesLink && /^https?:\/\//i.test(exam.imagesLink.trim()) && (
            <Typography sx={{ mt: 1 }}>
              Link do Google Drive:{" "}
              <Link href={exam.imagesLink} target="_blank" rel="noopener noreferrer">
                {exam.imagesLink}
              </Link>
            </Typography>
          )}
        </CardContent>
      </Card>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          variant={result === "APROVADO" ? "contained" : "outlined"}
          color="success"
          startIcon={<CheckCircleIcon />}
          onClick={() => setExamResult("APROVADO")}
          disabled={updatePurchaseExam.isPending}
          fullWidth
        >
          Aprovar
        </Button>

        <Button
          variant={result === "REPROVADO" ? "contained" : "outlined"}
          color="error"
          startIcon={<CancelIcon />}
          onClick={() => setExamResult("REPROVADO")}
          disabled={updatePurchaseExam.isPending}
          fullWidth
        >
          Reprovar
        </Button>
      </Stack>

      {pdfError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 2 }}>
          Não foi possível gerar o PDF do exame. Tente novamente.
        </Typography>
      )}
    </Box>
  );
}
