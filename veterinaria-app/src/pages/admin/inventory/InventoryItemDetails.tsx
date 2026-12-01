import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { InventoryItem } from "../../../types/inventory";
import {
  useCreateInventoryItemPurchaseMutation,
  useDeleteInventoryItemMutation,
  useInventoryItemPurchasesQuery,
  useInventoryItemQuery,
  useUpdateInventoryItemMutation,
} from "../../../hooks/api/useInventory";
import { isExpiringSoon, isLowStock } from "../../../utils/inventory";
import { formatCurrency, formatDateBR, formatInventoryCategory } from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function InventoryItemDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: item, isLoading } = useInventoryItemQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando item...</Typography>
      </Box>
    );
  }

  if (!item) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/inventory")} sx={{ mb: 2 }}>
          Voltar para estoque
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Item não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O item que você está tentando acessar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <InventoryItemDetailsContent key={item.id} item={item} />;
}

function InventoryItemDetailsContent({ item }: { item: InventoryItem }) {
  const navigate = useNavigate();

  const deleteInventoryItem = useDeleteInventoryItemMutation();
  const updateInventoryItem = useUpdateInventoryItemMutation();
  const createPurchase = useCreateInventoryItemPurchaseMutation(item.id);
  const { data: purchases = [] } = useInventoryItemPurchasesQuery(item.id);

  const [adjustAmount, setAdjustAmount] = useState("1");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [purchaseSupplier, setPurchaseSupplier] = useState(item.supplier || "");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [purchaseQuantity, setPurchaseQuantity] = useState("1");
  const [purchaseUnitPrice, setPurchaseUnitPrice] = useState("");
  const [purchaseTouched, setPurchaseTouched] = useState(false);

  const handleDelete = async () => {
    await deleteInventoryItem.mutateAsync(item.id);
    navigate("/admin/inventory");
  };

  const parsedAdjust = Number(adjustAmount);
  const adjustValid = Number.isFinite(parsedAdjust) && parsedAdjust > 0;

  const applyAdjustment = async (direction: 1 | -1) => {
    if (!adjustValid || updateInventoryItem.isPending) return;

    // Antes: Math.floor descartava fracoes (o estoque aceita 0.75 ml, ex.) -
    // ajustar 0.5 nao mudava nada - e Math.max(0, ...) "zerava" um estoque
    // negativo (deficit de atendimento) ao ADICIONAR, sumindo com a
    // diferenca. Agora so a retirada e limitada a nao passar de zero.
    const raw = item.quantity + direction * parsedAdjust;
    const floor = Math.min(item.quantity, 0);
    const newQuantity = Math.round((direction === -1 ? Math.max(floor, raw) : raw) * 10000) / 10000;

    await updateInventoryItem.mutateAsync({
      id: item.id,
      input: { quantity: newQuantity },
    });
  };

  const purchaseQuantityValid =
    Number.isInteger(Number(purchaseQuantity)) && Number(purchaseQuantity) > 0;
  const purchaseUnitPriceValid =
    Number.isFinite(Number(purchaseUnitPrice)) && Number(purchaseUnitPrice) > 0;
  const canRegisterPurchase =
    purchaseSupplier.trim() !== "" &&
    Boolean(purchaseDate) &&
    purchaseQuantityValid &&
    purchaseUnitPriceValid;

  const handleRegisterPurchase = async () => {
    setPurchaseTouched(true);

    if (!canRegisterPurchase || createPurchase.isPending) return;

    await createPurchase.mutateAsync({
      supplier: purchaseSupplier.trim(),
      date: purchaseDate,
      quantity: Number(purchaseQuantity),
      unitPrice: purchaseUnitPrice,
    });

    setPurchaseQuantity("1");
    setPurchaseUnitPrice("");
    setPurchaseTouched(false);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/inventory")} sx={{ mb: 2 }}>
        Voltar para estoque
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
                {item.name}
              </Typography>

              <Typography color="text.secondary">
                {formatInventoryCategory(item.category)} • {item.supplier || "Fornecedor não informado"}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              {isLowStock(item) && <Chip label="Estoque baixo" color="warning" />}
              {isExpiringSoon(item) && <Chip label="Vencendo" color="error" />}

              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => navigate(`/admin/inventory/${item.id}/edit`)}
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
        title="Excluir item do estoque?"
        description={`Tem certeza que deseja excluir "${item.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Quantidade em estoque
          </Typography>

          <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2 }}>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              {item.quantity}
            </Typography>

            <Typography color="text.secondary">{item.unit}</Typography>
          </Stack>

          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <IconButton
              color="primary"
              sx={{ border: "1px solid", borderColor: "divider" }}
              onClick={() => applyAdjustment(-1)}
              disabled={!adjustValid || updateInventoryItem.isPending}
            >
              <RemoveIcon />
            </IconButton>

            <TextField
              type="number"
              value={adjustAmount}
              onChange={(event) => setAdjustAmount(event.target.value)}
              sx={{ width: 100 }}
              size="small"
              error={!adjustValid}
            />

            <IconButton
              color="primary"
              sx={{ border: "1px solid", borderColor: "divider" }}
              onClick={() => applyAdjustment(1)}
              disabled={!adjustValid || updateInventoryItem.isPending}
            >
              <AddIcon />
            </IconButton>

            <Typography variant="body2" color="text.secondary">
              Registre entradas (+) ou saídas (-) de estoque.
            </Typography>
          </Stack>

          {updateInventoryItem.isError && (
            <Typography variant="body2" sx={{ color: "error.main", mt: 1.5 }}>
              Não foi possível ajustar a quantidade. Tente novamente.
            </Typography>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Estoque mínimo recomendado: {item.minQuantity} {item.unit}
          </Typography>
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
            Registrar compra
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Registra a compra junto ao fornecedor e já soma a quantidade ao estoque.
          </Typography>

          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                fullWidth
                label="Fornecedor"
                value={purchaseSupplier}
                onChange={(event) => setPurchaseSupplier(event.target.value)}
                error={purchaseTouched && purchaseSupplier.trim() === ""}
              />

              <TextField
                type="date"
                label="Data"
                value={purchaseDate}
                onChange={(event) => setPurchaseDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                type="number"
                label={`Quantidade (${item.unit})`}
                value={purchaseQuantity}
                onChange={(event) => setPurchaseQuantity(event.target.value)}
                error={purchaseTouched && !purchaseQuantityValid}
                sx={{ width: { xs: "100%", sm: 180 } }}
              />

              <TextField
                type="number"
                label="Valor unitário (R$)"
                value={purchaseUnitPrice}
                onChange={(event) => setPurchaseUnitPrice(event.target.value)}
                error={purchaseTouched && !purchaseUnitPriceValid}
                sx={{ width: { xs: "100%", sm: 180 } }}
              />

              <Button
                variant="contained"
                startIcon={<ShoppingCartIcon />}
                onClick={handleRegisterPurchase}
                disabled={createPurchase.isPending}
                sx={{ minWidth: { sm: 200 }, alignSelf: { sm: "center" } }}
              >
                {createPurchase.isPending ? "Registrando..." : "Registrar compra"}
              </Button>
            </Stack>

            {purchaseTouched && !canRegisterPurchase && (
              <Typography variant="body2" sx={{ color: "error.main" }}>
                Informe fornecedor, data, quantidade e valor unitário válidos.
              </Typography>
            )}

            {createPurchase.isError && (
              <Typography variant="body2" sx={{ color: "error.main" }}>
                Não foi possível registrar a compra. Tente novamente.
              </Typography>
            )}
          </Stack>

          {purchases.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />

              <Typography sx={{ fontWeight: 600, mb: 1 }}>Histórico de compras</Typography>

              <Stack spacing={1}>
                {purchases.map((purchase) => {
                  const purchaseItem = purchase.items.find(
                    (entry) => entry.inventoryItemId === item.id,
                  );
                  const quantity = purchaseItem?.quantity ?? 0;
                  const unitPrice = Number(purchaseItem?.unitPrice ?? 0);

                  return (
                    <Box
                      key={purchase.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 1,
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        p: 1.25,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600 }} noWrap>
                          {purchase.supplier}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {formatDateBR(purchase.date)} • {quantity} {item.unit} ×{" "}
                          {formatCurrency(unitPrice)}
                        </Typography>
                      </Box>

                      <Typography sx={{ fontWeight: 700, flexShrink: 0 }}>
                        {formatCurrency(quantity * unitPrice)}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
            </>
          )}
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Valores
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Valor de compra
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {formatCurrency(item.purchasePrice)}
              </Typography>
            </Box>

            <Box>
              <Typography variant="body2" color="text.secondary">
                Valor de venda
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {formatCurrency(item.salePrice)}
              </Typography>
            </Box>
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            O valor de compra é usado como custo automaticamente quando este item é
            registrado como insumo num atendimento.
          </Typography>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Detalhes
          </Typography>

          <Typography color="text.secondary">
            Validade: {item.expirationDate ? formatDateBR(item.expirationDate) : "Não se aplica"}
          </Typography>

          <Typography color="text.secondary">
            Lote: {item.batchNumber || "Não informado"}
          </Typography>

          {item.notes && <Typography sx={{ mt: 1 }}>{item.notes}</Typography>}
        </CardContent>
      </Card>
    </Box>
  );
}
