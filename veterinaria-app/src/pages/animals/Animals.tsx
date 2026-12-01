import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import PetsIcon from "@mui/icons-material/Pets";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useClientsQuery } from "../../hooks/api/useClients";
import { formatSpecies } from "../../utils/format";

export default function Animals() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const { data: animals = [], isLoading, isError } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();

  const animalsWithOwner = useMemo(
    () =>
      animals.map((animal) => {
        const ownerNames = clients
          .filter((client) => animal.ownerIds.includes(client.id))
          .map((client) => client.name);

        return {
          animal,
          ownerName: ownerNames.length > 0 ? ownerNames.join(", ") : "Proprietário desconhecido",
        };
      }),
    [animals, clients],
  );

  const filteredAnimals = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) {
      return animalsWithOwner;
    }

    return animalsWithOwner.filter(
      ({ animal, ownerName }) =>
        animal.name.toLowerCase().includes(term) ||
        animal.identification.toLowerCase().includes(term) ||
        ownerName.toLowerCase().includes(term),
    );
  }, [animalsWithOwner, search]);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando animais...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="error.main">Não foi possível carregar os animais.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      {/* Cabeçalho */}
      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            sm: "row",
          },
          gap: 2,
          justifyContent: "space-between",
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
          mb: 3,
        }}
      >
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
              Animais
            </Typography>

            <Typography
              sx={{
                color: "text.secondary",
              }}
            >
              Consulte e gerencie os animais cadastrados.
            </Typography>
          </Box>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/animals/new")}
          sx={{
            minHeight: 46,
            fontWeight: 700,
          }}
        >
          Novo animal
        </Button>
      </Box>

      {/* Busca */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, identificação ou proprietário..."
            slotProps={{
              input: {
                startAdornment: (
                  <SearchIcon
                    sx={{
                      mr: 1,
                      color: "text.secondary",
                    }}
                  />
                ),
              },
            }}
          />
        </CardContent>
      </Card>

      {/* Lista */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        {filteredAnimals.map(({ animal, ownerName }) => (
          <Card
            key={animal.id}
            sx={{
              cursor: "pointer",
              transition: "0.2s",
              "&:hover": {
                boxShadow: 4,
              },
            }}
            onClick={() => navigate(`/animals/${animal.id}`)}
          >
            <CardContent>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    minWidth: 44,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "action.hover",
                  }}
                >
                  <PetsIcon />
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
                    noWrap
                  >
                    {animal.name}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                    }}
                    noWrap
                  >
                    {animal.identification}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                    }}
                    noWrap
                  >
                    {ownerName}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 0.5,
                  }}
                >
                  <Chip label={formatSpecies(animal.species)} size="small" />

                  <Typography
                    variant="caption"
                    sx={{
                      color: "text.secondary",
                    }}
                  >
                    {animal.breed}
                  </Typography>
                </Box>

                <Button
                  size="small"
                  startIcon={<VisibilityIcon />}
                  onClick={(event) => {
                    event.stopPropagation();
                    navigate(`/animals/${animal.id}`);
                  }}
                >
                  Ver
                </Button>
              </Box>
            </CardContent>
          </Card>
        ))}

        {filteredAnimals.length === 0 && (
          <Card>
            <CardContent>
              <Typography
                sx={{
                  py: 3,
                  textAlign: "center",
                  color: "text.secondary",
                }}
              >
                Nenhum animal encontrado.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
}
