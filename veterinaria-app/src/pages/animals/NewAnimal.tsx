import {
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

export default function NewAnimal() {
  const navigate = useNavigate();
  const { clientId } = useParams();

  const [name, setName] = useState("");
  const [identification, setIdentification] = useState("");
  const [species, setSpecies] = useState("");
  const [breed, setBreed] = useState("");
  const [sex, setSex] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");
  const [color, setColor] = useState("");
  const [notes, setNotes] = useState("");

  const canSave =
    name.trim() !== "" &&
    identification.trim() !== "" &&
    species !== "";

  const backTarget = clientId ? `/clients/${clientId}` : "/animals";

  function handleSave() {
    const animal = {
      ownerId: clientId,
      name,
      identification,
      species,
      breed,
      sex,
      birthDate,
      weight,
      color,
      notes,
    };

    console.log("Animal cadastrado:", animal);

    // Sem um cliente de origem (cadastro feito a partir de /animals/new),
    // não há para onde voltar além da lista geral de animais.
    navigate(backTarget);
  }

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
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
              }}
            >
              Novo animal
            </Typography>

            <Typography
              sx={{
                color: "text.secondary",
              }}
            >
              Cadastre um novo animal.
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
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Identificação
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Informações básicas para identificação
                  do animal.
                </Typography>
              </Box>

              <TextField
                fullWidth
                required
                label="Nome / identificação"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
              />

              <TextField
                fullWidth
                required
                label="Número de identificação"
                value={identification}
                onChange={(event) =>
                  setIdentification(
                    event.target.value,
                  )
                }
              />

              <TextField
                fullWidth
                required
                select
                label="Espécie"
                value={species}
                onChange={(event) =>
                  setSpecies(event.target.value)
                }
              >
                <MenuItem value="">
                  Selecione
                </MenuItem>

                <MenuItem value="Bovino">
                  Bovino
                </MenuItem>

                <MenuItem value="Equino">
                  Equino
                </MenuItem>

                <MenuItem value="Ovino">
                  Ovino
                </MenuItem>

                <MenuItem value="Caprino">
                  Caprino
                </MenuItem>

                <MenuItem value="Outro">
                  Outro
                </MenuItem>
              </TextField>

              <TextField
                fullWidth
                label="Raça"
                value={breed}
                onChange={(event) =>
                  setBreed(event.target.value)
                }
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Características */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Características
              </Typography>

              <TextField
                fullWidth
                select
                label="Sexo"
                value={sex}
                onChange={(event) =>
                  setSex(event.target.value)
                }
              >
                <MenuItem value="">
                  Selecione
                </MenuItem>

                <MenuItem value="Macho">
                  Macho
                </MenuItem>

                <MenuItem value="Fêmea">
                  Fêmea
                </MenuItem>
              </TextField>

              <TextField
                fullWidth
                type="date"
                label="Data de nascimento"
                value={birthDate}
                onChange={(event) =>
                  setBirthDate(event.target.value)
                }
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
              />

              <TextField
                fullWidth
                type="number"
                label="Peso"
                value={weight}
                onChange={(event) =>
                  setWeight(event.target.value)
                }
              />

              <TextField
                fullWidth
                label="Pelagem / cor"
                value={color}
                onChange={(event) =>
                  setColor(event.target.value)
                }
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Observações */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Observações
              </Typography>

              <TextField
                fullWidth
                multiline
                minRows={4}
                label="Observações"
                value={notes}
                onChange={(event) =>
                  setNotes(event.target.value)
                }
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
          disabled={!canSave}
          onClick={handleSave}
          sx={{
            minHeight: 54,
            fontWeight: 700,
          }}
        >
          Salvar animal
        </Button>
      </Stack>
    </Box>
  );
}
