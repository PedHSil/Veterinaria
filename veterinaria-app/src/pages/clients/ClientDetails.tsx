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
import AddIcon from "@mui/icons-material/Add";
import PetsIcon from "@mui/icons-material/Pets";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PersonIcon from "@mui/icons-material/Person";

import { useNavigate, useParams } from "react-router-dom";

interface Client {
  id: number;
  name: string;
  responsible: string;
  phone: string;
  email: string;
  document: string;
  type: string;
  city: string;
  state: string;
  address: string;
  status: "ATIVO" | "INATIVO";
  animals: number;
}

interface Animal {
  id: number;
  name: string;
  identification: string;
  species: string;
  breed: string;
  status: "ATIVO" | "INATIVO";
}

interface Visit {
  id: number;
  date: string;
  time: string;
  type: string;
  animals: number;
  status: "AGENDADA" | "REALIZADA" | "CANCELADA";
}

const clientsMock: Client[] = [
  {
    id: 1,
    name: "Fazenda Boa Vista",
    responsible: "João da Silva",
    phone: "(19) 99999-9999",
    email: "joao@boavista.com",
    document: "00.000.000/0001-00",
    type: "Propriedade Rural",
    city: "Campinas",
    state: "SP",
    address: "Estrada Boa Vista, km 12",
    status: "ATIVO",
    animals: 3,
  },
  {
    id: 2,
    name: "Haras Primavera",
    responsible: "Maria Oliveira",
    phone: "(19) 98888-8888",
    email: "maria@primavera.com",
    document: "000.000.000-00",
    type: "Pessoa Física",
    city: "Valinhos",
    state: "SP",
    address: "Estrada Primavera, 250",
    status: "ATIVO",
    animals: 5,
  },
];

const animalsMock: Animal[] = [
  {
    id: 1,
    name: "Animal 01",
    identification: "BR-001",
    species: "Bovino",
    breed: "Nelore",
    status: "ATIVO",
  },
  {
    id: 2,
    name: "Animal 02",
    identification: "BR-002",
    species: "Bovino",
    breed: "Nelore",
    status: "ATIVO",
  },
  {
    id: 3,
    name: "Animal 03",
    identification: "BR-003",
    species: "Bovino",
    breed: "Angus",
    status: "ATIVO",
  },
];

const visitsMock: Visit[] = [
  {
    id: 1,
    date: "17/08/2026",
    time: "09:00",
    type: "Atendimento",
    animals: 2,
    status: "AGENDADA",
  },
  {
    id: 2,
    date: "10/08/2026",
    time: "14:00",
    type: "Preventivo",
    animals: 1,
    status: "REALIZADA",
  },
];

