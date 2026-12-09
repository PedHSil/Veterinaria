import {
  Box,
  Button,
  Card,
  CardContent,
  Alert,
  Chip,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import SaveIcon from "@mui/icons-material/Save";
import DeleteIcon from "@mui/icons-material/Delete";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import LockResetIcon from "@mui/icons-material/LockReset";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { UserRole } from "../../../contexts/AuthContext";
import type { SystemUser } from "../../../types/user";
import {
  useDeleteSystemUserMutation,
  useSystemUserQuery,
  useUpdateSystemUserMutation,
} from "../../../hooks/api/useSystemUsers";
import { isValidEmail, isValidPhoneBR } from "../../../utils/validation";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

export default function UserDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: user, isLoading } = useSystemUserQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando usuário...</Typography>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/users")} sx={{ mb: 2 }}>
          Voltar para usuários
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Usuário não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O usuário que você está tentando acessar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <UserDetailsContent key={user.id} user={user} />;
}

function UserDetailsContent({ user }: { user: SystemUser }) {
  const navigate = useNavigate();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [role, setRole] = useState<UserRole>(user.role);
  const [active, setActive] = useState(user.active);
  const [touched, setTouched] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const updateUser = useUpdateSystemUserMutation();
  const deleteUser = useDeleteSystemUserMutation();

  const handleDelete = async () => {
    await deleteUser.mutateAsync(user.id);
    navigate("/admin/users");
  };

  const emailValid = isValidEmail(email) && email.trim() !== "";
  const phoneValid = isValidPhoneBR(phone);

  const canSave = name.trim() !== "" && emailValid && phoneValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || updateUser.isPending) return;

    await updateUser.mutateAsync({ id: user.id, input: { name, email, phone, role, active } });

    navigate("/admin/users");
  };

  const toggleActive = async () => {
    const newActive = !active;
    setActive(newActive);
    try {
      await updateUser.mutateAsync({ id: user.id, input: { active: newActive } });
    } catch {
      // Volta o estado da tela - a mensagem do servidor aparece abaixo
      // (updateUser.isError).
      setActive(!newActive);
    }
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/users")}>
          Voltar para usuários
        </Button>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Chip label={active ? "Ativo" : "Inativo"} color={active ? "success" : "default"} />

          <Button
            variant="outlined"
            color={active ? "warning" : "success"}
            startIcon={<PowerSettingsNewIcon />}
            onClick={toggleActive}
            disabled={updateUser.isPending}
          >
            {active ? "Desativar" : "Ativar"}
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

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir usuário?"
        description={`Tem certeza que deseja excluir "${user.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
        {user.name}
      </Typography>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <TextField
                fullWidth
                required
                label="Nome"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={touched && name.trim() === ""}
                helperText={touched && name.trim() === "" ? "Informe o nome" : " "}
              />

              <TextField
                fullWidth
                required
                type="email"
                label="E-mail"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={touched && !emailValid}
                helperText={touched && !emailValid ? "Informe um e-mail válido" : " "}
              />

              <TextField
                fullWidth
                required
                label="Telefone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={touched && !phoneValid}
                helperText={touched && !phoneValid ? "Telefone deve ter 10 ou 11 dígitos" : " "}
              />

              <TextField
                fullWidth
                select
                label="Papel"
                value={role}
                onChange={(event) => setRole(event.target.value as UserRole)}
              >
                <MenuItem value="VETERINARIO">Veterinário</MenuItem>
                <MenuItem value="ADMIN">Administrador</MenuItem>
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={updateUser.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {updateUser.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {updateUser.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar as alterações. Tente novamente.
          </Typography>
        )}

        <SetPasswordCard user={user} />
      </Stack>
    </Box>
  );
}

/**
 * Admin define uma senha nova pra qualquer usuario (pedido da clinica: o
 * administrador gerencia as senhas de todos, em vez de cada um trocar a
 * propria no menu). A senha atual nao tem como ser mostrada - fica
 * criptografada no banco -, so substituida. Ao trocar, as sessoes abertas
 * daquele usuario caem (o servidor invalida os tokens).
 */
function SetPasswordCard({ user }: { user: SystemUser }) {
  const updateUser = useUpdateSystemUserMutation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState(false);

  const tooShort = password.length < 8;
  const mismatch = confirm !== password;

  const handleSubmit = async () => {
    setTouched(true);
    setSaved(false);
    if (tooShort || mismatch || updateUser.isPending) return;
    await updateUser.mutateAsync({ id: user.id, input: { password } });
    setPassword("");
    setConfirm("");
    setTouched(false);
    setSaved(true);
  };

  const visibility = (
    <InputAdornment position="end">
      <IconButton
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        onClick={() => setShow((current) => !current)}
        edge="end"
        size="small"
      >
        {show ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}>
              <LockResetIcon fontSize="small" color="primary" />
              Definir nova senha
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              A senha atual não pode ser exibida (fica criptografada). Defina uma nova e passe para {user.name}. As
              sessões abertas desse usuário serão encerradas.
            </Typography>
          </Box>

          <TextField
            fullWidth
            label="Nova senha"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={touched && tooShort}
            helperText={touched && tooShort ? "A senha deve ter ao menos 8 caracteres" : " "}
            slotProps={{ input: { endAdornment: visibility } }}
          />

          <TextField
            fullWidth
            label="Confirmar nova senha"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            error={touched && !tooShort && mismatch}
            helperText={touched && !tooShort && mismatch ? "As senhas não conferem" : " "}
          />

          {saved && <Alert severity="success">Senha de {user.name} atualizada.</Alert>}
          {updateUser.isError && <Alert severity="error">Não foi possível atualizar a senha. Tente novamente.</Alert>}

          <Button
            variant="outlined"
            startIcon={<LockResetIcon />}
            onClick={handleSubmit}
            disabled={updateUser.isPending}
            sx={{ alignSelf: "flex-start" }}
          >
            {updateUser.isPending ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
