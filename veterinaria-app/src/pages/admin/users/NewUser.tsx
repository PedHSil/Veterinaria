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

import type { UserRole } from "../../../contexts/AuthContext";
import { useCreateSystemUserMutation } from "../../../hooks/api/useSystemUsers";
import { isValidEmail, isValidPhoneBR } from "../../../utils/validation";

export default function NewUser() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("VETERINARIO");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);

  const createUser = useCreateSystemUserMutation();

  const emailValid = isValidEmail(email) && email.trim() !== "";
  const phoneValid = isValidPhoneBR(phone);
  const passwordValid = password.trim().length >= 6;

  const canSave = name.trim() !== "" && emailValid && phoneValid && passwordValid;

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || createUser.isPending) return;

    const user = await createUser.mutateAsync({ name, email, phone, role, password });

    navigate(`/admin/users/${user.id}`);
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/users")} sx={{ mb: 1 }}>
          Voltar para usuários
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Novo usuário
        </Typography>
      </Box>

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
                error={touched && (!phoneValid || phone.trim() === "")}
                helperText={
                  touched && phone.trim() === ""
                    ? "Informe o telefone"
                    : touched && !phoneValid
                      ? "Telefone deve ter 10 ou 11 dígitos"
                      : " "
                }
              />

              <TextField
                fullWidth
                required
                type="password"
                label="Senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={touched && !passwordValid}
                helperText={touched && !passwordValid ? "A senha deve ter ao menos 6 caracteres" : " "}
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
          disabled={createUser.isPending}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {createUser.isPending ? "Salvando..." : "Salvar usuário"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {createUser.isError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o usuário. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
