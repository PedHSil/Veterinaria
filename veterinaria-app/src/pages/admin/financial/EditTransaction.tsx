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
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { TransactionType } from "../../../types/financial";
import { getTransactionById, updateTransaction } from "../../../mocks/financial";
import { clientsMock } from "../../../mocks/clients";
import { isPositiveNumber } from "../../../utils/validation";

export default function EditTransaction() {
  const navigate = useNavigate();
  const { id } = useParams();

  const transaction = getTransactionById(id);

  if (!transaction) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/financial")} sx={{ mb: 2 }}>
          Voltar para financeiro
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Lançamento não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O lançamento que você está tentando acessar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <EditTransactionForm key={transaction.id} transactionId={transaction.id} />;
}

function EditTransactionForm({ transactionId }: { transactionId: string }) {
  const navigate = useNavigate();
  const transaction = getTransactionById(transactionId)!;

  const [type, setType] = useState<TransactionType>(transaction.type);
  const [description, setDescription] = useState(transaction.description);
  const [amount, setAmount] = useState(transaction.amount);
  const [dueDate, setDueDate] = useState(transaction.dueDate);
  const [clientId, setClientId] = useState(transaction.clientId);
  const [notes, setNotes] = useState(transaction.notes);
  const [touched, setTouched] = useState(false);

  const amountValid = isPositiveNumber(amount) && amount.trim() !== "";

  const canSave = description.trim() !== "" && amountValid;

  const handleSave = () => {
    setTouched(true);

    if (!canSave) return;

    updateTransaction(transaction.id, {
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
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/admin/financial/${transaction.id}`)}
          sx={{ mb: 1 }}
        >
          Voltar para o lançamento
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Editar lançamento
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

                  {clientsMock.map((client) => (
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
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          Salvar alterações
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
