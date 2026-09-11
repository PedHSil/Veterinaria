import {
  Autocomplete,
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

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { AnimalSex, AnimalSpecies } from "../../types/animal";
import type { Client } from "../../types/client";
import { useCreateAnimalMutation } from "../../hooks/api/useAnimals";
import { useClientQuery, useClientsQuery } from "../../hooks/api/useClients";
import { isPositiveNumber } from "../../utils/validation";

export default function NewAnimal() {
  const navigate = useNavigate();
  const { clientId: clientIdFromRoute } = useParams();

  const { data: fixedClient, isLoading: isLoadingFixedClient } = useClientQuery(
    clientIdFromRoute,
  );
  const { data: clients = [] } = useClientsQuery();

  const createAnimal = useCreateAnimalMutation();

  // Um animal pode ter mais de um dono - por isso uma selecao multipla em
  // vez de um unico cliente. Quando a tela chega a partir da pagina de um
  // cliente especifico (/clients/:clientId/animals/new), esse cliente ja
  // vem pre-selecionado, mas ainda da pra adicionar outros donos.
  const [selectedOwners, setSelectedOwners] = useState<Client[]>([]);

  useEffect(() => {
    if (fixedClient) {
      setSelectedOwners((current) =>
        current.some((owner) => owner.id === fixedClient.id) ? current : [...current, fixedClient],
      );
    }
  }, [fixedClient]);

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
    selectedOwners.length > 0 &&
    weightValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createAnimal.isPending) return;

    const animal = await createAnimal.mutateAsync({
      ownerIds: selectedOwners.map((owner) => owner.id),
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
  };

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

              <Autocomplete
                multiple
                options={clients}
                getOptionLabel={(client) => client.name}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                value={selectedOwners}
                onChange={(_event, value) => setSelectedOwners(value)}
                disabled={isLoadingFixedClient}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label="Cliente(s) / proprietário(s)"
                    placeholder={selectedOwners.length === 0 ? "Selecione um ou mais donos" : ""}
                    error={touched && selectedOwners.length === 0}
                    helperText={
                      touched && selectedOwners.length === 0
                        ? "Selecione ao menos um dono"
                        : "Um animal pode ter mais de um dono."
                    }
                  />
                )}
              />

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
          disabled={createAnimal.isPending || isLoadingFixedClient}
          sx={{
            minHeight: 54,
            fontWeight: 700,
          }}
        >
          {createAnimal.isPending ? "Salvando..." : "Salvar animal"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createAnimal.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o animal. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
