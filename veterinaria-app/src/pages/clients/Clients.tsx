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

import { clientsMock } from "../../mocks/clients";

export default function Clients() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const filteredClients = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) {
      return clientsMock;
    }

    return clientsMock.filter(
      (client) =>
        client.name.toLowerCase().includes(value) ||
        client.responsible.toLowerCase().includes(value) ||
        client.phone.toLowerCase().includes(value) ||
        client.city.toLowerCase().includes(value),
    );
  }, [search]);

  return (
    <Box sx={{ width: "100%" }}>
      {/* Cabeçalho */}
      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            sm: "row",
          },
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
          justifyContent: "space-between",
          gap: 3,
          mb: 3,
        }}
      >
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
          sx={{
            minHeight: {
              xs: 48,
              sm: "auto",
            },
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          Novo cliente
        </Button>
      </Box>

      {/* Busca */}
      <Box sx={{ width: "100%", mb: 3 }}>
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
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
        {filteredClients.map((client) => (
          <Card
            key={client.id}
            sx={{
              cursor: "pointer",
              transition: "transform 0.15s ease, box-shadow 0.15s ease",
              "&:hover": {
                transform: "translateY(-1px)",
                boxShadow: 4,
              },
            }}
            onClick={() => navigate(`/clients/${client.id}`)}
          >
            <CardContent>
              <Stack spacing={1.5}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 2,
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
                        width: 44,
                        height: 44,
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
                    {client.city} - {client.state}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    pt: 1,
                    borderTop: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {client.animalsCount}{" "}
                    {client.animalsCount === 1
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
        ))}

        {filteredClients.length === 0 && (
          <Card>
            <CardContent>
              <Box
                sx={{
                  minHeight: 220,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1,
                  textAlign: "center",
                }}
              >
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
