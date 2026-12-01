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
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PetsIcon from "@mui/icons-material/Pets";
import EventIcon from "@mui/icons-material/Event";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import LaunchIcon from "@mui/icons-material/Launch";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type {
  Transaction,
  TransactionAttendanceContext,
  TransactionChargeContext,
  TransactionOrigin,
} from "../../../types/financial";
import {
  useDeleteTransactionMutation,
  useTransactionQuery,
  useUpdateTransactionMutation,
} from "../../../hooks/api/useTransactions";
import { useClientQuery } from "../../../hooks/api/useClients";
import { formatCurrency, formatDateBR, getTransactionStatusColor, getTransactionStatusLabel } from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import PaymentDialog from "../../../components/financial/PaymentDialog";

function getOriginLabel(origin: TransactionOrigin | null | undefined): string | null {
  switch (origin) {
    case "ATENDIMENTO":
      return "Atendimento";
    case "INSUMOS":
      return "Insumos";
    case "COBRANCA_AVULSA":
      return "Cobrança avulsa";
    case "MENSALIDADE":
      return "Mensalidade";
    default:
      return null;
  }
}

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
  const [payOpen, setPayOpen] = useState(false);

  const deleteTransaction = useDeleteTransactionMutation();
  const updateTransaction = useUpdateTransactionMutation();
  const { data: client } = useClientQuery(transaction.clientId || undefined);

  const originLabel = getOriginLabel(transaction.origin);

  const handleDelete = async () => {
    await deleteTransaction.mutateAsync(transaction.id);
    navigate("/admin/financial");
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
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.5 }}>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {transaction.description}
                </Typography>

                {originLabel && <Chip label={originLabel} size="small" variant="outlined" />}
              </Stack>

              {transaction.attendanceContext && (
                <Typography color="text.secondary" sx={{ mb: 0.5 }}>
                  {transaction.attendanceContext.animalName} • {client?.name ?? "Cliente"} •{" "}
                  {formatDateBR(transaction.attendanceContext.visitDate)}
                  {transaction.attendanceContext.installmentNumber &&
                  transaction.attendanceContext.installmentsCount
                    ? ` • Parcela ${transaction.attendanceContext.installmentNumber} de ${transaction.attendanceContext.installmentsCount}`
                    : ""}
                </Typography>
              )}

              {transaction.chargeContext && (
                <Typography color="text.secondary" sx={{ mb: 0.5 }}>
                  {client?.name ?? "Cliente"} • Parcela {transaction.chargeContext.installmentNumber} de{" "}
                  {transaction.chargeContext.installmentsCount}
                </Typography>
              )}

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

      {transaction.attendanceContext && (
        <AttendanceContextCard
          context={transaction.attendanceContext}
          origin={transaction.origin}
          onOpenVisit={() => navigate(`/visits/${transaction.attendanceContext!.visitId}`)}
        />
      )}

      {transaction.chargeContext && <ChargeContextCard context={transaction.chargeContext} />}

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Detalhes
          </Typography>

          <Typography color="text.secondary">Vencimento: {formatDateBR(transaction.dueDate)}</Typography>

          {client && <Typography color="text.secondary">Cliente: {client.name}</Typography>}

          {transaction.status === "PAGO" && (transaction.paidAt || transaction.paymentMethod) && (
            <Typography color="text.secondary">
              Pago{transaction.paidAt ? ` em ${formatDateBR(transaction.paidAt)}` : ""}
              {transaction.paymentMethod ? ` via ${transaction.paymentMethod}` : ""}
            </Typography>
          )}

          {transaction.notes && <Typography sx={{ mt: 1 }}>{transaction.notes}</Typography>}
        </CardContent>
      </Card>

      {transaction.status !== "PAGO" && (
        <Button
          variant="contained"
          startIcon={<CheckCircleIcon />}
          onClick={() => setPayOpen(true)}
          fullWidth
        >
          Registrar pagamento
        </Button>
      )}

      {payOpen && <PaymentDialog open transaction={transaction} onClose={() => setPayOpen(false)} />}

      {updateTransaction.isError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
          {updateTransaction.error instanceof Error ? updateTransaction.error.message : "Não foi possível atualizar o lançamento."}
        </Typography>
      )}
    </Box>
  );
}

