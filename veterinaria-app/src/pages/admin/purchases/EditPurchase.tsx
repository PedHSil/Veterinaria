import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { Purchase, PurchaseItem } from "../../../types/purchase";
import { usePurchaseQuery, useUpdatePurchaseMutation } from "../../../hooks/api/usePurchases";
import { useInventoryQuery } from "../../../hooks/api/useInventory";
import { formatCurrency } from "../../../utils/format";

const emptyItem: PurchaseItem = { inventoryItemId: "", quantity: 1, unitPrice: "" };

export default function EditPurchase() {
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

  if (purchase.status !== "PENDENTE") {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/admin/purchases/${purchase.id}`)}
          sx={{ mb: 2 }}
        >
          Voltar para a compra
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Esta compra não pode mais ser editada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                Somente compras pendentes podem ser editadas.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <EditPurchaseForm key={purchase.id} purchase={purchase} />;
}

function EditPurchaseForm({ purchase }: { purchase: Purchase }) {
  const navigate = useNavigate();
  const updatePurchase = useUpdatePurchaseMutation();
  const { data: inventoryItems = [] } = useInventoryQuery();

  const [supplier, setSupplier] = useState(purchase.supplier);
  const [date, setDate] = useState(purchase.date);
  const [notes, setNotes] = useState(purchase.notes);
  const [items, setItems] = useState<PurchaseItem[]>(purchase.items.map((item) => ({ ...item })));
  const [touched, setTouched] = useState(false);

  const updateItem = (index: number, field: keyof PurchaseItem, value: string) => {
    setItems((current) =>
      current.map((item, i) => {
        if (i !== index) return item;

        if (field === "quantity") {
          return { ...item, quantity: Math.max(1, Number(value) || 1) };
        }

        return { ...item, [field]: value };
      }),
    );
  };

  const addItemRow = () => setItems((current) => [...current, { ...emptyItem }]);

  const removeItemRow = (index: number) =>
    setItems((current) => current.filter((_, i) => i !== index));

  const itemsValid = items.every(
    (item) => item.inventoryItemId !== "" && item.quantity > 0 && Number(item.unitPrice) > 0,
  );

  const canSave = supplier.trim() !== "" && items.length > 0 && itemsValid;

  const total = items.reduce((sum, item) => sum + item.quantity * (Number(item.unitPrice) || 0), 0);

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updatePurchase.isPending) return;

    await updatePurchase.mutateAsync({
      id: purchase.id,
      input: { supplier, date, items, notes },
    });

    navigate(`/admin/purchases/${purchase.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/admin/purchases/${purchase.id}`)}
          sx={{ mb: 1 }}
        >
          Voltar para a compra
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Editar compra
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <TextField
                fullWidth
                required
                label="Fornecedor"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
                error={touched && supplier.trim() === ""}
                helperText={touched && supplier.trim() === "" ? "Informe o fornecedor" : " "}
              />

              <TextField
                fullWidth
                type="date"
                label="Data"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Itens
                </Typography>

                <Button size="small" startIcon={<AddIcon />} onClick={addItemRow}>
                  Adicionar item
                </Button>
              </Box>

              {items.map((item, index) => (
                <Box key={index}>
                  {index > 0 && <Divider sx={{ mb: 2 }} />}

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-start" } }}>
                    <TextField
                      fullWidth
                      select
                      required
                      label="Item de estoque"
                      value={item.inventoryItemId}
                      onChange={(event) => updateItem(index, "inventoryItemId", event.target.value)}
                      error={touched && item.inventoryItemId === ""}
                    >
                      <MenuItem value="">Selecione</MenuItem>

                      {inventoryItems.map((inventoryItem) => (
                        <MenuItem key={inventoryItem.id} value={inventoryItem.id}>
                          {inventoryItem.name}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      type="number"
                      label="Quantidade"
                      value={item.quantity}
                      onChange={(event) => updateItem(index, "quantity", event.target.value)}
                      sx={{ width: { xs: "100%", sm: 140 } }}
                    />

                    <TextField
                      type="number"
                      label="Valor unitário (R$)"
                      value={item.unitPrice}
                      onChange={(event) => updateItem(index, "unitPrice", event.target.value)}
                      sx={{ width: { xs: "100%", sm: 180 } }}
                      error={touched && !(Number(item.unitPrice) > 0)}
                    />

                    {items.length > 1 && (
                      <IconButton onClick={() => removeItemRow(index)} sx={{ mt: { sm: 1 } }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </Box>
              ))}

              <Divider />

              <Typography sx={{ fontWeight: 700, textAlign: "right" }}>
                Total: {formatCurrency(total)}
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Observações"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={updatePurchase.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {updatePurchase.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Informe o fornecedor e preencha item, quantidade e valor de todas as linhas.
          </Typography>
        )}

        {updatePurchase.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
