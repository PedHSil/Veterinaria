import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { findVisitById } from "../../mocks/visits";
import { findAnimalById } from "../../mocks/animals";
import { findClientById } from "../../mocks/clients";
import type { VisitStatus } from "../../types/visit";

interface AnimalAttendance {
  complaint: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
}

const emptyAttendance: AnimalAttendance = {
  complaint: "",
  observations: "",
  diagnosis: "",
  procedures: "",
  recommendations: "",
};

function formatVisitStatus(status: VisitStatus) {
  switch (status) {
    case "AGENDADA":
      return "Agendada";

    case "ABERTA":
      return "Em atendimento";

    case "FINALIZADA":
      return "Finalizada";

    case "CANCELADA":
      return "Cancelada";

    default:
      return status;
  }
}

function getVisitStatusColor(
  status: VisitStatus,
): "success" | "warning" | "info" | "default" {
  switch (status) {
    case "AGENDADA":
      return "warning";

    case "ABERTA":
      return "success";

    case "FINALIZADA":
      return "info";

    case "CANCELADA":
      return "default";

    default:
      return "default";
  }
}

export default function VisitDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const visit = findVisitById(id);
  const client = visit ? findClientById(visit.clientId) : undefined;
  const visitAnimals = visit
    ? visit.animalIds
        .map((animalId) => findAnimalById(animalId))
        .filter((animal): animal is NonNullable<typeof animal> => Boolean(animal))
    : [];

  const [selectedAnimalId, setSelectedAnimalId] = useState<string | undefined>(
    visitAnimals[0]?.id,
  );

  const [attendance, setAttendance] =
    useState<AnimalAttendance>(emptyAttendance);

  const [saved, setSaved] = useState(false);

  if (!visit) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/visits")}
          sx={{ mb: 2 }}
        >
          Voltar para visitas
        </Button>

        <Card>
          <CardContent>
            <Typography sx={{ py: 3, textAlign: "center" }} color="text.secondary">
              Visita não encontrada.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  const selectedAnimal = visitAnimals.find(
    (animal) => animal.id === selectedAnimalId,
  );

  const handleChange = (field: keyof AnimalAttendance, value: string) => {
    setAttendance((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  };

  const handleSelectAnimal = (animalId: string) => {
    setSelectedAnimalId(animalId);
    setAttendance(emptyAttendance);
    setSaved(false);
  };

  const handleSave = () => {
    /*
     * Por enquanto os dados ficam somente no front.
     * Depois vamos enviar este objeto para a API.
     */

    console.log("Atendimento salvo:", {
      visitId: id,
      animalId: selectedAnimalId,
      animal: selectedAnimal,
      attendance,
    });

    setSaved(true);
  };

  return (
    <Box
      sx={{
        width: "100%",
        pb: {
          xs: 3,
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

        <Box
          sx={{
            display: "flex",
            flexDirection: {
              xs: "column",
              sm: "row",
            },
            gap: 1,
            alignItems: {
              xs: "flex-start",
              sm: "center",
            },
          }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
            }}
          >
            Atendimento
          </Typography>

          <Chip label={`Visita #${visit.id}`} size="small" color="primary" />
        </Box>

        <Typography
          color="text.secondary"
          sx={{
            mt: 0.5,
          }}
        >
          Registre o atendimento realizado durante a visita.
        </Typography>
      </Box>

      {/* Informações da visita */}
      <Card
        sx={{
          mb: 2,
        }}
      >
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="overline" color="text.secondary">
              Cliente
            </Typography>

            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
              }}
            >
              {visit.clientName}
            </Typography>

            <Typography color="text.secondary">
              Responsável: {client?.responsible ?? "—"}
            </Typography>

            <Divider
              sx={{
                my: 1,
              }}
            />

            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              spacing={{
                xs: 0.5,
                sm: 3,
              }}
              alignItems={{
                xs: "flex-start",
                sm: "center",
              }}
            >
              <Typography variant="body2">
                <strong>Data:</strong> {visit.date}
              </Typography>

              <Typography variant="body2">
                <strong>Horário:</strong> {visit.time}
              </Typography>

              <Chip
                label={formatVisitStatus(visit.status)}
                color={getVisitStatusColor(visit.status)}
                size="small"
              />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Animais da visita */}
      <Card
        sx={{
          mb: 2,
        }}
      >
        <CardContent>
          <Stack spacing={2}>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Animais da visita
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Selecione o animal que será atendido.
              </Typography>
            </Box>

            <Stack spacing={1}>
              {visitAnimals.map((animal) => {
                const isSelected = animal.id === selectedAnimalId;

                return (
                  <Box
                    key={animal.id}
                    onClick={() => handleSelectAnimal(animal.id)}
                    sx={{
                      border: "1px solid",
                      borderColor: isSelected ? "primary.main" : "divider",
                      borderRadius: 2,
                      p: 1.5,
                      cursor: "pointer",
                      backgroundColor: isSelected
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
                        gap: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: isSelected
                            ? "primary.main"
                            : "action.hover",
                          color: isSelected
                            ? "primary.contrastText"
                            : "text.secondary",
                          flexShrink: 0,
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
                        >
                          {animal.name}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.identification} • {animal.species}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.breed} • {animal.sex}
                        </Typography>
                      </Box>

                      {isSelected && <CheckCircleIcon color="primary" />}
                    </Box>
                  </Box>
                );
              })}

              {visitAnimals.length === 0 && (
                <Typography sx={{ py: 1 }} color="text.secondary">
                  Nenhum animal vinculado a esta visita.
                </Typography>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Atendimento do animal */}
      {selectedAnimal && (
        <Card>
          <CardContent>
            <Stack spacing={3}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Atendimento
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {selectedAnimal.name} • {selectedAnimal.identification}
                </Typography>
              </Box>

              <Divider />

              {/* Queixa */}
              <TextField
                fullWidth
                label="Queixa / motivo da visita"
                multiline
                minRows={3}
                value={attendance.complaint}
                onChange={(event) =>
                  handleChange("complaint", event.target.value)
                }
                placeholder="Descreva o motivo do atendimento..."
              />

              {/* Observações */}
              <TextField
                fullWidth
                label="Observações"
                multiline
                minRows={4}
                value={attendance.observations}
                onChange={(event) =>
                  handleChange("observations", event.target.value)
                }
                placeholder="Registre as observações realizadas durante o atendimento..."
              />

              {/* Diagnóstico */}
              <TextField
                fullWidth
                label="Diagnóstico"
                multiline
                minRows={3}
                value={attendance.diagnosis}
                onChange={(event) =>
                  handleChange("diagnosis", event.target.value)
                }
                placeholder="Informe o diagnóstico..."
              />

              {/* Procedimentos */}
              <TextField
                fullWidth
                label="Procedimentos realizados"
                multiline
                minRows={3}
                value={attendance.procedures}
                onChange={(event) =>
                  handleChange("procedures", event.target.value)
                }
                placeholder="Informe os procedimentos realizados..."
              />

              {/* Recomendações */}
              <TextField
                fullWidth
                label="Recomendações"
                multiline
                minRows={3}
                value={attendance.recommendations}
                onChange={(event) =>
                  handleChange("recommendations", event.target.value)
                }
                placeholder="Informe as recomendações para o cliente..."
              />

              {/* Salvar */}
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<SaveIcon />}
                onClick={handleSave}
                sx={{
                  minHeight: 52,
                }}
              >
                Salvar atendimento
              </Button>

              {saved && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    backgroundColor: "success.light",
                    color: "success.dark",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                    }}
                  >
                    Atendimento salvo localmente.
                  </Typography>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
