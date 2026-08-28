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
import { addInventoryItem } from "../../../mocks/inventory";

export default function NewInventoryItem() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<InventoryCategory>("MEDICAMENTO");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [minQuantity, setMinQuantity] = useState("0");
  const [expirationDate, setExpirationDate] = useState("");
  const [supplier, setSupplier] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const quantityValid = /^\d+$/.test(quantity.trim());
  const minQuantityValid = /^\d+$/.test(minQuantity.trim());

  const canSave =
    name.trim() !== "" && unit.trim() !== "" && quantityValid && minQuantityValid;

  const handleSave = () => {
    setTouched(true);

    if (!canSave) return;

    const item = addInventoryItem({
      name,
      category,
      unit,
      quantity: Number(quantity),
      minQuantity: Number(minQuantity),
      expirationDate,
      supplier,
      notes,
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
                label="Fornecedor"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
              />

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
          Salvar item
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
