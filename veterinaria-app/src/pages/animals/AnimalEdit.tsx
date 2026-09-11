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
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";

import type { Animal, AnimalSex, AnimalSpecies } from "../../types/animal";
import type { Client } from "../../types/client";
import { useAnimalQuery, useUpdateAnimalMutation } from "../../hooks/api/useAnimals";
import { useClientsQuery } from "../../hooks/api/useClients";
import { isPositiveNumber } from "../../utils/validation";

export default function AnimalEdit() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: animal, isLoading } = useAnimalQuery(id);
  const { data: clients = [] } = useClientsQuery();

  if (isLoading) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: "auto" }}>
        <Typography color="text.secondary">Carregando animal...</Typography>
      </Box>
    );
  }

  if (!animal) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: "auto" }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/animals")}
          sx={{ mb: 2 }}
        >
          Animais
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animal não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O animal que você está tentando editar não existe ou foi
                removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <AnimalEditForm key={animal.id} animal={animal} clients={clients} />;
}

function AnimalEditForm({ animal, clients }: { animal: Animal; clients: Client[] }) {
  const navigate = useNavigate();
  const updateAnimal = useUpdateAnimalMutation();

  const [name, setName] = useState(animal.name);
  const [identification, setIdentification] = useState(animal.identification);
  const [species, setSpecies] = useState<AnimalSpecies>(animal.species);
  const [breed, setBreed] = useState(animal.breed);
  const [sex, setSex] = useState<AnimalSex | "">(animal.sex);
  const [birthDate, setBirthDate] = useState(animal.birthDate);
  const [weight, setWeight] = useState(animal.weight);
  const [color, setColor] = useState(animal.color);
  const [notes, setNotes] = useState(animal.notes);
  const [selectedOwners, setSelectedOwners] = useState<Client[]>(
    clients.filter((client) => animal.ownerIds.includes(client.id)),
  );
  const [touched, setTouched] = useState(false);

  const weightValid = isPositiveNumber(weight);

  const canSave =
    name.trim() !== "" && identification.trim() !== "" && weightValid && selectedOwners.length > 0;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    setTouched(true);

    if (!canSave || updateAnimal.isPending) return;

    await updateAnimal.mutateAsync({
      id: animal.id,
      input: {
        name,
        identification,
        species,
        breed,
        sex,
        birthDate,
        weight,
        color,
        notes,
        ownerIds: selectedOwners.map((owner) => owner.id),
      },
    });

    navigate(`/animals/${animal.id}`);
  };

  return (
    <Box
      sx={{
        p: {
          xs: 2,
          md: 4,
        },
        maxWidth: 900,
        mx: "auto",
      }}
    >
      <Stack spacing={3}>
        {/* Cabeçalho */}
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(`/animals/${animal.id}`)}
          >
            Voltar
          </Button>

          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Editar animal
          </Typography>
        </Stack>

        <Card>
          <CardContent>
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2.5}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Informações do animal
                </Typography>

                <Autocomplete
                  multiple
                  options={clients}
                  getOptionLabel={(client) => client.name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  value={selectedOwners}
                  onChange={(_event, value) => setSelectedOwners(value)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      required
                      label="Cliente(s) / proprietário(s)"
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
                  label="Nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  required
                  error={touched && name.trim() === ""}
                  helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
                />

                <TextField
                  label="Número de identificação"
                  value={identification}
                  onChange={(e) => setIdentification(e.target.value)}
                  fullWidth
                  required
                  error={touched && identification.trim() === ""}
                  helperText={
                    touched && identification.trim() === ""
                      ? "Informe a identificação"
                      : " "
                  }
                />

                <TextField
                  label="Espécie"
                  select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as AnimalSpecies)}
                  fullWidth
                  required
                >
                  <MenuItem value="BOVINO">Bovino</MenuItem>
                  <MenuItem value="EQUINO">Equino</MenuItem>
                  <MenuItem value="OVINO">Ovino</MenuItem>
                  <MenuItem value="CAPRINO">Caprino</MenuItem>
                  <MenuItem value="OUTRO">Outro</MenuItem>
                </TextField>

                <TextField
                  label="Raça"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  fullWidth
                />

                <TextField
                  label="Sexo"
                  select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as AnimalSex)}
                  fullWidth
                >
                  <MenuItem value="">Selecione</MenuItem>
                  <MenuItem value="MACHO">Macho</MenuItem>
                  <MenuItem value="FEMEA">Fêmea</MenuItem>
                </TextField>

                <Stack
                  direction={{
                    xs: "column",
                    sm: "row",
                  }}
                  spacing={2}
                >
                  <TextField
                    fullWidth
                    type="date"
                    label="Data de nascimento"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />

                  <TextField
                    label="Peso (kg)"
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    fullWidth
                    error={touched && !weightValid}
                    helperText={
                      touched && !weightValid ? "Informe um peso positivo" : " "
                    }
                  />
                </Stack>

                <TextField
                  label="Pelagem / cor"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  fullWidth
                />

                <TextField
                  label="Observações"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  fullWidth
                  multiline
                  minRows={3}
                />

                <Stack
                  direction={{
                    xs: "column-reverse",
                    sm: "row",
                  }}
                  spacing={2}
                  sx={{ justifyContent: "flex-end", pt: 2 }}
                >
                  <Button variant="outlined" onClick={() => navigate(`/animals/${animal.id}`)}>
                    Cancelar
                  </Button>

                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<SaveIcon />}
                    disabled={updateAnimal.isPending}
                  >
                    {updateAnimal.isPending ? "Salvando..." : "Salvar alterações"}
                  </Button>
                </Stack>

                {touched && !canSave && (
                  <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
                    Revise os campos destacados acima para continuar.
                  </Typography>
                )}

                {updateAnimal.isError && (
                  <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
                    Não foi possível salvar as alterações. Tente novamente.
                  </Typography>
                )}
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
