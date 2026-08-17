import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

interface Animal {
  id: number;
  name: string;
  identification: string;
  species: string;
  breed: string;
}

const animalsMock: Animal[] = [
  {
    id: 1,
    name: "Animal 01",
    identification: "BR-001",
    species: "Bovino",
    breed: "Nelore",
  },
  {
    id: 2,
    name: "Animal 02",
    identification: "BR-002",
    species: "Bovino",
    breed: "Nelore",
  },
  {
    id: 3,
    name: "Animal 03",
    identification: "BR-003",
    species: "Bovino",
    breed: "Angus",
  },
  {
    id: 4,
    name: "Animal 04",
    identification: "BR-004",
    species: "Bovino",
    breed: "Hereford",
  },
];

export default function NewVisit() {
  const navigate = useNavigate();

  const [client, setClient] = useState("");
  const [selectedAnimals, setSelectedAnimals] = useState<number[]>([]);
  const [date, setDate] = useState("2026-08-17");
  const [time, setTime] = useState("09:00");
  const [notes, setNotes] = useState("");

  const toggleAnimal = (animalId: number) => {
    setSelectedAnimals((current) => {
      if (current.includes(animalId)) {
        return current.filter((id) => id !== animalId);
      }

      return [...current, animalId];
    });
  };

  const handleCreateVisit = () => {
    /*
     * Por enquanto não existe integração com API.
     * Estamos apenas simulando a criação da visita.
     */

    const visit = {
      client,
      animals: selectedAnimals,
      date,
      time,
      notes,
    };

    console.log("Nova visita:", visit);

    /*
     * Depois da integração com o backend,
     * vamos receber o ID real da visita.
     *
     * Por enquanto usamos o ID 1.
     */

    navigate("/visits/1");
  };

  const canCreateVisit = client !== "" && selectedAnimals.length > 0;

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
      <Box
        sx={{
          mb: 3,
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/visits")}
          sx={{
            mb: 1,
          }}
        >
          Voltar para visitas
        </Button>

        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
          }}
        >
          Nova visita
        </Typography>

        <Typography
          color="text.secondary"
          sx={{
            mt: 0.5,
          }}
        >
          Crie uma visita e selecione os animais que serão atendidos.
        </Typography>
      </Box>

      <Stack spacing={2}>
        {/* Cliente */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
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
                value={client}
                onChange={(event) => setClient(event.target.value)}
              >
                <MenuItem value="">Selecione o cliente</MenuItem>

                <MenuItem value="fazenda-boa-vista">Fazenda Boa Vista</MenuItem>

                <MenuItem value="haras-primavera">Haras Primavera</MenuItem>

                <MenuItem value="sitio-sao-jose">Sítio São José</MenuItem>
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        {/* Animais */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Animais
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Selecione um ou mais animais para esta visita.
                </Typography>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {animalsMock.map((animal) => {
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
                        backgroundColor: selected
                          ? "action.selected"
                          : "transparent",
                        transition:
                          "background-color 0.15s ease, border-color 0.15s ease",
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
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
                            backgroundColor: selected
                              ? "primary.main"
                              : "action.hover",
                            color: selected
                              ? "primary.contrastText"
                              : "text.secondary",
                            flexShrink: 0,
                          }}
                        >
                          <PetsIcon fontSize="small" />
                        </Box>

                        <Box
                          sx={{
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <Typography
                            sx={{
                              fontWeight: 700,
                            }}
                          >
                            {animal.name}
                          </Typography>

                          <Typography variant="body2" color="text.secondary">
                            {animal.identification} • {animal.species} •{" "}
                            {animal.breed}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>

              <Typography variant="body2" color="text.secondary">
                {selectedAnimals.length}{" "}
                {selectedAnimals.length === 1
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
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Agendamento
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Defina quando a visita será realizada.
                </Typography>
              </Box>

              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                spacing={2}
              >
                <TextField
                  fullWidth
                  label="Data"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  slotProps={{
                    inputLabel: {
                      shrink: true,
                    },
                  }}
                />

                <TextField
                  fullWidth
                  label="Horário"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  slotProps={{
                    inputLabel: {
                      shrink: true,
                    },
                  }}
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
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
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
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Resumo da visita
              </Typography>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Cliente
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 600,
                  }}
                >
                  {client
                    ? client === "fazenda-boa-vista"
                      ? "Fazenda Boa Vista"
                      : client === "haras-primavera"
                        ? "Haras Primavera"
                        : "Sítio São José"
                    : "Nenhum cliente selecionado"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Animais
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 600,
                  }}
                >
                  {selectedAnimals.length > 0
                    ? `${selectedAnimals.length} selecionado(s)`
                    : "Nenhum animal selecionado"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Agendamento
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 600,
                  }}
                >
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
          disabled={!canCreateVisit}
          onClick={handleCreateVisit}
          sx={{
            minHeight: 54,
            fontSize: "1rem",
            fontWeight: 700,
          }}
        >
          Criar visita
        </Button>

        {!canCreateVisit && (
          <Typography
            variant="body2"
            sx={{
              color: "text.secondary",
              textAlign: "center",
            }}
          >
            Selecione um cliente e pelo menos um animal para criar a visita.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