export default function ClientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const clientId = Number(id);

  const client =
    clientsMock.find((item) => item.id === clientId) ?? clientsMock[0];

  const handleNewVisit = () => {
    navigate("/visits/new");
  };

  const handleEdit = () => {
    navigate(`/clients/${client.id}/edit`);
  };

  return (
    <Box
      sx={{
        width: "100%",
        pb: 4,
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
          onClick={() => navigate("/clients")}
          sx={{
            mb: 1,
          }}
        >
          Voltar para clientes
        </Button>

        <Box
          sx={{
            display: "flex",
            flexDirection: {
              xs: "column",
              sm: "row",
            },
            justifyContent: "space-between",
            alignItems: {
              xs: "stretch",
              sm: "center",
            },
            gap: 2,
          }}
        >
          <Box>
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
                <PersonIcon />
              </Box>

              <Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  {client.name}
                </Typography>

                <Typography
                  sx={{
                    color: "text.secondary",
                  }}
                >
                  {client.responsible}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box
            sx={{
              display: "flex",
              flexDirection: {
                xs: "column",
                sm: "row",
              },
              gap: 1,
            }}
          >
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={handleEdit}
            >
              Editar
            </Button>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleNewVisit}
            >
              Nova visita
            </Button>
          </Box>
        </Box>
      </Box>

      <Stack spacing={2}>
        {/* Dados do cliente */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    Dados do cliente
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                    }}
                  >
                    Informações cadastrais.
                  </Typography>
                </Box>

                <Chip
                  label={client.status === "ATIVO" ? "Ativo" : "Inativo"}
                  color={client.status === "ATIVO" ? "success" : "default"}
                  size="small"
                />
              </Box>

              <Divider />

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "1fr 1fr",
                  },
                  gap: 2,
                }}
              >
                <InfoItem label="Responsável" value={client.responsible} />

                <InfoItem label="Tipo" value={client.type} />

                <InfoItem label="Documento" value={client.document} />

                <InfoItem label="E-mail" value={client.email} />
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Contato e localização */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                }}
              >
                Contato e localização
              </Typography>

              <Stack spacing={1.5}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <PhoneIcon fontSize="small" color="action" />

                  <Typography>{client.phone}</Typography>
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <LocationOnIcon fontSize="small" color="action" />

                  <Box>
                    <Typography>{client.address}</Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary",
                      }}
                    >
                      {client.city} - {client.state}
                    </Typography>
                  </Box>
                </Box>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Animais */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    Animais
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                    }}
                  >
                    Animais vinculados ao cliente.
                  </Typography>
                </Box>

                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => console.log("Adicionar animal ao cliente")}
                >
                  Adicionar
                </Button>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {animalsMock.map((animal) => (
                  <Box
                    key={animal.id}
                    sx={{
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 1.5,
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
                          backgroundColor: "action.hover",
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

                        <Typography
                          variant="body2"
                          sx={{
                            color: "text.secondary",
                          }}
                        >
                          {animal.identification} • {animal.species} •{" "}
                          {animal.breed}
                        </Typography>
                      </Box>

                      <Chip
                        label={animal.status === "ATIVO" ? "Ativo" : "Inativo"}
                        color={
                          animal.status === "ATIVO" ? "success" : "default"
                        }
                        size="small"
                      />
                    </Box>
                  </Box>
                ))}
              </Stack>

              <Typography variant="body2" color="text.secondary">
                {animalsMock.length} animais cadastrados
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        {/* Histórico de visitas */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    Histórico de visitas
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                    }}
                  >
                    Atendimentos relacionados ao cliente.
                  </Typography>
                </Box>

                <CalendarMonthIcon color="action" />
              </Box>

              <Divider />

              <Stack spacing={1}>
                {visitsMock.map((visit) => (
                  <Box
                    key={visit.id}
                    onClick={() => navigate(`/visits/${visit.id}`)}
                    sx={{
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 1.5,
                      cursor: "pointer",
                      transition: "background-color 0.15s ease",
                      "&:hover": {
                        backgroundColor: "action.hover",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: {
                          xs: "column",
                          sm: "row",
                        },
                        justifyContent: "space-between",
                        gap: 1,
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
                          {visit.date} às {visit.time}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            color: "text.secondary",
                          }}
                        >
                          {visit.animals}{" "}
                          {visit.animals === 1 ? "animal" : "animais"}
                        </Typography>

                        <Chip
                          label={formatVisitStatus(visit.status)}
                          size="small"
                          color={getVisitStatusColor(visit.status)}
                        />
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Ação mobile */}
        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<AddIcon />}
          onClick={handleNewVisit}
          sx={{
            minHeight: 54,
            fontWeight: 700,
            display: {
              xs: "flex",
              sm: "none",
            },
          }}
        >
          Nova visita
        </Button>
      </Stack>
    </Box>
  );
}

interface InfoItemProps {
  label: string;
  value: string;
}

function InfoItem({ label, value }: InfoItemProps) {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>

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

function formatVisitStatus(status: Visit["status"]) {
  switch (status) {
    case "AGENDADA":
      return "Agendada";

    case "REALIZADA":
      return "Realizada";

    case "CANCELADA":
      return "Cancelada";

    default:
      return status;
  }
}

function getVisitStatusColor(
  status: Visit["status"],
): "success" | "warning" | "default" {
  switch (status) {
    case "AGENDADA":
      return "warning";

    case "REALIZADA":
      return "success";

    case "CANCELADA":
      return "default";

    default:
      return "default";
  }
}
