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
import DeleteIcon from "@mui/icons-material/Delete";
import PetsIcon from "@mui/icons-material/Pets";
import AddIcon from "@mui/icons-material/Add";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Animal } from "../../types/animal";
import { useAnimalQuery, useDeleteAnimalMutation } from "../../hooks/api/useAnimals";
import { useClientsQuery } from "../../hooks/api/useClients";
import { useAnimalVisitsQuery } from "../../hooks/api/useVisits";
import { useAuth } from "../../hooks/useAuth";
import {
  formatDateBR,
  formatSex,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
} from "../../utils/format";
import ConfirmDialog from "../../components/common/ConfirmDialog";

export default function AnimalDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: animal, isLoading } = useAnimalQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando animal...</Typography>
      </Box>
    );
  }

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
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animal não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O animal que você está tentando acessar não existe ou foi
                removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <AnimalDetailsContent key={animal.id} animal={animal} />;
}

function AnimalDetailsContent({ animal }: { animal: Animal }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteAnimal = useDeleteAnimalMutation();
  const { data: clients = [] } = useClientsQuery();
  const owners = clients.filter((client) => animal.ownerIds.includes(client.id));
  const { data: animalVisits = [] } = useAnimalVisitsQuery(animal.id);

  const visits = [...animalVisits].sort((a, b) => (a.date < b.date ? 1 : -1));

  const handleDelete = async () => {
    await deleteAnimal.mutateAsync(animal.id);
    navigate("/animals");
  };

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
                  {[animal.haras, animal.identification].filter(Boolean).join(" · ")}
                </Typography>
              </Box>
            </Box>

            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => navigate(`/animals/${animal.id}/edit`)}
              >
                Editar
              </Button>

              {isAdmin && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Excluir
                </Button>
              )}
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir animal?"
        description={`Tem certeza que deseja excluir "${animal.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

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
            <InfoRow label="Haras" value={animal.haras || "-"} />

            <InfoRow label="Chip" value={animal.chip || "-"} />

            <InfoRow label="Espécie" value={formatSpecies(animal.species)} />

            <InfoRow label="Raça" value={animal.breed || "-"} />

            <InfoRow label="Sexo" value={animal.sex ? formatSex(animal.sex) : "-"} />

            <InfoRow
              label="Nascimento"
              value={animal.birthDate ? formatDateBR(animal.birthDate) : "-"}
            />

            <InfoRow label="Peso" value={animal.weight ? `${animal.weight} kg` : "-"} />

            <InfoRow label="Pelagem / cor" value={animal.color || "-"} />
          </Stack>
        </CardContent>
      </Card>

      {/* Proprietário(s) */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 1,
            }}
          >
            {owners.length > 1 ? "Proprietários" : "Proprietário"}
          </Typography>

          {owners.length > 0 ? (
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {owners.map((owner) => (
                <Button
                  key={owner.id}
                  variant="outlined"
                  size="small"
                  onClick={() => navigate(`/clients/${owner.id}`)}
                >
                  {owner.name}
                </Button>
              ))}
            </Stack>
          ) : (
            <Typography color="text.secondary">
              Nenhum proprietário encontrado.
            </Typography>
          )}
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
                        variant="caption"
                        sx={{
                          color: "text.secondary",
                        }}
                      >
                        {formatDateBR(visit.date)} às {visit.time}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Chip
                        label={getVisitStatusLabel(visit.status)}
                        color={getVisitStatusColor(visit.status)}
                        size="small"
                      />

                      <ChevronRightIcon color="action" fontSize="small" />
                    </Stack>
                  </Box>
                </Box>
              </Box>
            ))}

            {visits.length === 0 && (
              <Typography variant="body2" color="text.secondary">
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
