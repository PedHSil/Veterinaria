import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useClientsQuery } from "../../../hooks/api/useClients";
import { useAnimalsQuery } from "../../../hooks/api/useAnimals";
import { useCreateChargeMutation } from "../../../hooks/api/useCharges";
import { formatCurrency, formatSpecies, todayIso } from "../../../utils/format";
import { isPositiveNumber } from "../../../utils/validation";

export default function NewCharge() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState("");
  const [animalValues, setAnimalValues] = useState<Record<string, string>>({});
  const [installmentsCount, setInstallmentsCount] = useState("1");
  const [firstDueDate, setFirstDueDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const { data: clients = [] } = useClientsQuery();
  const { data: clientAnimals = [] } = useAnimalsQuery(clientId || undefined);

  const createCharge = useCreateChargeMutation();

  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    setAnimalValues({});
  };

  const toggleAnimal = (animalId: string) => {
    setAnimalValues((current) => {
      if (animalId in current) {
        const next = { ...current };
        delete next[animalId];
        return next;
      }

      return { ...current, [animalId]: "" };
    });
  };

  const setAnimalValue = (animalId: string, value: string) => {
    setAnimalValues((current) => ({ ...current, [animalId]: value }));
  };

  const selectedAnimalIds = Object.keys(animalValues);

  const allValuesValid =
    selectedAnimalIds.length > 0 &&
    selectedAnimalIds.every((animalId) => isPositiveNumber(animalValues[animalId]));

  const totalValue = useMemo(
    () => selectedAnimalIds.reduce((sum, animalId) => sum + (Number(animalValues[animalId]) || 0), 0),
    [selectedAnimalIds, animalValues],
  );

  const installmentsCountNumber = Number(installmentsCount) || 0;
  const installmentsValid = Number.isInteger(installmentsCountNumber) && installmentsCountNumber >= 1;

  const canSave =
    title.trim() !== "" &&
    clientId !== "" &&
    allValuesValid &&
    installmentsValid &&
    firstDueDate !== "";

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createCharge.isPending) return;

    await createCharge.mutateAsync({
      title: title.trim(),
      clientId,
      notes,
      installmentsCount: installmentsCountNumber,
      firstDueDate,
      items: selectedAnimalIds.map((animalId) => ({ animalId, value: animalValues[animalId] })),
    });

    navigate("/admin/financial");
  };

  const installmentPreview =
    installmentsValid && totalValue > 0 ? totalValue / installmentsCountNumber : 0;

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/financial")} sx={{ mb: 1 }}>
          Voltar para financeiro
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Nova cobrança avulsa
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Ex: acompanhamento em campeonato. O valor é lançado por animal e pode ser parcelado.
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Dados da cobrança
              </Typography>

              <TextField
                fullWidth
                required
                label="Título"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex: Acompanhamento no Campeonato Paulista"
                error={touched && title.trim() === ""}
                helperText={touched && title.trim() === "" ? "Informe o título" : " "}
              />

              <TextField
                fullWidth
                required
                select
                label="Cliente"
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                error={touched && clientId === ""}
                helperText={touched && clientId === "" ? "Selecione o cliente" : " "}
              >
                <MenuItem value="">Selecione o cliente</MenuItem>

                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Animais e valores
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {clientId
                    ? "Selecione os animais e informe o valor de cada um."
                    : "Selecione um cliente para ver os animais disponíveis."}
                </Typography>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {clientAnimals.map((animal) => {
                  const selected = animal.id in animalValues;

                  return (
                    <Box
                      key={animal.id}
                      sx={{
                        border: "1px solid",
                        borderColor: selected ? "primary.main" : "divider",
                        borderRadius: 2,
                        p: 1.25,
                        backgroundColor: selected ? "action.selected" : "transparent",
                      }}
                    >
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        sx={{ alignItems: { xs: "stretch", sm: "center" } }}
                      >
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1, cursor: "pointer" }}
                          onClick={() => toggleAnimal(animal.id)}
                        >
                          <Checkbox checked={selected} onClick={(event) => event.stopPropagation()} onChange={() => toggleAnimal(animal.id)} />

                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: "50%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: selected ? "primary.main" : "action.hover",
                              color: selected ? "primary.contrastText" : "text.secondary",
                              flexShrink: 0,
                            }}
                          >
                            <PetsIcon fontSize="small" />
                          </Box>

                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>

                            <Typography variant="body2" color="text.secondary">
                              {formatSpecies(animal.species)} • {animal.breed}
                            </Typography>
                          </Box>
                        </Box>

                        {selected && (
                          <TextField
                            type="number"
                            label="Valor (R$)"
                            value={animalValues[animal.id]}
                            onChange={(event) => setAnimalValue(animal.id, event.target.value)}
                            error={touched && !isPositiveNumber(animalValues[animal.id])}
                            sx={{ width: { xs: "100%", sm: 160 } }}
                          />
                        )}
                      </Stack>
                    </Box>
                  );
                })}

                {clientId !== "" && clientAnimals.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Este cliente ainda não tem animais cadastrados.
                  </Typography>
                )}
              </Stack>

              {touched && selectedAnimalIds.length === 0 && (
                <Typography variant="body2" sx={{ color: "error.main" }}>
                  Selecione ao menos um animal.
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Parcelamento
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Número de parcelas"
                  value={installmentsCount}
                  onChange={(event) => setInstallmentsCount(event.target.value)}
                  error={touched && !installmentsValid}
                  helperText={touched && !installmentsValid ? "Informe ao menos 1 parcela" : " "}
                />

                <TextField
                  fullWidth
                  type="date"
                  label="Vencimento da 1ª parcela"
                  value={firstDueDate}
                  onChange={(event) => setFirstDueDate(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>

              <TextField
                fullWidth
                multiline
                minRows={2}
                label="Observações"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />

              <Divider />

              <Stack spacing={0.5}>
                <Typography color="text.secondary">
                  Valor total: <strong>{formatCurrency(totalValue)}</strong>
                </Typography>

                {installmentsCountNumber > 1 && (
                  <Typography color="text.secondary">
                    {installmentsCountNumber}x de aproximadamente{" "}
                    <strong>{formatCurrency(installmentPreview)}</strong>
                  </Typography>
                )}
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={createCharge.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createCharge.isPending ? "Salvando..." : "Criar cobrança"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createCharge.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível criar a cobrança. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
