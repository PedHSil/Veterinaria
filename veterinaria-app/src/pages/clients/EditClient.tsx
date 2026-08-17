import {
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";

import { useState } from "react";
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
  notes: string;
}

const clientsMock: Client[] = [
  {
    id: 1,
    name: "Fazenda Boa Vista",
    responsible: "João da Silva",
    phone: "(19) 99999-9999",
    email: "joao@boavista.com",
    document: "00.000.000/0001-00",
    type: "PROPRIEDADE_RURAL",
    city: "Campinas",
    state: "SP",
    address: "Estrada Boa Vista, km 12",
    notes: "",
  },
  {
    id: 2,
    name: "Haras Primavera",
    responsible: "Maria Oliveira",
    phone: "(19) 98888-8888",
    email: "maria@primavera.com",
    document: "000.000.000-00",
    type: "PESSOA_FISICA",
    city: "Valinhos",
    state: "SP",
    address: "Estrada Primavera, 250",
    notes: "",
  },
];

export default function EditClient() {
  const navigate = useNavigate();
  const { id } = useParams();

  const clientId = Number(id);

  const client =
    clientsMock.find((item) => item.id === clientId) ?? clientsMock[0];

  const [name, setName] = useState(client.name);
  const [responsible, setResponsible] = useState(client.responsible);
  const [phone, setPhone] = useState(client.phone);
  const [email, setEmail] = useState(client.email);
  const [document, setDocument] = useState(client.document);
  const [type, setType] = useState(client.type);
  const [city, setCity] = useState(client.city);
  const [state, setState] = useState(client.state);
  const [address, setAddress] = useState(client.address);
  const [notes, setNotes] = useState(client.notes);

  const canSave =
    name.trim() !== "" && responsible.trim() !== "" && phone.trim() !== "";

  const handleSave = () => {
    const updatedClient = {
      id: client.id,
      name,
      responsible,
      phone,
      email,
      document,
      type,
      city,
      state,
      address,
      notes,
    };

    /*
     * Por enquanto não existe API.
     * Estamos apenas simulando a alteração.
     */

    console.log("Cliente atualizado:", updatedClient);

    navigate(`/clients/${client.id}`);
  };

  return (
    <Box
      sx={{
        width: "100%",
        pb: 4,
      }}
    >
      {/* Cabeçalho */}
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/clients/${client.id}`)}
          sx={{ mb: 1 }}
        >
          Voltar para cliente
        </Button>

        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
          }}
        >
          Editar cliente
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Atualize os dados de {client.name}.
        </Typography>
      </Box>

      <Stack spacing={2}>
        {/* Dados principais */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Dados principais
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Informações básicas do cliente.
                </Typography>
              </Box>

              <TextField
                fullWidth
                required
                label="Nome / Propriedade"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />

              <TextField
                fullWidth
                required
                label="Responsável"
                value={responsible}
                onChange={(event) => setResponsible(event.target.value)}
              />

              <TextField
                fullWidth
                label="Tipo de cliente"
                select
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <MenuItem value="PESSOA_FISICA">Pessoa Física</MenuItem>

                <MenuItem value="PESSOA_JURIDICA">Pessoa Jurídica</MenuItem>

                <MenuItem value="PROPRIEDADE_RURAL">Propriedade Rural</MenuItem>
              </TextField>

              <TextField
                fullWidth
                label="CPF / CNPJ"
                value={document}
                onChange={(event) => setDocument(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Contato */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Contato
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Formas de contato com o cliente.
                </Typography>
              </Box>

              <TextField
                fullWidth
                required
                label="Telefone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />

              <TextField
                fullWidth
                label="E-mail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Localização */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Localização
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Local onde o cliente ou propriedade está localizado.
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Endereço"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />

              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                spacing={2}
              >
                <TextField
                  fullWidth
                  label="Cidade"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="Estado"
                  select
                  value={state}
                  onChange={(event) => setState(event.target.value)}
                >
                  <MenuItem value="">Selecione</MenuItem>

                  <MenuItem value="SP">São Paulo</MenuItem>

                  <MenuItem value="MG">Minas Gerais</MenuItem>

                  <MenuItem value="PR">Paraná</MenuItem>

                  <MenuItem value="RJ">Rio de Janeiro</MenuItem>
                </TextField>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Observações */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Observações
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Informações adicionais sobre o cliente.
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Observações"
                multiline
                minRows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Digite informações adicionais..."
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Salvar */}
        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<SaveIcon />}
          disabled={!canSave}
          onClick={handleSave}
          sx={{
            minHeight: 54,
            fontSize: "1rem",
            fontWeight: 700,
          }}
        >
          Salvar alterações
        </Button>

        {!canSave && (
          <Typography
            variant="body2"
            sx={{
              color: "text.secondary",
              textAlign: "center",
            }}
          >
            Preencha o nome, responsável e telefone para continuar.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
