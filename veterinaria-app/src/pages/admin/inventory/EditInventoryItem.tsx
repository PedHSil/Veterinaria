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
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { InventoryCategory, InventoryItem } from "../../../types/inventory";
import { useInventoryItemQuery, useUpdateInventoryItemMutation } from "../../../hooks/api/useInventory";

function isNonNegativeNumber(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return false;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0;
}

export default function EditInventoryItem() {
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
                O item que você está tentando editar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <EditInventoryItemForm key={item.id} item={item} />;
}

function EditInventoryItemForm({ item }: { item: InventoryItem }) {
  const navigate = useNavigate();
  const updateInventoryItem = useUpdateInventoryItemMutation();

  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState<InventoryCategory>(item.category);
  const [unit, setUnit] = useState(item.unit);
  const [minQuantity, setMinQuantity] = useState(String(item.minQuantity));
  const [expirationDate, setExpirationDate] = useState(item.expirationDate);
  const [batchNumber, setBatchNumber] = useState(item.batchNumber);
  const [supplier, setSupplier] = useState(item.supplier);
  const [notes, setNotes] = useState(item.notes);
  const [purchasePrice, setPurchasePrice] = useState(item.purchasePrice);
  const [salePrice, setSalePrice] = useState(item.salePrice);
  const [touched, setTouched] = useState(false);

  const minQuantityValid = /^\d+$/.test(minQuantity.trim());
  const purchasePriceValid = isNonNegativeNumber(purchasePrice);
  const salePriceValid = isNonNegativeNumber(salePrice);

  const canSave =
    name.trim() !== "" &&
    unit.trim() !== "" &&
    minQuantityValid &&
    purchasePriceValid &&
    salePriceValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updateInventoryItem.isPending) return;

    await updateInventoryItem.mutateAsync({
      id: item.id,
      input: {
        name,
        category,
        unit,
        minQuantity: Number(minQuantity),
        expirationDate,
        batchNumber,
        supplier,
        notes,
        purchasePrice,
        salePrice,
      },
    });

    navigate(`/admin/inventory/${item.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/admin/inventory/${item.id}`)} sx={{ mb: 1 }}>
          Voltar
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Editar item de estoque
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
                error={touched && unit.trim() === ""}
                helperText={touched && unit.trim() === "" ? "Informe a unidade" : " "}
              />

              <TextField
                fullWidth
                type="number"
                label="Estoque mínimo"
                value={minQuantity}
                onChange={(event) => setMinQuantity(event.target.value)}
                error={touched && !minQuantityValid}
                helperText={
                  touched && !minQuantityValid
                    ? "Informe um número válido"
                    : "A quantidade em estoque é ajustada na tela de detalhes."
                }
              />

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
          disabled={updateInventoryItem.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {updateInventoryItem.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {updateInventoryItem.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
