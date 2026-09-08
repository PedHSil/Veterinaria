import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useNavigate, useParams } from "react-router-dom";

import { usePurchaseExamQuery } from "../../../hooks/api/usePurchaseExams";
import PurchaseExamForm from "../PurchaseExamForm";

export default function EditPurchaseExam() {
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

  if (exam.result !== "PENDENTE") {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/purchase-exams/${exam.id}`)}
          sx={{ mb: 2 }}
        >
          Voltar para o exame
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Este exame não pode mais ser editado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                Somente exames pendentes podem ser editados.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <PurchaseExamForm key={exam.id} exam={exam} />;
}
