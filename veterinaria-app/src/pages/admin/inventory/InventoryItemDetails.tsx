import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  adjustInventoryQuantity,
  deleteInventoryItem,
  getInventoryItemById,
  isExpiringSoon,
  isLowStock,
} from "../../../mocks/inventory";
import { formatDateBR, formatInventoryCategory } from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function InventoryItemDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const item = getInventoryItemById(id);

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

  return <InventoryItemDetailsContent key={item.id} itemId={item.id} />;
}

function InventoryItemDetailsContent({ itemId }: { itemId: string }) {
  const navigate = useNavigate();
  const item = getInventoryItemById(itemId)!;

  const [quantity, setQuantity] = useState(item.quantity);
  const [adjustAmount, setAdjustAmount] = useState("1");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleDelete = () => {
    deleteInventoryItem(item.id);
    navigate("/admin/inventory");
  };

  const parsedAdjust = Number(adjustAmount);
  const adjustValid = Number.isFinite(parsedAdjust) && parsedAdjust > 0;

  const applyAdjustment = (direction: 1 | -1) => {
    if (!adjustValid) return;

    const updated = adjustInventoryQuantity(item.id, direction * Math.floor(parsedAdjust));

    if (updated) setQuantity(updated.quantity);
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
              {quantity}
            </Typography>

            <Typography color="text.secondary">{item.unit}</Typography>
          </Stack>

          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <IconButton
              color="primary"
              sx={{ border: "1px solid", borderColor: "divider" }}
              onClick={() => applyAdjustment(-1)}
              disabled={!adjustValid}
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
              disabled={!adjustValid}
            >
              <AddIcon />
            </IconButton>

            <Typography variant="body2" color="text.secondary">
              Registre entradas (+) ou saídas (-) de estoque.
            </Typography>
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Estoque mínimo recomendado: {item.minQuantity} {item.unit}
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

          {item.notes && <Typography sx={{ mt: 1 }}>{item.notes}</Typography>}
        </CardContent>
      </Card>
    </Box>
  );
}
