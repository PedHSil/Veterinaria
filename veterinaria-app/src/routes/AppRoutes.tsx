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
import PageWidth from "../components/layout/PageWidth";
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
const ClinicalEvaluations = lazy(() => import("../pages/clinical-evaluations/ClinicalEvaluations/ClinicalEvaluations"));
const NewClinicalEvaluation = lazy(() => import("../pages/clinical-evaluations/NewClinicalEvaluation/NewClinicalEvaluation"));
const ClinicalEvaluationDetails = lazy(() => import("../pages/clinical-evaluations/ClinicalEvaluationDetails/ClinicalEvaluationDetails"));
const EditClinicalEvaluation = lazy(() => import("../pages/clinical-evaluations/EditClinicalEvaluation/EditClinicalEvaluation"));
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

            <Route path="/visits/new" element={<PageWidth size="form"><NewVisit /></PageWidth>} />

            <Route path="/visits/:id" element={<PageWidth size="detail"><VisitDetails /></PageWidth>} />

            <Route path="/visits/:id/edit" element={<PageWidth size="form"><EditVisit /></PageWidth>} />

            <Route path="/clients" element={<Clients />} />

            <Route path="/clients/new" element={<PageWidth size="form"><ClientForm /></PageWidth>} />

            <Route path="/clients/:id" element={<PageWidth size="detail"><ClientDetails /></PageWidth>} />

            <Route path="/clients/:id/edit" element={<PageWidth size="form"><EditClient /></PageWidth>} />

            <Route
              path="/clients/:clientId/animals/new"
              element={<PageWidth size="form"><NewAnimal /></PageWidth>}
            />

            <Route path="/animals" element={<Animals />} />

            <Route path="/animals/new" element={<PageWidth size="form"><NewAnimal /></PageWidth>} />

            <Route path="/animals/:id" element={<PageWidth size="detail"><AnimalDetails /></PageWidth>} />

            <Route path="/animals/:id/edit" element={<PageWidth size="form"><AnimalEdit /></PageWidth>} />

            <Route path="/more" element={<More />} />

            <Route path="/account/password" element={<PageWidth size="form"><ChangePassword /></PageWidth>} />

            <Route path="/prescriptions" element={<Prescriptions />} />

            <Route path="/prescriptions/new" element={<PageWidth size="form"><NewPrescription /></PageWidth>} />

            <Route path="/prescriptions/:id" element={<PageWidth size="detail"><PrescriptionDetails /></PageWidth>} />

            <Route path="/prescriptions/:id/edit" element={<PageWidth size="form"><EditPrescription /></PageWidth>} />

            <Route path="/purchase-exams" element={<PurchaseExams />} />

            <Route path="/purchase-exams/new" element={<PageWidth size="form"><NewPurchaseExam /></PageWidth>} />

            <Route path="/purchase-exams/:id" element={<PageWidth size="detail"><PurchaseExamDetails /></PageWidth>} />

            <Route path="/purchase-exams/:id/edit" element={<PageWidth size="form"><EditPurchaseExam /></PageWidth>} />

            <Route path="/clinical-evaluations" element={<ClinicalEvaluations />} />

            <Route path="/clinical-evaluations/new" element={<PageWidth size="form"><NewClinicalEvaluation /></PageWidth>} />

            <Route path="/clinical-evaluations/:id" element={<PageWidth size="detail"><ClinicalEvaluationDetails /></PageWidth>} />

            <Route path="/clinical-evaluations/:id/edit" element={<PageWidth size="form"><EditClinicalEvaluation /></PageWidth>} />

            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin/inventory" element={<Inventory />} />

              <Route path="/admin/inventory/new" element={<PageWidth size="form"><NewInventoryItem /></PageWidth>} />

              <Route path="/admin/inventory/:id" element={<PageWidth size="detail"><InventoryItemDetails /></PageWidth>} />

              <Route path="/admin/inventory/:id/edit" element={<PageWidth size="form"><EditInventoryItem /></PageWidth>} />

              <Route path="/admin/service-catalog" element={<ServiceCatalog />} />

              <Route path="/admin/financial" element={<Financial />} />

              <Route path="/admin/financial/new" element={<PageWidth size="form"><NewTransaction /></PageWidth>} />

              <Route path="/admin/financial/charges/new" element={<PageWidth size="form"><NewCharge /></PageWidth>} />

              <Route path="/admin/financial/:id" element={<PageWidth size="detail"><TransactionDetails /></PageWidth>} />

              <Route path="/admin/financial/:id/edit" element={<PageWidth size="form"><EditTransaction /></PageWidth>} />

              <Route path="/admin/reports" element={<Reports />} />

              <Route path="/admin/users" element={<Users />} />

              <Route path="/admin/users/new" element={<PageWidth size="form"><NewUser /></PageWidth>} />

              <Route path="/admin/users/:id" element={<PageWidth size="detail"><UserDetails /></PageWidth>} />

              <Route path="/admin/settings" element={<PageWidth size="form"><ClinicSettings /></PageWidth>} />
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
