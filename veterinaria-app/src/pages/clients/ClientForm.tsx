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
import { useNavigate } from "react-router-dom";

import type { ClientType } from "../../types/client";
import { useCreateClientMutation } from "../../hooks/api/useClients";
import { isValidDocument, isValidEmail, isValidPhoneBR } from "../../utils/validation";

export default function ClientForm() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [responsible, setResponsible] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [type, setType] = useState<ClientType>("PESSOA_FISICA");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("");
  const [touched, setTouched] = useState(false);

  const createClient = useCreateClientMutation();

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

    if (!canSave || createClient.isPending) return;

    const client = await createClient.mutateAsync({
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

        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
          }}
        >
          Novo cliente
        </Typography>

        <Typography
          color="text.secondary"
          sx={{
            mt: 0.5,
          }}
        >
          Cadastre os dados do cliente ou responsável.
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
                placeholder="Ex.: Fazenda Boa Vista"
                error={touched && name.trim() === ""}
                helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                required
                label="Responsável"
                value={responsible}
                onChange={(event) => setResponsible(event.target.value)}
                placeholder="Nome do responsável"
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
                placeholder="Digite o documento"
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
                placeholder="(00) 00000-0000"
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
                placeholder="cliente@email.com"
                error={touched && !emailValid}
                helperText={touched && !emailValid ? "E-mail inválido" : " "}
              />
            </Stack>
          </CardContent>
        </Card>

        {/* Endereço */}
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
                placeholder="Rua, estrada, número ou referência"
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
          disabled={createClient.isPending}
          sx={{
            minHeight: 54,
            fontSize: "1rem",
            fontWeight: 700,
          }}
        >
          {createClient.isPending ? "Salvando..." : "Salvar cliente"}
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

        {createClient.isError && (
          <Typography
            variant="body2"
            sx={{
              color: "error.main",
              textAlign: "center",
            }}
          >
            Não foi possível salvar o cliente. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
