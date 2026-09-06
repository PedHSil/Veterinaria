import { Box, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  useClinicSettingsQuery,
  useUpdateClinicSettingsMutation,
} from "../../../hooks/api/useClinicSettings";
import type { ClinicSettings as ClinicSettingsData, ClinicSettingsInput } from "../../../types/clinicSettings";

/**
 * Tela de administração para configurar os dados da clínica (cabeçalho e
 * dados bancários) usados no PDF gerado automaticamente ao finalizar uma
 * visita.
 */
export default function ClinicSettings() {
  const navigate = useNavigate();
  const { data: settings, isLoading } = useClinicSettingsQuery();

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/more")} sx={{ mb: 1 }}>
          Voltar
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Configurações da clínica
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Esses dados aparecem no cabeçalho e no bloco de dados para depósito do PDF
          gerado ao finalizar um atendimento.
        </Typography>
      </Box>

      {isLoading || !settings ? (
        <Typography color="text.secondary">Carregando configurações...</Typography>
      ) : (
        <ClinicSettingsForm key={settings.id} settings={settings} />
      )}
    </Box>
  );
}

function ClinicSettingsForm({ settings }: { settings: ClinicSettingsData }) {
  const updateSettings = useUpdateClinicSettingsMutation();

  const [form, setForm] = useState<ClinicSettingsInput>({
    name: settings.name,
    document: settings.document,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    bankName: settings.bankName,
    pixKey: settings.pixKey,
    accountHolder: settings.accountHolder,
  });
  const [saved, setSaved] = useState(false);

  const handleChange = (field: keyof ClinicSettingsInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    await updateSettings.mutateAsync(form);
    setSaved(true);
  };

  return (
    <Stack spacing={2}>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="overline" color="text.secondary">
              Dados da clínica
            </Typography>

            <TextField
              fullWidth
              label="Nome da clínica"
              value={form.name}
              onChange={(event) => handleChange("name", event.target.value)}
            />

            <TextField
              fullWidth
              label="CNPJ / Documento"
              value={form.document}
              onChange={(event) => handleChange("document", event.target.value)}
            />

            <TextField
              fullWidth
              label="Telefone"
              value={form.phone}
              onChange={(event) => handleChange("phone", event.target.value)}
            />

            <TextField
              fullWidth
              label="E-mail"
              value={form.email}
              onChange={(event) => handleChange("email", event.target.value)}
            />

            <TextField
              fullWidth
              label="Endereço"
              value={form.address}
              onChange={(event) => handleChange("address", event.target.value)}
            />
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="overline" color="text.secondary">
              Dados para depósito
            </Typography>

            <TextField
              fullWidth
              label="Banco"
              value={form.bankName}
              onChange={(event) => handleChange("bankName", event.target.value)}
            />

            <TextField
              fullWidth
              label="Chave PIX"
              value={form.pixKey}
              onChange={(event) => handleChange("pixKey", event.target.value)}
            />

            <TextField
              fullWidth
              label="Titular da conta"
              value={form.accountHolder}
              onChange={(event) => handleChange("accountHolder", event.target.value)}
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
        disabled={updateSettings.isPending}
        sx={{ minHeight: 54, fontWeight: 700 }}
      >
        {updateSettings.isPending ? "Salvando..." : "Salvar configurações"}
      </Button>

      {saved && (
        <Typography variant="body2" sx={{ color: "success.main", textAlign: "center", fontWeight: 600 }}>
          Configurações salvas.
        </Typography>
      )}

      {updateSettings.isError && (
        <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
          Não foi possível salvar as configurações. Tente novamente.
        </Typography>
      )}
    </Stack>
  );
}
