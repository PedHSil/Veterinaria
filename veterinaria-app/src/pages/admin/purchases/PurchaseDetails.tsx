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
import CancelIcon from "@mui/icons-material/Cancel";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Purchase } from "../../../types/purchase";
import {
  useDeletePurchaseMutation,
  usePurchaseQuery,
  useUpdatePurchaseMutation,
} from "../../../hooks/api/usePurchases";
import { useInventoryQuery } from "../../../hooks/api/useInventory";
import { getPurchaseTotal } from "../../../mocks/purchases";
import { formatCurrency, formatDateBR, getPurchaseStatusColor, getPurchaseStatusLabel } from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function PurchaseDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: purchase, isLoading } = usePurchaseQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando compra...</Typography>
      </Box>
    );
  }

  if (!purchase) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/purchases")} sx={{ mb: 2 }}>
          Voltar para compras
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Compra não encontrada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                A compra que você está tentando acessar não existe ou foi removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <PurchaseDetailsContent key={purchase.id} purchase={purchase} />;
}

function PurchaseDetailsContent({ purchase }: { purchase: Purchase }) {
  const navigate = useNavigate();

  const [deleteOpen, setDeleteOpen] = useState(false);

  const deletePurchase = useDeletePurchaseMutation();
  const updatePurchase = useUpdatePurchaseMutation();
  const { data: inventoryItems = [] } = useInventoryQuery();

  const status = purchase.status;

  const handleDelete = async () => {
    await deletePurchase.mutateAsync(purchase.id);
    navigate("/admin/purchases");
  };

  const handleReceive = async () => {
    // Recebendo a compra: o backend fica responsável por atualizar o estoque.
    await updatePurchase.mutateAsync({ id: purchase.id, input: { status: "RECEBIDA" } });
  };

  const handleCancel = async () => {
    await updatePurchase.mutateAsync({ id: purchase.id, input: { status: "CANCELADA" } });
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/purchases")} sx={{ mb: 2 }}>
        Voltar para compras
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
                {purchase.supplier}
              </Typography>

              <Typography color="text.secondary">{formatDateBR(purchase.date)}</Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip label={getPurchaseStatusLabel(status)} color={getPurchaseStatusColor(status)} />

              {status === "PENDENTE" && (
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/admin/purchases/${purchase.id}/edit`)}
                >
                  Editar
                </Button>
              )}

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
        title="Excluir compra?"
        description={`Tem certeza que deseja excluir a compra de "${purchase.supplier}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Itens
          </Typography>

          <Stack spacing={0}>
            {purchase.items.map((item, index) => {
              const inventoryItem = inventoryItems.find((candidate) => candidate.id === item.inventoryItemId);

              return (
                <Box key={index}>
                  {index > 0 && <Divider sx={{ my: 1.5 }} />}

                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>
                        {inventoryItem?.name ?? "Item removido do estoque"}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </Typography>
                    </Box>

                    <Typography sx={{ fontWeight: 700 }}>
                      {formatCurrency(item.quantity * (Number(item.unitPrice) || 0))}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Stack>

          <Divider sx={{ my: 1.5 }} />

          <Typography sx={{ fontWeight: 700, textAlign: "right" }}>
            Total: {formatCurrency(getPurchaseTotal(purchase))}
          </Typography>
        </CardContent>
      </Card>

      {purchase.notes && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Observações
            </Typography>

            <Typography color="text.secondary">{purchase.notes}</Typography>
          </CardContent>
        </Card>
      )}

      {status === "PENDENTE" && (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            variant="contained"
            startIcon={<CheckCircleIcon />}
            onClick={handleReceive}
            disabled={updatePurchase.isPending}
            fullWidth
          >
            Marcar como recebida
          </Button>

          <Button
            variant="outlined"
            color="error"
            startIcon={<CancelIcon />}
            onClick={handleCancel}
            disabled={updatePurchase.isPending}
            fullWidth
          >
            Cancelar compra
          </Button>
        </Stack>
      )}

      {status === "RECEBIDA" && (
        <Typography variant="body2" color="text.secondary">
          Estoque atualizado automaticamente ao receber esta compra.
        </Typography>
      )}

      {updatePurchase.isError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 2 }}>
          Não foi possível atualizar o status da compra. Tente novamente.
        </Typography>
      )}
    </Box>
  );
}
