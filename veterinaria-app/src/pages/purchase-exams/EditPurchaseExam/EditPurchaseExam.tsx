import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { PurchaseExam } from "../../../types/purchaseExam";
import { usePurchaseExamQuery, useUpdatePurchaseExamMutation } from "../../../hooks/api/usePurchaseExams";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { isValidPhoneBR, isPositiveNumber } from "../../../utils/validation";

const examTypeOptions = ["Clínico", "Hemograma", "Bioquímico", "Raio-X", "Ultrassom", "Claudicação"];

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

  return <EditPurchaseExamForm key={exam.id} exam={exam} />;
}

function EditPurchaseExamForm({ exam }: { exam: PurchaseExam }) {
  const navigate = useNavigate();
  const updatePurchaseExam = useUpdatePurchaseExamMutation();

  const { data: animals = [] } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();

  const clientsById = useMemo(
    () => new Map(clients.map((client) => [client.id, client])),
    [clients],
  );

  const [animalId, setAnimalId] = useState(exam.animalId);
  const [requesterName, setRequesterName] = useState(exam.requesterName);
  const [requesterPhone, setRequesterPhone] = useState(exam.requesterPhone);
  const [date, setDate] = useState(exam.date);
  const [examTypes, setExamTypes] = useState<string[]>(exam.examTypes);
  const [price, setPrice] = useState(exam.price);
  const [notes, setNotes] = useState(exam.notes);
  const [touched, setTouched] = useState(false);

  const phoneValid = isValidPhoneBR(requesterPhone);
  const priceValid = isPositiveNumber(price);

  const canSave =
    animalId !== "" &&
    requesterName.trim() !== "" &&
    requesterPhone.trim() !== "" &&
    phoneValid &&
    examTypes.length > 0 &&
    priceValid;

  const handleExamTypesChange = (event: SelectChangeEvent<string[]>) => {
    const value = event.target.value;
    setExamTypes(typeof value === "string" ? value.split(",") : value);
  };

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updatePurchaseExam.isPending) return;

    await updatePurchaseExam.mutateAsync({
      id: exam.id,
      input: {
        animalId,
        requesterName,
        requesterPhone,
        date,
        examTypes,
        price,
        notes,
      },
    });

    navigate(`/purchase-exams/${exam.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/purchase-exams/${exam.id}`)}
          sx={{ mb: 1 }}
        >
          Voltar para o exame
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Editar exame de compra
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animal
              </Typography>

              <TextField
                fullWidth
                required
                select
                label="Animal a ser examinado"
                value={animalId}
                onChange={(event) => setAnimalId(event.target.value)}
                error={touched && animalId === ""}
                helperText={touched && animalId === "" ? "Selecione o animal" : " "}
              >
                <MenuItem value="">Selecione</MenuItem>

                {animals.map((animal) => (
                  <MenuItem key={animal.id} value={animal.id}>
                    {animal.name} ({animal.identification}) — {clientsById.get(animal.clientId)?.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Solicitante
              </Typography>

              <TextField
                fullWidth
                required
                label="Nome do interessado na compra"
                value={requesterName}
                onChange={(event) => setRequesterName(event.target.value)}
                error={touched && requesterName.trim() === ""}
                helperText={touched && requesterName.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                required
                label="Telefone"
                value={requesterPhone}
                onChange={(event) => setRequesterPhone(event.target.value)}
                error={touched && (!phoneValid || requesterPhone.trim() === "")}
                helperText={
                  touched && requesterPhone.trim() === ""
                    ? "Informe o telefone"
                    : touched && !phoneValid
                      ? "Telefone deve ter 10 ou 11 dígitos"
                      : " "
                }
              />
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame
              </Typography>

              <TextField
                fullWidth
                type="date"
                label="Data"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <Box>
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  Tipos de exame {touched && examTypes.length === 0 && (
                    <Typography component="span" variant="body2" color="error.main">
                      — selecione ao menos um
                    </Typography>
                  )}
                </Typography>

                <Select
                  fullWidth
                  multiple
                  displayEmpty
                  value={examTypes}
                  onChange={handleExamTypesChange}
                  input={<OutlinedInput />}
                  renderValue={(selected) =>
                    selected.length === 0 ? (
                      <Typography color="text.secondary">Selecione</Typography>
                    ) : (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )
                  }
                >
                  {examTypeOptions.map((option) => (
                    <MenuItem key={option} value={option}>
                      <Checkbox checked={examTypes.includes(option)} />
                      <ListItemText primary={option} />
                    </MenuItem>
                  ))}
                </Select>
              </Box>

              <TextField
                fullWidth
                type="number"
                label="Valor (R$)"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                error={touched && !priceValid}
                helperText={touched && !priceValid ? "Informe um valor positivo" : " "}
              />

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Observações"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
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
          disabled={updatePurchaseExam.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {updatePurchaseExam.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {updatePurchaseExam.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
