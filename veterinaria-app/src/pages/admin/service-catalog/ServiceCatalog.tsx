import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";

import { useState } from "react";

import type { ServiceCatalogItem } from "../../../types/inventory";
import {
  useCreateServiceCatalogItemMutation,
  useDeleteServiceCatalogItemMutation,
  useServiceCatalogQuery,
  useUpdateServiceCatalogItemMutation,
} from "../../../hooks/api/useServiceCatalog";
import { formatCurrency } from "../../../utils/format";

function isPositiveNumber(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return false;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0;
}

export default function ServiceCatalog() {
  const { data: items = [], isLoading } = useServiceCatalogQuery();
  const createItem = useCreateServiceCatalogItemMutation();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [touched, setTouched] = useState(false);

  const nameValid = name.trim() !== "";
  const priceValid = isPositiveNumber(price);
  const canCreate = nameValid && priceValid;

  const handleCreate = async () => {
    setTouched(true);
    if (!canCreate || createItem.isPending) return;

    await createItem.mutateAsync({ name: name.trim(), price, active: true });
    setName("");
    setPrice("");
    setTouched(false);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Serviços com valor fixo
        </Typography>

        <Typography color="text.secondary">
          Serviços padronizados (ex: retirada de sangue) com um valor igual pra todos os clientes -
          aparecem como atalho na hora de lançar um serviço no atendimento.
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              fullWidth
              label="Nome do serviço"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={touched && !nameValid}
              helperText={touched && !nameValid ? "Informe o nome" : " "}
            />

            <TextField
              type="number"
              label="Valor (R$)"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              error={touched && !priceValid}
              helperText={touched && !priceValid ? "Informe um valor válido" : " "}
              sx={{ width: { xs: "100%", sm: 160 } }}
            />

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreate}
              disabled={createItem.isPending}
              sx={{ minWidth: { sm: 160 }, height: 56 }}
            >
              Adicionar
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {isLoading ? (
        <Typography color="text.secondary">Carregando catálogo...</Typography>
      ) : items.length === 0 ? (
        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <LocalOfferIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                Nenhum serviço com valor fixo cadastrado ainda.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1}>
          {items.map((item) => (
            <ServiceCatalogRow key={item.id} item={item} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function ServiceCatalogRow({ item }: { item: ServiceCatalogItem }) {
  const updateItem = useUpdateServiceCatalogItemMutation();
  const deleteItem = useDeleteServiceCatalogItemMutation();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(item.price);

  const nameValid = name.trim() !== "";
  const priceValid = isPositiveNumber(price);
  const canSave = nameValid && priceValid;

  const handleSave = async () => {
    if (!canSave) return;
    await updateItem.mutateAsync({ id: item.id, input: { name: name.trim(), price } });
    setEditing(false);
  };

  const handleCancel = () => {
    setName(item.name);
    setPrice(item.price);
    setEditing(false);
  };

  const handleToggleActive = () => {
    updateItem.mutate({ id: item.id, input: { active: !item.active } });
  };

  const handleDelete = () => {
    deleteItem.mutate(item.id);
  };

  return (
    <Card>
      <CardContent
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 1.5,
          alignItems: { xs: "stretch", sm: "center" },
        }}
      >
        {editing ? (
          <>
            <TextField
              fullWidth
              size="small"
              label="Nome"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={!nameValid}
            />

            <TextField
              type="number"
              size="small"
              label="Valor (R$)"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              error={!priceValid}
              sx={{ width: { xs: "100%", sm: 140 } }}
            />

            <Stack direction="row" spacing={0.5}>
              <IconButton color="primary" onClick={handleSave} disabled={!canSave || updateItem.isPending}>
                <SaveIcon />
              </IconButton>

              <IconButton onClick={handleCancel}>
                <CloseIcon />
              </IconButton>
            </Stack>
          </>
        ) : (
          <>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600 }}>
                {item.name}
                {!item.active && <Chip label="Inativo" size="small" sx={{ ml: 1 }} />}
              </Typography>

              <Typography color="text.secondary">{formatCurrency(item.price)}</Typography>
            </Box>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <Switch checked={item.active} onChange={handleToggleActive} />

              <IconButton onClick={() => setEditing(true)}>
                <EditIcon fontSize="small" />
              </IconButton>

              <IconButton color="error" onClick={handleDelete} disabled={deleteItem.isPending}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}
