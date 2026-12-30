import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { ClinicalEvaluation } from "../../../types/clinicalEvaluation";
import {
  useClinicalEvaluationQuery,
  useDeleteClinicalEvaluationMutation,
} from "../../../hooks/api/useClinicalEvaluations";
import { useAnimalQuery } from "../../../hooks/api/useAnimals";
import { formatDateBR } from "../../../utils/format";
import { downloadFromApi } from "../../../utils/download";
import { useAuth } from "../../../hooks/useAuth";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <Typography color="text.secondary">
      <strong>{label}:</strong> {value}
    </Typography>
  );
}

export default function ClinicalEvaluationDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: evaluation, isLoading } = useClinicalEvaluationQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando avaliação...</Typography>
      </Box>
    );
  }

  if (!evaluation) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/clinical-evaluations")} sx={{ mb: 2 }}>
          Voltar para avaliações
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Avaliação não encontrada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                A avaliação que você está tentando acessar não existe ou foi removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <ClinicalEvaluationDetailsContent key={evaluation.id} evaluation={evaluation} />;
}

function ClinicalEvaluationDetailsContent({ evaluation }: { evaluation: ClinicalEvaluation }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  const deleteEvaluation = useDeleteClinicalEvaluationMutation();
  const { data: animal } = useAnimalQuery(evaluation.animalId ?? undefined);

  const animalName = animal?.name || evaluation.animalName || "Animal não informado";
  const sections = evaluation.sections ?? [];

  const handleDownloadPdf = async () => {
    setPdfError(false);
    setDownloadingPdf(true);
    try {
      await downloadFromApi(`/clinical-evaluations/${evaluation.id}/pdf`, `avaliacao-clinica-${evaluation.id}.pdf`);
    } catch {
      setPdfError(true);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDelete = async () => {
    await deleteEvaluation.mutateAsync(evaluation.id);
    navigate("/clinical-evaluations");
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/clinical-evaluations")}>
          Voltar para avaliações
        </Button>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleDownloadPdf} disabled={downloadingPdf}>
            {downloadingPdf ? "Gerando..." : "Baixar PDF"}
          </Button>

          <Button variant="outlined" startIcon={<EditIcon />} onClick={() => navigate(`/clinical-evaluations/${evaluation.id}/edit`)}>
            Editar
          </Button>

          {isAdmin && (
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteOpen(true)}>
              Excluir
            </Button>
          )}
        </Stack>
      </Box>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir avaliação?"
        description="Tem certeza que deseja excluir esta avaliação clínica? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
        Avaliação clínica · {animalName}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {formatDateBR(evaluation.date)}
        {evaluation.veterinarian ? ` • ${evaluation.veterinarian}` : ""}
      </Typography>

      {pdfError && (
        <Typography variant="body2" color="error" sx={{ mb: 2 }}>
          Não foi possível gerar o PDF. Tente novamente.
        </Typography>
      )}

      <Stack spacing={2}>
        {/* Cabeçalho do laudo */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
              Dados do laudo
            </Typography>
            <Stack spacing={0.5}>
              <Field label="Data" value={formatDateBR(evaluation.date)} />
              <Field label="Proprietário" value={evaluation.ownerName} />
              <Field label="Animal" value={animalName} />
              <Field label="Idade" value={evaluation.age} />
              <Field label="Raça" value={evaluation.breed || animal?.breed} />
              <Field label="Pelagem" value={evaluation.coat || animal?.color} />
              <Field label="Registro" value={evaluation.registration || animal?.identification} />
              <Field label="Peso" value={evaluation.weight} />
              <Field label="Veterinário(a)" value={evaluation.veterinarian} />
              <Field label="CRMV" value={evaluation.veterinarianCrmv} />
            </Stack>
          </CardContent>
        </Card>

        {/* Seções */}
        {sections.map((section) => (
          <Card key={section.title}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                {section.title}
              </Typography>

              <Stack spacing={2}>
                {section.groups.map((group, groupIdx) => (
                  <Box key={group.group ?? `g${groupIdx}`}>
                    {group.group && (
                      <>
                        <Typography variant="overline" color="text.secondary">
                          {group.group}
                        </Typography>
                        <Divider sx={{ mb: 1 }} />
                      </>
                    )}
                    <Stack spacing={0.5}>
                      {group.fields.map((field, fieldIdx) => (
                        <Typography key={fieldIdx} color="text.secondary">
                          {field.label ? <strong>{field.label}: </strong> : null}
                          {field.value || "—"}
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}

        {evaluation.notes && (
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Observações
              </Typography>
              <Typography color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
                {evaluation.notes}
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
