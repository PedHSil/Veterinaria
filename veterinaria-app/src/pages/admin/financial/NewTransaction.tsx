import {
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import type { TransactionType } from "../../../types/financial";
import { useCreateTransactionMutation } from "../../../hooks/api/useTransactions";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { isPositiveNumber } from "../../../utils/validation";

export default function NewTransaction() {
  const navigate = useNavigate();

  const [type, setType] = useState<TransactionType>("RECEITA");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [clientId, setClientId] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const createTransaction = useCreateTransactionMutation();
  const { data: clients = [] } = useClientsQuery();

  const amountValid = isPositiveNumber(amount) && amount.trim() !== "";

  const canSave = description.trim() !== "" && amountValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createTransaction.isPending) return;

    const transaction = await createTransaction.mutateAsync({
      type,
      description,
      amount,
      dueDate,
      clientId,
      notes,
    });

    navigate(`/admin/financial/${transaction.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/financial")} sx={{ mb: 1 }}>
          Voltar para financeiro
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Novo lançamento
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <ToggleButtonGroup
                exclusive
                value={type}
                onChange={(_, value) => value && setType(value)}
                fullWidth
              >
                <ToggleButton value="RECEITA" color="success">
                  Receita
                </ToggleButton>

                <ToggleButton value="DESPESA" color="error">
                  Despesa
                </ToggleButton>
              </ToggleButtonGroup>

              <TextField
                fullWidth
                required
                label="Descrição"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                error={touched && description.trim() === ""}
                helperText={touched && description.trim() === "" ? "Informe a descrição" : " "}
              />

              <TextField
                fullWidth
                required
                type="number"
                label="Valor (R$)"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                error={touched && !amountValid}
                helperText={touched && !amountValid ? "Informe um valor positivo" : " "}
              />

              <TextField
                fullWidth
                type="date"
                label="Vencimento"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              {type === "RECEITA" && (
                <TextField
                  fullWidth
                  select
                  label="Cliente (opcional)"
                  value={clientId}
                  onChange={(event) => setClientId(event.target.value)}
                >
                  <MenuItem value="">Nenhum</MenuItem>

                  {clients.map((client) => (
                    <MenuItem key={client.id} value={client.id}>
                      {client.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Observações"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={createTransaction.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createTransaction.isPending ? "Salvando..." : "Salvar lançamento"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createTransaction.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o lançamento. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
