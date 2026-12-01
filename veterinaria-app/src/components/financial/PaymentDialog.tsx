import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import type { Transaction } from "../../types/financial";
import { usePayTransactionMutation } from "../../hooks/api/useTransactions";
import { formatCurrency } from "../../utils/format";

const PAYMENT_METHODS = ["PIX", "Dinheiro", "Transferência", "Boleto", "Cartão de crédito", "Cartão de débito", "Cheque", "Outro"];

function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

interface PaymentDialogProps {
  open: boolean;
  transaction: Transaction;
  onClose: () => void;
}

/**
 * Baixa de pagamento: data, forma e valor recebido. Se o valor recebido for
 * menor que o do lancamento, o servidor registra o que foi pago e cria um
 * novo lancamento pendente com o saldo restante (POST /transactions/:id/pay).
 */
export default function PaymentDialog({ open, transaction, onClose }: PaymentDialogProps) {
  const payTransaction = usePayTransactionMutation();

  const [paidAt, setPaidAt] = useState(todayIso());
  const [paymentMethod, setPaymentMethod] = useState("PIX");
  const [amount, setAmount] = useState(transaction.amount);
  const [error, setError] = useState<string | null>(null);

  const total = Number(transaction.amount) || 0;
  const amountNumber = Number(amount);
  const amountValid = Number.isFinite(amountNumber) && amountNumber > 0 && amountNumber <= total + 0.0001;
  const remainder = amountValid ? Math.max(0, total - amountNumber) : 0;
  const canConfirm = paidAt !== "" && amountValid && !payTransaction.isPending;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setError(null);
    try {
      await payTransaction.mutateAsync({
        id: transaction.id,
        input: { paidAt, paymentMethod, amount: amountNumber.toFixed(2) },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar o pagamento.");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Registrar pagamento</DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography color="text.secondary">
            {transaction.description} • {formatCurrency(transaction.amount)}
          </Typography>

          <TextField
            type="date"
            label="Data do pagamento"
            value={paidAt}
            onChange={(event) => setPaidAt(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />

          <TextField
            select
            label="Forma de pagamento"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
            fullWidth
          >
            {PAYMENT_METHODS.map((method) => (
              <MenuItem key={method} value={method}>
                {method}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            type="number"
            label="Valor recebido (R$)"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            error={amount !== "" && !amountValid}
            helperText={
              amount !== "" && !amountValid
                ? `Informe um valor entre R$ 0,01 e ${formatCurrency(total)}`
                : remainder > 0.004
                  ? `Pagamento parcial: será gerada uma nova cobrança de ${formatCurrency(remainder)} com o saldo.`
                  : "Valor total do lançamento."
            }
            fullWidth
          />

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleConfirm} disabled={!canConfirm}>
          {payTransaction.isPending ? "Salvando..." : "Confirmar pagamento"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
