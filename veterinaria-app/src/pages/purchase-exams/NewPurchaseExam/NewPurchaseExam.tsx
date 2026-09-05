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

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { useCreatePurchaseExamMutation } from "../../../hooks/api/usePurchaseExams";
import { useAuth } from "../../../hooks/useAuth";
import { isValidPhoneBR, isPositiveNumber } from "../../../utils/validation";

const examTypeOptions = ["Clínico", "Hemograma", "Bioquímico", "Raio-X", "Ultrassom", "Claudicação"];

export default function NewPurchaseExam() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: animals = [] } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();
  const createPurchaseExam = useCreatePurchaseExamMutation();

  const clientsById = useMemo(
    () => new Map(clients.map((client) => [client.id, client])),
    [clients],
  );

  const [animalId, setAnimalId] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [requesterPhone, setRequesterPhone] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [examTypes, setExamTypes] = useState<string[]>([]);
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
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

    if (!canSave || createPurchaseExam.isPending) return;

    const exam = await createPurchaseExam.mutateAsync({
      animalId,
      requesterName,
      requesterPhone,
      date,
      veterinarian: user?.name ?? "Veterinário",
      examTypes,
      price,
      notes,
    });

    navigate(`/purchase-exams/${exam.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/purchase-exams")} sx={{ mb: 1 }}>
          Voltar para exames
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Novo exame de compra
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Registre um exame solicitado por um interessado na compra de um animal.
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
          disabled={createPurchaseExam.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createPurchaseExam.isPending ? "Salvando..." : "Salvar exame"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createPurchaseExam.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o exame. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
