import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import PetsIcon from "@mui/icons-material/Pets";
import AddIcon from "@mui/icons-material/Add";
import HistoryIcon from "@mui/icons-material/History";
import EventNoteIcon from "@mui/icons-material/EventNote";


import { useNavigate, useParams } from "react-router-dom";

const mockAnimal = {
  id: "1",
  name: "Bela",
  identification: "BR-001",
  species: "Bovino",
  breed: "Nelore",
  sex: "Fêmea",
  birthDate: "15/03/2022",
  weight: "480 kg",
  color: "Branca",
  owner: "João da Silva",
  ownerId: "1",
};

const mockVisits = [
  {
    id: "1",
    date: "15/08/2026",
    type: "Consulta",
    description: "Avaliação clínica",
    status: "Concluída",
  },
  {
    id: "2",
    date: "02/07/2026",
    type: "Retorno",
    description: "Acompanhamento",
    status: "Concluída",
  },
];

export default function AnimalDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  console.log("Animal:", id);

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      {/* Voltar */}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/animals")}
        sx={{ mb: 2 }}
      >
        Animais
      </Button>

      {/* Cabeçalho */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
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
                  width: 56,
                  height: 56,
                  minWidth: 56,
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
                  {mockAnimal.name}
                </Typography>

                <Typography
                  sx={{
                    color: "text.secondary",
                  }}
                >
                  {mockAnimal.identification}
                </Typography>
              </Box>
            </Box>

            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => console.log("Editar animal")}
            >
              Editar
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Acesso rápido às visitas */}
      <Button
        fullWidth
        variant="contained"
        size="large"
        startIcon={<HistoryIcon />}
        onClick={() => navigate(`/animals/${mockAnimal.id}/visits`)}
        sx={{
          mb: 2,
          minHeight: 56,
          fontWeight: 700,
        }}
      >
        Ver visitas do animal
      </Button>

      {/* Informações */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 2,
            }}
          >
            Informações do animal
          </Typography>

          <Stack spacing={1.5}>
            <InfoRow label="Espécie" value={mockAnimal.species} />

            <InfoRow label="Raça" value={mockAnimal.breed} />

            <InfoRow label="Sexo" value={mockAnimal.sex} />

            <InfoRow label="Nascimento" value={mockAnimal.birthDate} />

            <InfoRow label="Peso" value={mockAnimal.weight} />

            <InfoRow label="Pelagem / cor" value={mockAnimal.color} />
          </Stack>
        </CardContent>
      </Card>

      {/* Proprietário */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 1,
            }}
          >
            Proprietário
          </Typography>

          <Button
            sx={{ px: 0 }}
            onClick={() => navigate(`/clients/${mockAnimal.ownerId}`)}
          >
            {mockAnimal.owner}
          </Button>
        </CardContent>
      </Card>

      {/* Visitas recentes */}
      <Card>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Visitas recentes
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Histórico de atendimentos.
              </Typography>
            </Box>

            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => navigate(`/animals/${mockAnimal.id}/visits/new`)}
            >
              Nova visita
            </Button>
          </Box>

          <Stack spacing={0}>
            {mockVisits.map((visit, index) => (
              <Box key={visit.id}>
                {index > 0 && <Divider />}

                <Box
                  sx={{
                    py: 2,
                    cursor: "pointer",
                  }}
                  onClick={() => navigate(`/visits/${visit.id}`)}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography
                        sx={{
                          fontWeight: 700,
                        }}
                      >
                        {visit.type}
                      </Typography>

                      <Typography
                        variant="body2"
                        sx={{
                          color: "text.secondary",
                        }}
                      >
                        {visit.description}
                      </Typography>

                      <Typography
                        variant="caption"
                        sx={{
                          color: "text.secondary",
                        }}
                      >
                        {visit.date}
                      </Typography>
                    </Box>

                    <Chip label={visit.status} size="small" />
                  </Box>
                </Box>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 2,
      }}
    >
      <Typography color="text.secondary">{label}</Typography>

      <Typography
        sx={{
          fontWeight: 600,
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
