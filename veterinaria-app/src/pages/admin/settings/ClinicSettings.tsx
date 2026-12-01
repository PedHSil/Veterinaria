import { Box, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import BusinessIcon from "@mui/icons-material/Business";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import DownloadIcon from "@mui/icons-material/Download";
import BackupTableIcon from "@mui/icons-material/BackupTable";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  useClinicSettingsQuery,
  useUpdateClinicSettingsMutation,
} from "../../../hooks/api/useClinicSettings";
import type { ClinicSettings as ClinicSettingsData, ClinicSettingsInput } from "../../../types/clinicSettings";
import { downloadFromApi } from "../../../utils/download";

/**
 * Tela de administração para configurar os dados da clínica (cabeçalho e
 * dados bancários) usados no PDF gerado automaticamente ao finalizar uma
 * visita.
 */
export default function ClinicSettings() {
  const navigate = useNavigate();
  const { data: settings, isLoading, isError, refetch, isRefetching } = useClinicSettingsQuery();

  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [exportError, setExportError] = useState(false);

  const handleExportXlsx = async () => {
    setExportError(false);
    setExportingXlsx(true);

    try {
      await downloadFromApi("/export/xlsx", `dump-giardelli-vet-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch {
      setExportError(true);
    } finally {
      setExportingXlsx(false);
    }
  };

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

      <Box sx={{ maxWidth: 900, mb: 3 }}>
        <Card>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <BackupTableIcon color="primary" fontSize="small" />

                <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                  Backup dos dados
                </Typography>
              </Stack>

              <Typography color="text.secondary">
                Baixa um arquivo .xlsx com todas as tabelas do sistema (clientes, animais,
                visitas, financeiro, estoque etc.), uma aba por tabela.
              </Typography>

              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportXlsx}
                disabled={exportingXlsx}
                sx={{ alignSelf: { xs: "stretch", sm: "flex-start" } }}
              >
                {exportingXlsx ? "Gerando dump..." : "Exportar dump completo (.xlsx)"}
              </Button>

              {exportError && (
                <Typography variant="body2" sx={{ color: "error.main" }}>
                  Não foi possível gerar o dump. Tente novamente.
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ maxWidth: 900 }}>
        {isError ? (
          <Card>
            <CardContent>
              <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
                <ErrorOutlineIcon sx={{ fontSize: 48, color: "error.main" }} />

                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Não foi possível carregar as configurações
                </Typography>

                <Typography color="text.secondary" sx={{ textAlign: "center", maxWidth: 480 }}>
                  Confira se o servidor está rodando e se a migration mais recente já foi
                  aplicada (<code>npx prisma migrate dev</code> na pasta <code>server</code>).
                </Typography>

                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={() => refetch()}
                  disabled={isRefetching}
                >
                  {isRefetching ? "Tentando..." : "Tentar novamente"}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ) : isLoading || !settings ? (
          <Typography color="text.secondary">Carregando configurações...</Typography>
        ) : (
          <ClinicSettingsForm key={settings.id} settings={settings} />
        )}
      </Box>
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
    kmRate: settings.kmRate,
    closedThrough: settings.closedThrough ?? "",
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
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: "stretch" }}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <BusinessIcon color="primary" fontSize="small" />

                <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                  Dados da clínica
                </Typography>
              </Stack>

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

              <TextField
                fullWidth
                type="number"
                label="Valor por km rodado (R$)"
                value={form.kmRate}
                onChange={(event) => handleChange("kmRate", event.target.value)}
                helperText="Usado como sugestão ao preencher km pendente em Financeiro."
              />

              <TextField
                fullWidth
                type="month"
                label="Mês fechado até"
                value={form.closedThrough ?? ""}
                onChange={(event) => handleChange("closedThrough", event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText="Depois de enviar a cobrança do mês, feche-o aqui. Lançamentos retroativos com vencimento em mês fechado vão automaticamente para o mês seguinte. Deixe vazio para não usar."
              />
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <AccountBalanceIcon color="primary" fontSize="small" />

                <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                  Dados para depósito
                </Typography>
              </Stack>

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
      </Stack>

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
