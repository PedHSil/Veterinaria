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
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Client, ClientType } from "../../types/client";
import { useClientQuery, useUpdateClientMutation } from "../../hooks/api/useClients";
import { isValidDocument, isValidEmail, isValidPhoneBR } from "../../utils/validation";

export default function EditClient() {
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
                O cliente que você está tentando editar não existe ou foi
                removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <EditClientForm key={client.id} client={client} />;
}

function EditClientForm({ client }: { client: Client }) {
  const navigate = useNavigate();
  const updateClient = useUpdateClientMutation();

  const [name, setName] = useState(client.name);
  const [responsible, setResponsible] = useState(client.responsible);
  const [phone, setPhone] = useState(client.phone);
  const [email, setEmail] = useState(client.email);
  const [documentNumber, setDocumentNumber] = useState(client.document);
  const [type, setType] = useState<ClientType>(client.type);
  const [city, setCity] = useState(client.city);
  const [state, setState] = useState(client.state);
  const [address, setAddress] = useState(client.address);
  const [notes, setNotes] = useState(client.notes);
  const [monthlyFee, setMonthlyFee] = useState(
    client.monthlyFee && Number(client.monthlyFee) > 0 ? client.monthlyFee : "",
  );
  const [touched, setTouched] = useState(false);

  const emailValid = isValidEmail(email);
  const phoneValid = isValidPhoneBR(phone);
  const documentValid = isValidDocument(documentNumber);
  const monthlyFeeValid = monthlyFee.trim() === "" || Number(monthlyFee) >= 0;

  const canSave =
    name.trim() !== "" &&
    responsible.trim() !== "" &&
    phone.trim() !== "" &&
    emailValid &&
    phoneValid &&
    documentValid &&
    monthlyFeeValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updateClient.isPending) return;

    await updateClient.mutateAsync({
      id: client.id,
      input: {
        name,
        responsible,
        phone,
        email,
        document: documentNumber,
        type,
        city,
        state,
        address,
        notes,
        monthlyFee: monthlyFee.trim() === "" ? "0" : Number(monthlyFee).toFixed(2),
      },
    });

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
                error={touched && name.trim() === ""}
                helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                required
                label="Responsável"
                value={responsible}
                onChange={(event) => setResponsible(event.target.value)}
                error={touched && responsible.trim() === ""}
                helperText={
                  touched && responsible.trim() === "" ? "Informe o responsável" : " "
                }
              />

              <TextField
                fullWidth
                label="Tipo de cliente"
                select
                value={type}
                onChange={(event) => setType(event.target.value as ClientType)}
              >
                <MenuItem value="PESSOA_FISICA">Pessoa Física</MenuItem>

                <MenuItem value="PESSOA_JURIDICA">Pessoa Jurídica</MenuItem>

                <MenuItem value="PROPRIEDADE_RURAL">Propriedade Rural</MenuItem>
              </TextField>

              <TextField
                fullWidth
                label="CPF / CNPJ"
                value={documentNumber}
                onChange={(event) => setDocumentNumber(event.target.value)}
                error={touched && !documentValid}
                helperText={
                  touched && !documentValid
                    ? "Documento deve ter 11 dígitos (CPF) ou 14 (CNPJ)"
                    : " "
                }
              />

              <TextField
                fullWidth
                label="Mensalidade"
                type="number"
                value={monthlyFee}
                onChange={(event) => setMonthlyFee(event.target.value)}
                placeholder="0,00"
                error={touched && !monthlyFeeValid}
                helperText={
                  touched && !monthlyFeeValid
                    ? "Informe um valor válido"
                    : "Cobrada automaticamente todo dia 5, enquanto o cliente estiver ativo. Deixe em branco se não cobra mensalidade."
                }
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
                error={touched && (!phoneValid || phone.trim() === "")}
                helperText={
                  touched && phone.trim() === ""
                    ? "Informe o telefone"
                    : touched && !phoneValid
                      ? "Telefone deve ter 10 ou 11 dígitos"
                      : " "
                }
              />

              <TextField
                fullWidth
                label="E-mail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={touched && !emailValid}
                helperText={touched && !emailValid ? "E-mail inválido" : " "}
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
          onClick={handleSave}
          disabled={updateClient.isPending}
          sx={{
            minHeight: 54,
            fontSize: "1rem",
            fontWeight: 700,
          }}
        >
          {updateClient.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography
            variant="body2"
            sx={{
              color: "error.main",
              textAlign: "center",
            }}
          >
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {updateClient.isError && (
          <Typography
            variant="body2"
            sx={{
              color: "error.main",
              textAlign: "center",
            }}
          >
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
