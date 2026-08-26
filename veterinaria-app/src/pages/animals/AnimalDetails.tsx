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

import { useNavigate, useParams } from "react-router-dom";

import { findAnimalById } from "../../mocks/animals";
import { findVisitsByAnimalId } from "../../mocks/visits";

export default function AnimalDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const animal = findAnimalById(id);
  const visits = findVisitsByAnimalId(id);

  if (!animal) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/animals")}
          sx={{ mb: 2 }}
        >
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
                  {animal.name}
                </Typography>

                <Typography
                  sx={{
                    color: "text.secondary",
                  }}
                >
                  {animal.identification}
                </Typography>
              </Box>
            </Box>

            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/animals/${animal.id}/edit`)}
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
        onClick={() => navigate("/visits")}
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
            <InfoRow label="Espécie" value={animal.species} />

            <InfoRow label="Raça" value={animal.breed} />

            <InfoRow label="Sexo" value={animal.sex} />

            <InfoRow label="Nascimento" value={animal.birthDate ?? "—"} />

            <InfoRow label="Peso" value={animal.weight ?? "—"} />

            <InfoRow label="Pelagem / cor" value={animal.color ?? "—"} />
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
            onClick={() => navigate(`/clients/${animal.ownerId}`)}
          >
            {animal.ownerName}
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
              onClick={() => navigate("/visits/new")}
            >
              Nova visita
            </Button>
          </Box>

          <Stack spacing={0}>
            {visits.map((visit, index) => (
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
                        {visit.clientName}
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

            {visits.length === 0 && (
              <Typography sx={{ py: 2 }} color="text.secondary">
                Nenhuma visita registrada para este animal ainda.
              </Typography>
            )}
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
