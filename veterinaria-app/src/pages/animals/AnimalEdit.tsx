import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";

import { findAnimalById } from "../../mocks/animals";

export default function AnimalEdit() {
  const navigate = useNavigate();
  const { id } = useParams();

  const animal = findAnimalById(id);

  const [name, setName] = useState(animal?.name ?? "");
  const [species, setSpecies] = useState(animal?.species ?? "");
  const [breed, setBreed] = useState(animal?.breed ?? "");
  const [sex, setSex] = useState<string>(animal?.sex ?? "");
  const [weight, setWeight] = useState(animal?.weight ?? "");

  if (!animal) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: "auto" }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/animals")} sx={{ mb: 2 }}>
          Animais
        </Button>

        <Card>
          <CardContent>
            <Typography sx={{ py: 3, textAlign: "center" }} color="text.secondary">
              Animal não encontrado.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    // Futuramente:
    // await animalService.update(id, {...})

    console.log("Animal atualizado:", {
      id,
      name,
      species,
      breed,
      sex,
      weight,
    });

    navigate(`/animals/${id}`);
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
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(`/animals/${id}`)}
          >
            Voltar
          </Button>

          <Typography
            variant="h5"
            fontWeight={700}
          >
            Editar animal
          </Typography>
        </Stack>

        <Card>
          <CardContent>
            <Box
              component="form"
              onSubmit={handleSubmit}
            >
              <Stack spacing={2.5}>
                <Typography
                  variant="h6"
                  fontWeight={700}
                >
                  Informações do animal
                </Typography>

                <TextField
                  label="Nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  required
                />

                <TextField
                  label="Espécie"
                  value={species}
                  onChange={(e) => setSpecies(e.target.value)}
                  fullWidth
                  required
                />

                <TextField
                  label="Raça"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  fullWidth
                />

                <TextField
                  label="Sexo"
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  fullWidth
                />

                <TextField
                  label="Peso"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  fullWidth
                />

                <Stack
                  direction={{
                    xs: "column-reverse",
                    sm: "row",
                  }}
                  spacing={2}
                  justifyContent="flex-end"
                  sx={{ pt: 2 }}
                >
                  <Button
                    variant="outlined"
                    onClick={() =>
                      navigate(`/animals/${id}`)
                    }
                  >
                    Cancelar
                  </Button>

                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<SaveIcon />}
                  >
                    Salvar alterações
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
