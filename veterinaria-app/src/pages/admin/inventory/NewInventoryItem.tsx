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

import type { InventoryCategory } from "../../../types/inventory";
import { useCreateInventoryItemMutation } from "../../../hooks/api/useInventory";


function isNonNegativeNumber(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return false;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0;
}

export default function NewInventoryItem() {
  const navigate = useNavigate();
  const createInventoryItem = useCreateInventoryItemMutation();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<InventoryCategory>("MEDICAMENTO");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [minQuantity, setMinQuantity] = useState("0");
  const [expirationDate, setExpirationDate] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [supplier, setSupplier] = useState("");
  const [notes, setNotes] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("0");
  const [salePrice, setSalePrice] = useState("0");
  const [touched, setTouched] = useState(false);

  // Quantidade em estoque aceita decimais (ex: 2.5 frascos, quando um item
  // ja foi parcialmente usado) - ver AttendanceSupply.quantity/comentario no
  // schema, que tambem passou a aceitar fracao.
  const quantityValid = isNonNegativeNumber(quantity);
  const minQuantityValid = /^\d+$/.test(minQuantity.trim());
  const purchasePriceValid = isNonNegativeNumber(purchasePrice);
  const salePriceValid = isNonNegativeNumber(salePrice);

  const canSave =
    name.trim() !== "" &&
    unit.trim() !== "" &&
    quantityValid &&
    minQuantityValid &&
    purchasePriceValid &&
    salePriceValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createInventoryItem.isPending) return;

    const item = await createInventoryItem.mutateAsync({
      name,
      category,
      unit,
      quantity: Number(quantity),
      minQuantity: Number(minQuantity),
      expirationDate,
      batchNumber,
      supplier,
      notes,
      purchasePrice,
      salePrice,
    });

    navigate(`/admin/inventory/${item.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/inventory")} sx={{ mb: 1 }}>
          Voltar para estoque
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Novo item de estoque
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <TextField
                fullWidth
                required
                label="Nome do item"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={touched && name.trim() === ""}
                helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                select
                label="Categoria"
                value={category}
                onChange={(event) => setCategory(event.target.value as InventoryCategory)}
              >
                <MenuItem value="MEDICAMENTO">Medicamento</MenuItem>
                <MenuItem value="VACINA">Vacina</MenuItem>
                <MenuItem value="MATERIAL">Material</MenuItem>
                <MenuItem value="OUTRO">Outro</MenuItem>
              </TextField>

              <TextField
                fullWidth
                required
                label="Unidade"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder="Ex.: un, frasco, dose, caixa"
                error={touched && unit.trim() === ""}
                helperText={touched && unit.trim() === "" ? "Informe a unidade" : " "}
              />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Quantidade em estoque"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  error={touched && !quantityValid}
                  helperText={touched && !quantityValid ? "Informe um número válido" : " "}
                />

                <TextField
                  fullWidth
                  type="number"
                  label="Estoque mínimo"
                  value={minQuantity}
                  onChange={(event) => setMinQuantity(event.target.value)}
                  error={touched && !minQuantityValid}
                  helperText={touched && !minQuantityValid ? "Informe um número válido" : " "}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  type="date"
                  label="Validade (opcional)"
                  value={expirationDate}
                  onChange={(event) => setExpirationDate(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <TextField
                  fullWidth
                  label="Lote (opcional)"
                  value={batchNumber}
                  onChange={(event) => setBatchNumber(event.target.value)}
                />
              </Stack>

              <TextField
                fullWidth
                label="Fornecedor"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
              />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Valor de compra (R$)"
                  value={purchasePrice}
                  onChange={(event) => setPurchasePrice(event.target.value)}
                  error={touched && !purchasePriceValid}
                  helperText={
                    touched && !purchasePriceValid
                      ? "Informe um valor válido"
                      : "Usado como custo quando o item é usado num atendimento."
                  }
                />

                <TextField
                  fullWidth
                  type="number"
                  label="Valor de venda (R$)"
                  value={salePrice}
                  onChange={(event) => setSalePrice(event.target.value)}
                  error={touched && !salePriceValid}
                  helperText={touched && !salePriceValid ? "Informe um valor válido" : " "}
                />
              </Stack>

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
          disabled={createInventoryItem.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createInventoryItem.isPending ? "Salvando..." : "Salvar item"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createInventoryItem.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o item. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
