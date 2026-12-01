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
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import AddIcon from "@mui/icons-material/Add";
import PetsIcon from "@mui/icons-material/Pets";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PersonIcon from "@mui/icons-material/Person";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Client } from "../../types/client";
import {
  useClientQuery,
  useDeleteClientMutation,
  useUpdateClientMutation,
} from "../../hooks/api/useClients";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useVisitsQuery } from "../../hooks/api/useVisits";
import {
  formatClientType,
  formatCurrency,
  formatDateBR,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
} from "../../utils/format";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { useAuth } from "../../hooks/useAuth";

export default function ClientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: client, isLoading } = useClientQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando cliente...</Typography>
      </Box>
    );
  }

  if (!client) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/clients")}
          sx={{ mb: 2 }}
        >
          Voltar para clientes
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Cliente não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O cliente que você está tentando acessar não existe ou foi
                removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <ClientDetailsContent key={client.id} client={client} />;
}

function ClientDetailsContent({ client }: { client: Client }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteClient = useDeleteClientMutation();
  const updateClient = useUpdateClientMutation();
  const { data: animals = [] } = useAnimalsQuery(client.id);
  const { data: visits = [] } = useVisitsQuery(client.id);

  const handleNewVisit = () => {
    navigate("/visits/new");
  };

  const handleEdit = () => {
    navigate(`/clients/${client.id}/edit`);
  };

  const handleAddAnimal = () => {
    navigate(`/clients/${client.id}/animals/new`);
  };

  const handleDelete = async () => {
    await deleteClient.mutateAsync(client.id);
    navigate("/clients");
  };

  const handleToggleStatus = async () => {
    const newStatus = client.status === "ATIVO" ? "INATIVO" : "ATIVO";
    // O erro aparece junto dos botoes (updateClient.isError).
    await updateClient.mutateAsync({ id: client.id, input: { status: newStatus } }).catch(() => undefined);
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
              color={client.status === "ATIVO" ? "warning" : "success"}
              startIcon={<PowerSettingsNewIcon />}
              onClick={handleToggleStatus}
              disabled={updateClient.isPending}
            >
              {client.status === "ATIVO" ? "Desativar" : "Ativar"}
            </Button>

            {updateClient.isError && (
              <Typography variant="body2" sx={{ color: "error.main", alignSelf: "center" }}>
                {updateClient.error instanceof Error ? updateClient.error.message : "Não foi possível atualizar o cliente."}
              </Typography>
            )}

            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={handleEdit}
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

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir cliente?"
        description={`Tem certeza que deseja excluir "${client.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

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

              <Typography variant="body2" color="text.secondary">
                {client.status === "ATIVO"
                  ? Number(client.monthlyFee) > 0
                    ? `Cliente ativo. Mensalidade de ${formatCurrency(client.monthlyFee)} lançada todo dia 5.`
                    : "Cliente ativo. Sem mensalidade configurada."
                  : "Cliente inativo. Não entra na geração de mensalidade."}
              </Typography>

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

                <InfoItem label="Tipo" value={formatClientType(client.type)} />

                <InfoItem label="Documento" value={client.document} />

                <InfoItem label="E-mail" value={client.email} />

                <InfoItem
                  label="Mensalidade"
                  value={Number(client.monthlyFee) > 0 ? formatCurrency(client.monthlyFee) : "Não configurada"}
                />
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
                  onClick={handleAddAnimal}
                >
                  Adicionar
                </Button>
              </Box>

              <Divider />

              <Stack spacing={1}>
                {animals.map((animal) => (
                  <Box
                    key={animal.id}
                    onClick={() => navigate(`/animals/${animal.id}`)}
                    sx={{
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 1.5,
                      cursor: "pointer",
                      "&:hover": {
                        backgroundColor: "action.hover",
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
                          {animal.identification} •{" "}
                          {formatSpecies(animal.species)} • {animal.breed}
                        </Typography>
                      </Box>

                      <Chip
                        label={animal.status === "ATIVO" ? "Ativo" : "Inativo"}
                        color={
                          animal.status === "ATIVO" ? "success" : "default"
                        }
                        size="small"
                      />

                      <ChevronRightIcon color="action" fontSize="small" />
                    </Box>
                  </Box>
                ))}

                {animals.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Nenhum animal cadastrado para este cliente ainda.
                  </Typography>
                )}
              </Stack>

              <Typography variant="body2" color="text.secondary">
                {animals.length}{" "}
                {animals.length === 1
                  ? "animal cadastrado"
                  : "animais cadastrados"}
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
                {visits.map((visit) => (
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
                          {formatDateBR(visit.date)} às {visit.time}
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
                          {visit.animalIds.length}{" "}
                          {visit.animalIds.length === 1 ? "animal" : "animais"}
                        </Typography>

                        <Chip
                          label={getVisitStatusLabel(visit.status)}
                          size="small"
                          color={getVisitStatusColor(visit.status)}
                        />

                        <ChevronRightIcon color="action" fontSize="small" />
                      </Box>
                    </Box>
                  </Box>
                ))}

                {visits.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Nenhuma visita registrada para este cliente ainda.
                  </Typography>
                )}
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
