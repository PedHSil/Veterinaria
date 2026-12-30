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

import { useAuth } from "../../hooks/useAuth";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { AnimalSex } from "../../types/animal";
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

  // Pre-seleciona o cliente da URL assim que ele carrega - durante o render
  // (padrao "guardar o valor anterior" da doc do React), sem useEffect.
  const [preselectedClientId, setPreselectedClientId] = useState<string | null>(null);
  if (fixedClient && preselectedClientId !== fixedClient.id) {
    setPreselectedClientId(fixedClient.id);
    setSelectedOwners((current) =>
      current.some((owner) => owner.id === fixedClient.id) ? current : [...current, fixedClient],
    );
  }

  const [name, setName] = useState("");
  const [identification, setIdentification] = useState("");
  const [breed, setBreed] = useState("");
  const [sex, setSex] = useState<AnimalSex | "">("");
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("0");
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [color, setColor] = useState("");
  const [haras, setHaras] = useState("");
  const [chip, setChip] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const weightValid = isPositiveNumber(weight);

  const monthlyFeeValid = monthlyFee.trim() === "" || Number(monthlyFee) >= 0;
  const canSave = name.trim() !== "" && weightValid && monthlyFeeValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createAnimal.isPending) return;

    const animal = await createAnimal.mutateAsync({
      ownerIds: selectedOwners.map((owner) => owner.id),
      name,
      identification,
      // A clinica atende so equinos - nao ha mais campo pra escolher.
      species: "EQUINO",
      breed,
      sex,
      birthDate,
      weight,
      color,
      haras: haras.trim(),
      chip: chip.trim(),
      notes,
      ...(isAdmin ? { monthlyFee: monthlyFee.trim() || "0" } : {}),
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
                    label="Cliente(s) / proprietário(s)"
                    placeholder={selectedOwners.length === 0 ? "Selecione um ou mais donos (opcional)" : ""}
                    helperText="Um animal pode ter mais de um dono. Campo opcional."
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
                label="Número de identificação"
                value={identification}
                onChange={(event) => setIdentification(event.target.value)}
                helperText=" "
              />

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
                <MenuItem value="MACHO">Masculino</MenuItem>
                <MenuItem value="FEMEA">Feminino</MenuItem>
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

              {isAdmin && (
                <TextField
                  fullWidth
                  type="number"
                  label="Mensalidade do animal (R$)"
                  value={monthlyFee}
                  onChange={(event) => setMonthlyFee(event.target.value)}
                  error={touched && !monthlyFeeValid}
                  helperText={
                    touched && !monthlyFeeValid
                      ? "Informe um valor válido"
                      : "Cobrada todo mês do primeiro dono ativo. Deixe 0 para não cobrar."
                  }
                />
              )}

              <TextField
                fullWidth
                label="Pelagem / cor"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />

              <TextField
                fullWidth
                label="Haras"
                value={haras}
                onChange={(event) => setHaras(event.target.value)}
                placeholder="Nome do haras onde o animal fica"
              />

              <TextField
                fullWidth
                label="Chip"
                value={chip}
                onChange={(event) => setChip(event.target.value)}
                placeholder="Número do microchip"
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
