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

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import type { PurchaseItem } from "../../../types/purchase";
import { useInventoryQuery } from "../../../hooks/api/useInventory";
import { useCreatePurchaseMutation } from "../../../hooks/api/usePurchases";
import { formatCurrency } from "../../../utils/format";

const emptyItem: PurchaseItem = { inventoryItemId: "", quantity: 1, unitPrice: "" };

export default function NewPurchase() {
  const navigate = useNavigate();

  const [supplier, setSupplier] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PurchaseItem[]>([{ ...emptyItem }]);
  const [touched, setTouched] = useState(false);

  const { data: inventoryItems = [] } = useInventoryQuery();
  const createPurchase = useCreatePurchaseMutation();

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

    if (!canSave || createPurchase.isPending) return;

    const purchase = await createPurchase.mutateAsync({ supplier, date, items, notes });

    navigate(`/admin/purchases/${purchase.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/purchases")} sx={{ mb: 1 }}>
          Voltar para compras
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Nova compra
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
          disabled={createPurchase.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createPurchase.isPending ? "Salvando..." : "Salvar compra"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Informe o fornecedor e preencha item, quantidade e valor de todas as linhas.
          </Typography>
        )}

        {createPurchase.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar a compra. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
