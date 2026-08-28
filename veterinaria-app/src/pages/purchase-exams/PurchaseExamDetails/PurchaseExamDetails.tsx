import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { PurchaseExamResult } from "../../../types/purchaseExam";
import { deletePurchaseExam, getPurchaseExamById, updatePurchaseExamResult } from "../../../mocks/purchaseExams";
import { getAnimalById } from "../../../mocks/animals";
import { getClientById } from "../../../mocks/clients";
import {
  formatCurrency,
  formatDateBR,
  formatSpecies,
  getPurchaseExamResultColor,
  getPurchaseExamResultLabel,
} from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function PurchaseExamDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const exam = getPurchaseExamById(id);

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

  return <PurchaseExamDetailsContent key={exam.id} examId={exam.id} />;
}

function PurchaseExamDetailsContent({ examId }: { examId: string }) {
  const navigate = useNavigate();
  const exam = getPurchaseExamById(examId)!;

  const [result, setResult] = useState<PurchaseExamResult>(exam.result);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const animal = getAnimalById(exam.animalId);
  const owner = animal ? getClientById(animal.clientId) : undefined;

  const setExamResult = (value: PurchaseExamResult) => {
    updatePurchaseExamResult(exam.id, value);
    setResult(value);
  };

  const handleDelete = () => {
    deletePurchaseExam(exam.id);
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
                Exame #{exam.id}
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
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setDeleteOpen(true)}
              >
                Excluir
              </Button>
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

          <Typography sx={{ fontWeight: 600 }}>{animal?.name ?? "Animal não encontrado"}</Typography>

          {animal && (
            <Typography color="text.secondary">
              {animal.identification} • {formatSpecies(animal.species)} • {animal.breed}
            </Typography>
          )}

          {owner && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Proprietário atual: {owner.name}
            </Typography>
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
        </CardContent>
      </Card>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          variant={result === "APROVADO" ? "contained" : "outlined"}
          color="success"
          startIcon={<CheckCircleIcon />}
          onClick={() => setExamResult("APROVADO")}
          fullWidth
        >
          Aprovar
        </Button>

        <Button
          variant={result === "REPROVADO" ? "contained" : "outlined"}
          color="error"
          startIcon={<CancelIcon />}
          onClick={() => setExamResult("REPROVADO")}
          fullWidth
        >
          Reprovar
        </Button>
      </Stack>
    </Box>
  );
}
