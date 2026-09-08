import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { api, ApiError } from "../../lib/api";

/**
 * Troca de senha pelo próprio usuário logado (ADMIN ou VETERINARIO).
 * Antes só um ADMIN podia trocar a senha de alguém em "Usuários" - essa
 * tela existe pra qualquer um trocar a própria senha sozinho, sem depender
 * de um admin.
 */
export default function ChangePassword() {
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Preencha todos os campos.");
      return;
    }

    if (newPassword.length < 8) {
      setError("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("A confirmação não bate com a nova senha.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Não foi possível trocar a senha.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/more")} sx={{ mb: 1 }}>
          Voltar
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Trocar senha
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Depois de trocar, você continua logado normalmente - só as demais sessões abertas
          (em outros dispositivos) são desconectadas.
        </Typography>
      </Box>

      <Card sx={{ maxWidth: 480 }}>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                fullWidth
                required
                type={showPasswords ? "text" : "password"}
                label="Senha atual"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                disabled={submitting}
              />

              <TextField
                fullWidth
                required
                type={showPasswords ? "text" : "password"}
                label="Nova senha"
                autoComplete="new-password"
                helperText="Pelo menos 8 caracteres"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                disabled={submitting}
              />

              <TextField
                fullWidth
                required
                type={showPasswords ? "text" : "password"}
                label="Confirmar nova senha"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={submitting}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPasswords ? "Ocultar senhas" : "Mostrar senhas"}
                          onClick={() => setShowPasswords((current) => !current)}
                          edge="end"
                          size="small"
                          tabIndex={-1}
                        >
                          {showPasswords ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">Senha alterada com sucesso.</Alert>}

              <Button
                type="submit"
                fullWidth
                size="large"
                variant="contained"
                disabled={submitting}
                sx={{ minHeight: 48, fontWeight: 700, mt: 1 }}
              >
                {submitting ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
