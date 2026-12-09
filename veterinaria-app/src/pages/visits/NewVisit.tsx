import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useClientsQuery, useCreateClientMutation } from "../../hooks/api/useClients";
import { useAnimalsQuery, useCreateAnimalMutation } from "../../hooks/api/useAnimals";
import { useCreateVisitMutation } from "../../hooks/api/useVisits";
import { formatSpecies, nowTime, todayIso } from "../../utils/format";

// Valor do seletor de cliente pra "cliente nao cadastrado" - cria um
// cadastro minimo (so o nome) na hora de criar a visita.
const NEW_CLIENT = "__novo__";

export default function NewVisit() {
  const navigate = useNavigate();

  const [clientId, setClientId] = useState("");
  const [selectedAnimals, setSelectedAnimals] = useState<string[]>([]);
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState(nowTime());
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  // Atendimento na hora de cliente/animal ainda sem cadastro: so o nome e
  // digitado aqui; o cadastro minimo e criado junto com a visita e pode ser
  // completado depois. Ids ja criados ficam guardados pra uma nova tentativa
  // (apos erro de rede) nao duplicar o cadastro.
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newAnimalName, setNewAnimalName] = useState("");
  const [newAnimalNames, setNewAnimalNames] = useState<string[]>([]);
  const [createdClientId, setCreatedClientId] = useState<string | null>(null);
  const [createdAnimalIds, setCreatedAnimalIds] = useState<Record<string, string>>({});
  const [quickError, setQuickError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: clients = [], isLoading: clientsLoading, isError: clientsError } = useClientsQuery();
  const isNewClient = clientId === NEW_CLIENT;
  const { data: clientAnimals = [] } = useAnimalsQuery(clientId && !isNewClient ? clientId : undefined);

  const createVisit = useCreateVisitMutation();
  const createClient = useCreateClientMutation();
  const createAnimal = useCreateAnimalMutation();

  const handleAddNewAnimal = () => {
    const name = newAnimalName.trim();
    if (!name || newAnimalNames.includes(name)) return;
    setNewAnimalNames((current) => [...current, name]);
    setNewAnimalName("");
  };

  const handleRemoveNewAnimal = (name: string) => {
    setNewAnimalNames((current) => current.filter((item) => item !== name));
  };

  const toggleAnimal = (animalId: string) => {
    setSelectedAnimals((current) => {
      if (current.includes(animalId)) {
        return current.filter((id) => id !== animalId);
      }

      return [...current, animalId];
    });
  };

  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    setSelectedAnimals([]);
  };

  const clientReady = isNewClient ? newClientName.trim() !== "" : clientId !== "";
  const canCreateVisit = clientReady && selectedAnimals.length + newAnimalNames.length > 0;

  const handleCreateVisit = async () => {
    setTouched(true);
    setQuickError(null);

    if (!canCreateVisit || creating) return;

    setCreating(true);
    let visitClientId = clientId;
    const animalIds = [...selectedAnimals];
    try {
      if (isNewClient) {
        visitClientId = createdClientId ?? "";
        if (!visitClientId) {
          const client = await createClient.mutateAsync({
            name: newClientName.trim(),
            responsible: "",
            phone: newClientPhone.trim(),
            email: "",
            document: "",
            type: "PESSOA_FISICA",
            city: "",
            state: "",
            address: "",
            notes: "Cadastro rápido feito na criação de uma visita - completar os dados.",
            closingDay: null,
          });
          visitClientId = client.id;
          setCreatedClientId(client.id);
        }
      }

      const created = { ...createdAnimalIds };
      for (const name of newAnimalNames) {
        if (!created[name]) {
          const animal = await createAnimal.mutateAsync({
            ownerIds: [visitClientId],
            name,
            identification: "",
            species: "EQUINO",
            breed: "",
            sex: "",
            birthDate: "",
            weight: "",
            color: "",
            notes: "Cadastro rápido feito na criação de uma visita - completar os dados.",
          });
          created[name] = animal.id;
          setCreatedAnimalIds({ ...created });
        }
        animalIds.push(created[name]);
      }
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : "Não foi possível cadastrar o cliente/animal.");
      setCreating(false);
      return;
    }

    let visit;
    try {
      visit = await createVisit.mutateAsync({
      clientId: visitClientId,
      animalIds,
      date,
      time,
      notes,
      type: "Atendimento",
      // A plataforma nao trabalha com agendamento antecipado: a visita e criada
      // no momento do atendimento, entao ja nasce "em atendimento" (sem passar
      // por "Agendada").
      status: "ABERTA",
    });
    } catch {
      // Mensagem exibida abaixo do botao (createVisit.isError).
      setCreating(false);
      return;
    }

    navigate(`/visits/${visit.id}`);
  };

  const selectedClient = clients.find((client) => client.id === clientId);
  const summaryClientName = isNewClient ? newClientName.trim() || "Novo cliente (sem nome)" : selectedClient?.name;

  if (clientsLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando clientes...</Typography>
      </Box>
    );
  }

  if (clientsError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar os clientes.</Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        pb: {
          xs: 4,
          md: 0,
        },
      }}
    >
      {/* Cabeçalho */}
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/visits")}
          sx={{ mb: 1 }}
        >
          Voltar para visitas
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Nova visita
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Crie uma visita e selecione os animais que serão atendidos.
        </Typography>
      </Box>

      <Stack spacing={2}>
        {/* Cliente */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Cliente
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Selecione o responsável pela visita.
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Cliente"
                select
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                error={touched && clientId === ""}
                helperText={touched && clientId === "" ? "Selecione o cliente" : " "}
              >
                <MenuItem value="">Selecione o cliente</MenuItem>

                <MenuItem value={NEW_CLIENT} sx={{ fontWeight: 600, color: "primary.main" }}>
                  + Cliente não cadastrado
                </MenuItem>

                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.name}
                  </MenuItem>
                ))}
              </TextField>

              {isNewClient && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <TextField
                    fullWidth
                    label="Nome do cliente"
                    value={newClientName}
                    onChange={(event) => setNewClientName(event.target.value)}
                    error={touched && newClientName.trim() === ""}
                    helperText={
                      touched && newClientName.trim() === ""
                        ? "Informe o nome do cliente"
                        : "Cadastro rápido - os demais dados podem ser completados depois."
                    }
                  />

                  <TextField
                    fullWidth
                    label="Telefone (opcional)"
                    value={newClientPhone}
                    onChange={(event) => setNewClientPhone(event.target.value)}
                    helperText=" "
                  />
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Animais */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Animais
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {clientId
                    ? "Selecione um ou mais animais, ou adicione um animal não cadastrado."
                    : "Selecione um cliente para ver os animais disponíveis."}
                </Typography>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {clientAnimals.map((animal) => {
                  const selected = selectedAnimals.includes(animal.id);

                  return (
                    <Box
                      key={animal.id}
                      onClick={() => toggleAnimal(animal.id)}
                      sx={{
                        border: "1px solid",
                        borderColor: selected ? "primary.main" : "divider",
                        borderRadius: 2,
                        p: 1.25,
                        cursor: "pointer",
                        backgroundColor: selected ? "action.selected" : "transparent",
                        transition: "background-color 0.15s ease, border-color 0.15s ease",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Checkbox
                          checked={selected}
                          onChange={() => toggleAnimal(animal.id)}
                          onClick={(event) => event.stopPropagation()}
                        />

                        <Box
                          sx={{
                            width: 40,
                            height: 40,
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

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>

                          <Typography variant="body2" color="text.secondary">
                            {animal.identification} • {formatSpecies(animal.species)} •{" "}
                            {animal.breed}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}

                {clientId !== "" && !isNewClient && clientAnimals.length === 0 && newAnimalNames.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Este cliente ainda não tem animais cadastrados.
                  </Typography>
                )}

                {newAnimalNames.map((name) => (
                  <Box
                    key={name}
                    sx={{
                      border: "1px dashed",
                      borderColor: "primary.main",
                      borderRadius: 2,
                      p: 1.25,
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      backgroundColor: "action.selected",
                    }}
                  >
                    <PetsIcon fontSize="small" color="primary" />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Não cadastrado - será criado com a visita
                      </Typography>
                    </Box>
                    <IconButton size="small" onClick={() => handleRemoveNewAnimal(name)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Stack>

              {clientId !== "" && (
                <Stack direction="row" spacing={1}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Animal não cadastrado (nome)"
                    value={newAnimalName}
                    onChange={(event) => setNewAnimalName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleAddNewAnimal();
                      }
                    }}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAddNewAnimal}
                    disabled={newAnimalName.trim() === ""}
                  >
                    Adicionar
                  </Button>
                </Stack>
              )}

              <Typography variant="body2" color="text.secondary">
                {selectedAnimals.length + newAnimalNames.length}{" "}
                {selectedAnimals.length + newAnimalNames.length === 1
                  ? "animal selecionado"
                  : "animais selecionados"}
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        {/* Data e horário */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Data e horário
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Preenchidos com o momento atual - ajuste se necessário.
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Data"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <TextField
                  fullWidth
                  label="Horário"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Observações */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Observações
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Informações importantes antes do atendimento.
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Observações iniciais"
                multiline
                minRows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Ex.: atendimento preventivo, vacinação, acompanhamento..."
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Resumo */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Resumo da visita
              </Typography>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Cliente
                </Typography>

                <Typography sx={{ fontWeight: 600 }}>
                  {summaryClientName ?? "Nenhum cliente selecionado"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Animais
                </Typography>

                <Typography sx={{ fontWeight: 600 }}>
                  {selectedAnimals.length + newAnimalNames.length > 0
                    ? `${selectedAnimals.length + newAnimalNames.length} selecionado(s)`
                    : "Nenhum animal selecionado"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Agendamento
                </Typography>

                <Typography sx={{ fontWeight: 600 }}>
                  {date} às {time}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Ação principal */}
        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<SaveIcon />}
          onClick={handleCreateVisit}
          disabled={creating}
          sx={{
            minHeight: 54,
            fontSize: "1rem",
            fontWeight: 700,
          }}
        >
          {creating ? "Criando..." : "Criar visita"}
        </Button>

        {touched && !canCreateVisit && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Selecione (ou informe) um cliente e pelo menos um animal para criar a visita.
          </Typography>
        )}

        {quickError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            {quickError}
          </Typography>
        )}

        {createVisit.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível criar a visita. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
