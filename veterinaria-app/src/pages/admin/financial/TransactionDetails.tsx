import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Transaction } from "../../../types/financial";
import {
  useDeleteTransactionMutation,
  useTransactionQuery,
  useUpdateTransactionMutation,
} from "../../../hooks/api/useTransactions";
import { useClientQuery } from "../../../hooks/api/useClients";
import { formatCurrency, formatDateBR, getTransactionStatusColor, getTransactionStatusLabel } from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function TransactionDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: transaction, isLoading } = useTransactionQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando lançamento...</Typography>
      </Box>
    );
  }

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

  return <TransactionDetailsContent key={transaction.id} transaction={transaction} />;
}

function TransactionDetailsContent({ transaction }: { transaction: Transaction }) {
  const navigate = useNavigate();

  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteTransaction = useDeleteTransactionMutation();
  const updateTransaction = useUpdateTransactionMutation();
  const { data: client } = useClientQuery(transaction.clientId || undefined);

  const handleDelete = async () => {
    await deleteTransaction.mutateAsync(transaction.id);
    navigate("/admin/financial");
  };

  const handleMarkPaid = async () => {
    await updateTransaction.mutateAsync({ id: transaction.id, input: { status: "PAGO" } });
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/financial")} sx={{ mb: 2 }}>
        Voltar para financeiro
      </Button>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                {transaction.description}
              </Typography>

              <Typography sx={{ color: transaction.type === "RECEITA" ? "success.main" : "error.main", fontWeight: 700 }}>
                {transaction.type === "RECEITA" ? "+" : "-"} {formatCurrency(transaction.amount)}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip label={getTransactionStatusLabel(transaction.status)} color={getTransactionStatusColor(transaction.status)} />

              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => navigate(`/admin/financial/${transaction.id}/edit`)}
              >
                Editar
              </Button>

              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setDeleteOpen(true)}
              >
                Excluir
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir lançamento?"
        description={`Tem certeza que deseja excluir "${transaction.description}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Detalhes
          </Typography>

          <Typography color="text.secondary">Vencimento: {formatDateBR(transaction.dueDate)}</Typography>

          {client && <Typography color="text.secondary">Cliente: {client.name}</Typography>}

          {transaction.notes && <Typography sx={{ mt: 1 }}>{transaction.notes}</Typography>}
        </CardContent>
      </Card>

      {transaction.status !== "PAGO" && (
        <Button
          variant="contained"
          startIcon={<CheckCircleIcon />}
          onClick={handleMarkPaid}
          disabled={updateTransaction.isPending}
          fullWidth
        >
          Marcar como pago
        </Button>
      )}
    </Box>
  );
}
