import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PetsIcon from "@mui/icons-material/Pets";
import SaveIcon from "@mui/icons-material/Save";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { AnimalSex, AnimalSpecies } from "../../types/animal";
import { addAnimal } from "../../mocks/animals";
import { clientsMock, getClientById } from "../../mocks/clients";
import { isPositiveNumber } from "../../utils/validation";

export default function NewAnimal() {
  const navigate = useNavigate();
  const { clientId: clientIdFromRoute } = useParams();

  const fixedClient = getClientById(clientIdFromRoute);

  const [selectedClientId, setSelectedClientId] = useState(
    fixedClient?.id ?? "",
  );

  const [name, setName] = useState("");
  const [identification, setIdentification] = useState("");
  const [species, setSpecies] = useState<AnimalSpecies | "">("");
  const [breed, setBreed] = useState("");
  const [sex, setSex] = useState<AnimalSex | "">("");
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");
  const [color, setColor] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const weightValid = isPositiveNumber(weight);

  const canSave =
    name.trim() !== "" &&
    identification.trim() !== "" &&
    species !== "" &&
    selectedClientId !== "" &&
    weightValid;

  function handleSave() {
    setTouched(true);

    if (!canSave) return;

    const animal = addAnimal({
      clientId: selectedClientId,
      name,
      identification,
      species: species as AnimalSpecies,
      breed,
      sex,
      birthDate,
      weight,
      color,
      notes,
    });

    navigate(fixedClient ? `/clients/${fixedClient.id}` : `/animals/${animal.id}`);
  }

  const backTarget = fixedClient ? `/clients/${fixedClient.id}` : "/animals";

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      {/* Cabeçalho */}
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(backTarget)}
          sx={{ mb: 1 }}
        >
          Voltar
        </Button>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "action.hover",
            }}
          >
            <PetsIcon />
          </Box>

          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>
              Novo animal
            </Typography>

            <Typography sx={{ color: "text.secondary" }}>
              {fixedClient
                ? `Cadastre um novo animal para ${fixedClient.name}.`
                : "Cadastre um novo animal."}
            </Typography>
          </Box>
        </Box>
      </Box>

      <Stack spacing={2}>
        {/* Identificação */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Identificação
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Informações básicas para identificação do animal.
                </Typography>
              </Box>

              {fixedClient ? (
                <Alert severity="info" variant="outlined">
                  Este animal será vinculado a <strong>{fixedClient.name}</strong>.
                </Alert>
              ) : (
                <TextField
                  fullWidth
                  required
                  select
                  label="Cliente / proprietário"
                  value={selectedClientId}
                  onChange={(event) => setSelectedClientId(event.target.value)}
                  error={touched && selectedClientId === ""}
                  helperText={
                    touched && selectedClientId === "" ? "Selecione o cliente" : " "
                  }
                >
                  <MenuItem value="">Selecione</MenuItem>

                  {clientsMock.map((client) => (
                    <MenuItem key={client.id} value={client.id}>
                      {client.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              <TextField
                fullWidth
                required
                label="Nome / identificação"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={touched && name.trim() === ""}
                helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                required
                label="Número de identificação"
                value={identification}
                onChange={(event) => setIdentification(event.target.value)}
                error={touched && identification.trim() === ""}
                helperText={
                  touched && identification.trim() === ""
                    ? "Informe o número de identificação"
                    : " "
                }
              />

              <TextField
                fullWidth
                required
                select
                label="Espécie"
                value={species}
                onChange={(event) => setSpecies(event.target.value as AnimalSpecies)}
                error={touched && species === ""}
                helperText={touched && species === "" ? "Selecione a espécie" : " "}
              >
                <MenuItem value="">Selecione</MenuItem>
                <MenuItem value="BOVINO">Bovino</MenuItem>
                <MenuItem value="EQUINO">Equino</MenuItem>
                <MenuItem value="OVINO">Ovino</MenuItem>
                <MenuItem value="CAPRINO">Caprino</MenuItem>
                <MenuItem value="OUTRO">Outro</MenuItem>
              </TextField>

              <TextField
                fullWidth
                label="Raça"
                value={breed}
                onChange={(event) => setBreed(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Características */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Características
              </Typography>

              <TextField
                fullWidth
                select
                label="Sexo"
                value={sex}
                onChange={(event) => setSex(event.target.value as AnimalSex)}
              >
                <MenuItem value="">Selecione</MenuItem>
                <MenuItem value="MACHO">Macho</MenuItem>
                <MenuItem value="FEMEA">Fêmea</MenuItem>
              </TextField>

              <TextField
                fullWidth
                type="date"
                label="Data de nascimento"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <TextField
                fullWidth
                type="number"
                label="Peso (kg)"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                error={touched && !weightValid}
                helperText={touched && !weightValid ? "Informe um peso positivo" : " "}
              />

              <TextField
                fullWidth
                label="Pelagem / cor"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Observações */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Observações
              </Typography>

              <TextField
                fullWidth
                multiline
                minRows={4}
                label="Observações"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Ações */}
        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          sx={{
            minHeight: 54,
            fontWeight: 700,
          }}
        >
          Salvar animal
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
