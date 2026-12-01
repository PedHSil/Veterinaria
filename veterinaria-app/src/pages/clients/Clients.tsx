import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PersonIcon from "@mui/icons-material/Person";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./Clients.css";

import { useClientsQuery } from "../../hooks/api/useClients";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";

export default function Clients() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const { data: clients = [], isLoading, isError } = useClientsQuery();
  const { data: animals = [] } = useAnimalsQuery();

  const filteredClients = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) {
      return clients;
    }

    return clients.filter(
      (client) =>
        client.name.toLowerCase().includes(value) ||
        client.responsible.toLowerCase().includes(value) ||
        client.phone.toLowerCase().includes(value) ||
        client.city.toLowerCase().includes(value),
    );
  }, [search, clients]);

  if (isLoading) {
    return (
      <Box className="clients-page">
        <Typography color="text.secondary">Carregando clientes...</Typography>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box className="clients-page">
        <Typography color="error.main">Não foi possível carregar os clientes.</Typography>
      </Box>
    );
  }

  return (
    <Box className="clients-page">
      {/* Cabeçalho */}
      <Box className="clients-header">
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
            }}
          >
            Clientes
          </Typography>

          <Typography variant="body1" color="text.secondary">
            Gerencie os clientes e responsáveis pelos animais.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/clients/new")}
        >
          Novo cliente
        </Button>
      </Box>

      {/* Busca */}
      <Box className="clients-search">
        <TextField
          fullWidth
          placeholder="Buscar por cliente, responsável ou telefone..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <SearchIcon
                  color="action"
                  sx={{
                    mr: 1,
                  }}
                />
              ),
            },
          }}
        />
      </Box>

      {/* Resultado */}
      <Box className="clients-list" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }, gap: 2, alignItems: "stretch" }}>
        {filteredClients.map((client) => {
          const animalsCount = animals.filter((animal) => animal.ownerIds.includes(client.id)).length;

          return (
            <Card
              key={client.id}
              className="client-card"
              onClick={() => navigate(`/clients/${client.id}`)}
            >
              <CardContent>
                <Stack spacing={1.5}>
                  <Box className="client-card-header">
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                    >
                      <Box className="client-avatar">
                        <PersonIcon />
                      </Box>

                      <Box>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: 700,
                          }}
                        >
                          {client.name}
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{
                            color: "text.secondary",
                          }}
                        >
                          {client.responsible}
                        </Typography>
                      </Box>
                    </Box>

                    <Chip
                      label={client.status === "ATIVO" ? "Ativo" : "Inativo"}
                      color={client.status === "ATIVO" ? "success" : "default"}
                      size="small"
                    />
                  </Box>

                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      {client.phone}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {client.city}
                    </Typography>
                  </Box>

                  <Box className="client-card-footer">
                    <Typography variant="body2" color="text.secondary">
                      {animalsCount}{" "}
                      {animalsCount === 1
                        ? "animal cadastrado"
                        : "animais cadastrados"}
                    </Typography>

                    <Button
                      size="small"
                      endIcon={<ArrowForwardIcon />}
                      onClick={(event) => {
                        event.stopPropagation();

                        navigate(`/clients/${client.id}`);
                      }}
                    >
                      Abrir
                    </Button>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          );
        })}

        {filteredClients.length === 0 && (
          <Card>
            <CardContent>
              <Box className="clients-empty">
                <PersonIcon
                  sx={{
                    fontSize: 48,
                    color: "text.secondary",
                  }}
                />

                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Nenhum cliente encontrado
                </Typography>

                <Typography
                  color="text.secondary"
                  sx={{
                    textAlign: "center",
                  }}
                >
                  Tente buscar por outro cliente ou responsável.
                </Typography>
              </Box>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
}
