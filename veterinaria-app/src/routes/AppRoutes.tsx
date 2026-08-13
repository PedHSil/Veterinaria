import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import Dashboard from "../pages/dashboard/Dashboard/Dashboard";
import { useAuth } from "../hooks/useAuth";

function LoginPlaceholder() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = (role: "VETERINARIO" | "ADMIN") => {
    login(role);
    navigate("/dashboard");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "16px",
        padding: "24px",
      }}
    >
      <h1>Login</h1>

      <p>Escolha o perfil para entrar no sistema:</p>

      <button onClick={() => handleLogin("VETERINARIO")}>
        Entrar como Veterinário
      </button>

      <button onClick={() => handleLogin("ADMIN")}>
        Entrar como Administrador
      </button>
    </div>
  );
}



function VisitsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Visitas</h1>
      <p>Aqui ficará o módulo principal de visitas.</p>
    </div>
  );
}

function NewVisitPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Nova Visita</h1>
      <p>Aqui será criada uma nova visita.</p>
    </div>
  );
}

function VisitDetailsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Detalhes da Visita</h1>
      <p>Aqui ficará o atendimento dos animais.</p>
    </div>
  );
}

function ClientsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Clientes</h1>
    </div>
  );
}

function AnimalsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Animais</h1>
    </div>
  );
}

function PrescriptionsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Receitas</h1>
    </div>
  );
}

function PurchaseExamsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Exames de Compra</h1>
    </div>
  );
}

function InventoryPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Estoque</h1>
    </div>
  );
}

function PurchasesPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Compras</h1>
    </div>
  );
}

function FinancialPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Financeiro</h1>
    </div>
  );
}

function ReportsPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Relatórios</h1>
    </div>
  );
}

function UsersPlaceholder() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Usuários</h1>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota pública */}
        <Route path="/login" element={<LoginPlaceholder />} />

        {/* Rotas autenticadas */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/visits" element={<VisitsPlaceholder />} />

            <Route path="/visits/new" element={<NewVisitPlaceholder />} />

            <Route path="/visits/:id" element={<VisitDetailsPlaceholder />} />

            <Route path="/clients" element={<ClientsPlaceholder />} />

            <Route path="/animals" element={<AnimalsPlaceholder />} />

            <Route
              path="/prescriptions"
              element={<PrescriptionsPlaceholder />}
            />

            <Route
              path="/purchase-exams"
              element={<PurchaseExamsPlaceholder />}
            />

            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route
                path="/admin/inventory"
                element={<InventoryPlaceholder />}
              />

              <Route
                path="/admin/purchases"
                element={<PurchasesPlaceholder />}
              />

              <Route
                path="/admin/financial"
                element={<FinancialPlaceholder />}
              />

              <Route path="/admin/reports" element={<ReportsPlaceholder />} />

              <Route path="/admin/users" element={<UsersPlaceholder />} />
            </Route>
          </Route>
        </Route>

        {/* Redirecionamentos */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
