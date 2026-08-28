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
import Visits from "../pages/visits/Visits";
import NewVisit from "../pages/visits/NewVisit";
import VisitDetails from "../pages/visits/VisitDetails";
import EditVisit from "../pages/visits/EditVisit";
import Clients from "../pages/clients/Clients";
import ClientForm from "../pages/clients/ClientForm";
import ClientDetails from "../pages/clients/ClientDetails";
import EditClient from "../pages/clients/EditClient";
import Animals from "../pages/animals/Animals";
import NewAnimal from "../pages/animals/NewAnimal";
import AnimalDetails from "../pages/animals/AnimalDetails";
import AnimalEdit from "../pages/animals/AnimalEdit";
import More from "../pages/more/More";
import Prescriptions from "../pages/prescriptions/Prescriptions/Prescriptions";
import NewPrescription from "../pages/prescriptions/NewPrescription/NewPrescription";
import PrescriptionDetails from "../pages/prescriptions/PrescriptionDetails/PrescriptionDetails";
import EditPrescription from "../pages/prescriptions/EditPrescription/EditPrescription";
import PurchaseExams from "../pages/purchase-exams/PurchaseExams/PurchaseExams";
import NewPurchaseExam from "../pages/purchase-exams/NewPurchaseExam/NewPurchaseExam";
import PurchaseExamDetails from "../pages/purchase-exams/PurchaseExamDetails/PurchaseExamDetails";
import EditPurchaseExam from "../pages/purchase-exams/EditPurchaseExam/EditPurchaseExam";
import Inventory from "../pages/admin/inventory/Inventory";
import NewInventoryItem from "../pages/admin/inventory/NewInventoryItem";
import InventoryItemDetails from "../pages/admin/inventory/InventoryItemDetails";
import EditInventoryItem from "../pages/admin/inventory/EditInventoryItem";
import Purchases from "../pages/admin/purchases/Purchases";
import NewPurchase from "../pages/admin/purchases/NewPurchase";
import PurchaseDetails from "../pages/admin/purchases/PurchaseDetails";
import EditPurchase from "../pages/admin/purchases/EditPurchase";
import Financial from "../pages/admin/financial/Financial";
import NewTransaction from "../pages/admin/financial/NewTransaction";
import TransactionDetails from "../pages/admin/financial/TransactionDetails";
import EditTransaction from "../pages/admin/financial/EditTransaction";
import Reports from "../pages/admin/reports/Reports";
import Users from "../pages/admin/users/Users";
import NewUser from "../pages/admin/users/NewUser";
import UserDetails from "../pages/admin/users/UserDetails";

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

            <Route path="/visits" element={<Visits />} />

            <Route path="/visits/new" element={<NewVisit />} />

            <Route path="/visits/:id" element={<VisitDetails />} />

            <Route path="/visits/:id/edit" element={<EditVisit />} />

            <Route path="/clients" element={<Clients />} />

            <Route path="/clients/new" element={<ClientForm />} />

            <Route path="/clients/:id" element={<ClientDetails />} />

            <Route path="/clients/:id/edit" element={<EditClient />} />

            <Route
              path="/clients/:clientId/animals/new"
              element={<NewAnimal />}
            />

            <Route path="/animals" element={<Animals />} />

            <Route path="/animals/new" element={<NewAnimal />} />

            <Route path="/animals/:id" element={<AnimalDetails />} />

            <Route path="/animals/:id/edit" element={<AnimalEdit />} />

            <Route path="/more" element={<More />} />

            <Route path="/prescriptions" element={<Prescriptions />} />

            <Route path="/prescriptions/new" element={<NewPrescription />} />

            <Route path="/prescriptions/:id" element={<PrescriptionDetails />} />

            <Route path="/prescriptions/:id/edit" element={<EditPrescription />} />

            <Route path="/purchase-exams" element={<PurchaseExams />} />

            <Route path="/purchase-exams/new" element={<NewPurchaseExam />} />

            <Route path="/purchase-exams/:id" element={<PurchaseExamDetails />} />

            <Route path="/purchase-exams/:id/edit" element={<EditPurchaseExam />} />

            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin/inventory" element={<Inventory />} />

              <Route path="/admin/inventory/new" element={<NewInventoryItem />} />

              <Route path="/admin/inventory/:id" element={<InventoryItemDetails />} />

              <Route path="/admin/inventory/:id/edit" element={<EditInventoryItem />} />

              <Route path="/admin/purchases" element={<Purchases />} />

              <Route path="/admin/purchases/new" element={<NewPurchase />} />

              <Route path="/admin/purchases/:id" element={<PurchaseDetails />} />

              <Route path="/admin/purchases/:id/edit" element={<EditPurchase />} />

              <Route path="/admin/financial" element={<Financial />} />

              <Route path="/admin/financial/new" element={<NewTransaction />} />

              <Route path="/admin/financial/:id" element={<TransactionDetails />} />

              <Route path="/admin/financial/:id/edit" element={<EditTransaction />} />

              <Route path="/admin/reports" element={<Reports />} />

              <Route path="/admin/users" element={<Users />} />

              <Route path="/admin/users/new" element={<NewUser />} />

              <Route path="/admin/users/:id" element={<UserDetails />} />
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
