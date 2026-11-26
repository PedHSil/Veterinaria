import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { lazy, Suspense } from "react";
import { Box, CircularProgress } from "@mui/material";

import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import Dashboard from "../pages/dashboard/Dashboard/Dashboard";
import Login from "../pages/auth/Login/Login";
// Paginas carregadas sob demanda: antes o app inteiro (todas as telas, com
// MUI, graficos e formularios) era um unico arquivo JS de ~1,2 MB baixado
// antes de mostrar qualquer coisa - pesado no 4G do campo. Login e Dashboard
// continuam no pacote inicial por serem as primeiras telas abertas.
const Visits = lazy(() => import("../pages/visits/Visits"));
const NewVisit = lazy(() => import("../pages/visits/NewVisit"));
const VisitDetails = lazy(() => import("../pages/visits/VisitDetails"));
const EditVisit = lazy(() => import("../pages/visits/EditVisit"));
const Clients = lazy(() => import("../pages/clients/Clients"));
const ClientForm = lazy(() => import("../pages/clients/ClientForm"));
const ClientDetails = lazy(() => import("../pages/clients/ClientDetails"));
const EditClient = lazy(() => import("../pages/clients/EditClient"));
const Animals = lazy(() => import("../pages/animals/Animals"));
const NewAnimal = lazy(() => import("../pages/animals/NewAnimal"));
const AnimalDetails = lazy(() => import("../pages/animals/AnimalDetails"));
const AnimalEdit = lazy(() => import("../pages/animals/AnimalEdit"));
const More = lazy(() => import("../pages/more/More"));
const Prescriptions = lazy(() => import("../pages/prescriptions/Prescriptions/Prescriptions"));
const NewPrescription = lazy(() => import("../pages/prescriptions/NewPrescription/NewPrescription"));
const PrescriptionDetails = lazy(() => import("../pages/prescriptions/PrescriptionDetails/PrescriptionDetails"));
const EditPrescription = lazy(() => import("../pages/prescriptions/EditPrescription/EditPrescription"));
const PurchaseExams = lazy(() => import("../pages/purchase-exams/PurchaseExams/PurchaseExams"));
const NewPurchaseExam = lazy(() => import("../pages/purchase-exams/NewPurchaseExam/NewPurchaseExam"));
const PurchaseExamDetails = lazy(() => import("../pages/purchase-exams/PurchaseExamDetails/PurchaseExamDetails"));
const EditPurchaseExam = lazy(() => import("../pages/purchase-exams/EditPurchaseExam/EditPurchaseExam"));
const Inventory = lazy(() => import("../pages/admin/inventory/Inventory"));
const NewInventoryItem = lazy(() => import("../pages/admin/inventory/NewInventoryItem"));
const InventoryItemDetails = lazy(() => import("../pages/admin/inventory/InventoryItemDetails"));
const EditInventoryItem = lazy(() => import("../pages/admin/inventory/EditInventoryItem"));
const ServiceCatalog = lazy(() => import("../pages/admin/service-catalog/ServiceCatalog"));
const Financial = lazy(() => import("../pages/admin/financial/Financial"));
const NewTransaction = lazy(() => import("../pages/admin/financial/NewTransaction"));
const TransactionDetails = lazy(() => import("../pages/admin/financial/TransactionDetails"));
const EditTransaction = lazy(() => import("../pages/admin/financial/EditTransaction"));
const NewCharge = lazy(() => import("../pages/admin/financial/NewCharge"));
const Reports = lazy(() => import("../pages/admin/reports/Reports"));
const Users = lazy(() => import("../pages/admin/users/Users"));
const NewUser = lazy(() => import("../pages/admin/users/NewUser"));
const UserDetails = lazy(() => import("../pages/admin/users/UserDetails"));
const ClinicSettings = lazy(() => import("../pages/admin/settings/ClinicSettings"));
const ChangePassword = lazy(() => import("../pages/account/ChangePassword"));

function PageLoading() {
  return (
    <Box sx={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <CircularProgress />
    </Box>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Rota pública */}
        <Route path="/login" element={<Login />} />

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

            <Route path="/account/password" element={<ChangePassword />} />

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

              <Route path="/admin/service-catalog" element={<ServiceCatalog />} />

              <Route path="/admin/financial" element={<Financial />} />

              <Route path="/admin/financial/new" element={<NewTransaction />} />

              <Route path="/admin/financial/charges/new" element={<NewCharge />} />

              <Route path="/admin/financial/:id" element={<TransactionDetails />} />

              <Route path="/admin/financial/:id/edit" element={<EditTransaction />} />

              <Route path="/admin/reports" element={<Reports />} />

              <Route path="/admin/users" element={<Users />} />

              <Route path="/admin/users/new" element={<NewUser />} />

              <Route path="/admin/users/:id" element={<UserDetails />} />

              <Route path="/admin/settings" element={<ClinicSettings />} />
            </Route>
          </Route>
        </Route>

        {/* Redirecionamentos */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
