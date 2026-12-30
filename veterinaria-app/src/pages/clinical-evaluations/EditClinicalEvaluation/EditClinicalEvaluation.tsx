import { Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useNavigate, useParams } from "react-router-dom";

import { useClinicalEvaluationQuery } from "../../../hooks/api/useClinicalEvaluations";
import ClinicalEvaluationForm from "../ClinicalEvaluationForm";

export default function EditClinicalEvaluation() {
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

  return <ClinicalEvaluationForm key={evaluation.id} evaluation={evaluation} />;
}