/** Card com o contexto do atendimento que gerou essa transação (visita,
 * animal, anotações clínicas e o detalhamento dos itens que compõem o
 * valor - serviços pra origin ATENDIMENTO, insumos pra origin INSUMOS). */
function AttendanceContextCard({
  context,
  origin,
  onOpenVisit,
}: {
  context: TransactionAttendanceContext;
  origin: Transaction["origin"];
  onOpenVisit: () => void;
}) {
  const clinicalNotes: [string, string][] = [
    ["Queixa", context.complaint],
    ["Diagnóstico", context.diagnosis],
    ["Procedimentos", context.procedures],
    ["Recomendações", context.recommendations],
    ["Observações", context.observations],
  ].filter(([, value]) => value && value.trim() !== "") as [string, string][];

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <PetsIcon color="primary" fontSize="small" />

            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Atendimento de {context.animalName}
            </Typography>
          </Stack>

          <Button size="small" endIcon={<LaunchIcon />} onClick={onOpenVisit}>
            Ver atendimento completo
          </Button>
        </Box>

        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 1.5, color: "text.secondary" }}>
          <EventIcon fontSize="small" />

          <Typography variant="body2">
            {formatDateBR(context.visitDate)} às {context.visitTime}
            {context.visitType ? ` • ${context.visitType}` : ""}
          </Typography>
        </Stack>

        {clinicalNotes.length > 0 && (
          <>
            <Divider sx={{ mb: 1.5 }} />

            <Stack spacing={0.5} sx={{ mb: 1.5 }}>
              {clinicalNotes.map(([label, value]) => (
                <Typography key={label} variant="body2">
                  <strong>{label}:</strong> {value}
                </Typography>
              ))}
            </Stack>
          </>
        )}

        {origin === "ATENDIMENTO" && context.services.length > 0 && (
          <>
            <Divider sx={{ mb: 1.5 }} />

            <Typography sx={{ fontWeight: 600, mb: 1 }}>Serviços / procedimentos</Typography>

            <Stack spacing={0.75}>
              {context.services.map((service) => (
                <Box
                  key={service.id}
                  sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}
                >
                  <Typography variant="body2">
                    {service.description}
                    {service.value !== null && service.installmentsCount > 1
                      ? ` (parcelado em ${service.installmentsCount}x)`
                      : ""}
                  </Typography>

                  {service.value === null ? (
                    <Chip label="Pendente" size="small" color="warning" variant="outlined" />
                  ) : (
                    <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                      {formatCurrency(service.value)}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </>
        )}

        {origin === "INSUMOS" && context.supplies.length > 0 && (
          <>
            <Divider sx={{ mb: 1.5 }} />

            <Typography sx={{ fontWeight: 600, mb: 1 }}>Insumos utilizados</Typography>

            <Stack spacing={0.75}>
              {context.supplies.map((supply) => (
                <Box key={supply.id} sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                  <Typography variant="body2">
                    {supply.name} ({supply.quantity} {supply.unit} × {formatCurrency(supply.unitCost)})
                  </Typography>

                  <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                    {formatCurrency(supply.quantity * Number(supply.unitCost || 0))}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Card com o detalhamento da cobrança avulsa (título, parcela, animais e
 * valores) que originou essa parcela/transação. */
function ChargeContextCard({ context }: { context: TransactionChargeContext }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
          <ReceiptLongIcon color="primary" fontSize="small" />

          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {context.title}
          </Typography>
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Parcela {context.installmentNumber} de {context.installmentsCount}
        </Typography>

        {context.notes && (
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            {context.notes}
          </Typography>
        )}

        <Divider sx={{ mb: 1.5 }} />

        <Typography sx={{ fontWeight: 600, mb: 1 }}>Animais incluídos</Typography>

        <Stack spacing={0.75}>
          {context.items.map((item) => (
            <Box key={item.animalId} sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="body2">{item.animalName}</Typography>

              <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                {formatCurrency(item.value)}
              </Typography>
            </Box>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
