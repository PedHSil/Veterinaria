import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import PetsIcon from "@mui/icons-material/Pets";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import CancelIcon from "@mui/icons-material/Cancel";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  useDeleteVisitMutation,
  useUpdateVisitMutation,
  useVisitQuery,
} from "../../hooks/api/useVisits";
import {
  useSaveVisitAttendanceMutation,
  useVisitAttendanceQuery,
} from "../../hooks/api/useVisitAttendance";
import { useClientQuery } from "../../hooks/api/useClients";
import { usePrescriptionsQuery } from "../../hooks/api/usePrescriptions";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useInventoryQuery } from "../../hooks/api/useInventory";
import { useServiceCatalogQuery } from "../../hooks/api/useServiceCatalog";
import { useAuth } from "../../hooks/useAuth";
import {
  formatCurrency,
  formatDateBR,
  formatSpecies,
  getVisitStatusColor,
  getVisitStatusLabel,
} from "../../utils/format";
import { ApiError } from "../../lib/api";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { downloadFromApi } from "../../utils/download";
import type { Visit, VisitStatus } from "../../types/visit";

interface SupplyRow {
  // null = insumo digitado na hora (nao cadastrado no estoque) - ver
  // customName/customUnit/unitCost abaixo.
  inventoryItemId: string | null;
  customName: string;
  customUnit: string;
  // Custo unitario digitado - so relevante quando inventoryItemId e null
  // (senao o custo vem sempre do "valor de compra" do item do estoque).
  unitCost: string;
  // Preco cobrado do cliente ja congelado no servidor (vazio num insumo
  // recem-adicionado, ainda nao salvo - ai vale o preco de venda atual).
  clientPrice: string;
  quantity: string;
}

interface ServiceRow {
  // Id do servico ja gravado no servidor (null num servico novo, ainda nao
  // salvo). E o que permite ao servidor manter o valor, as parcelas e o
  // status de pagamento de um servico que nao mudou numa nova gravacao.
  id: string | null;
  description: string;
  // String vazia = valor ainda pendente (so ADMIN pode preencher).
  value: string;
  // Parcelamento (mesmo padrão de Cobrança avulsa): "1" = à vista.
  installmentsCount: string;
  firstDueDate: string;
  // Presente quando veio do catálogo de valores fixos (ver ServiceCatalog) -
  // nesse caso o valor real sempre vem do catálogo, ignorando o que for
  // digitado aqui.
  catalogId: string | null;
  // Quilometragem rodada - ver comentário no schema (AttendanceService).
  isKm: boolean;
  kmDistance: string;
  kmMergedNote: string;
}

interface AnimalAttendance {
  complaint: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
  dente: string;
  troteFrio: string;
  troteCirculo: string;
  palpacoes: string;
  flexoes: string;
  trabalhoMontado: string;
  services: ServiceRow[];
  supplies: SupplyRow[];
}

const emptyAttendance: AnimalAttendance = {
  complaint: "",
  observations: "",
  diagnosis: "",
  procedures: "",
  recommendations: "",
  dente: "",
  troteFrio: "",
  troteCirculo: "",
  palpacoes: "",
  flexoes: "",
  trabalhoMontado: "",
  services: [],
  supplies: [],
};

// Marca "ainda nao sincronizou nenhuma vez" (diferente de undefined/null,
// que sao estados validos de existingAttendance - carregando / sem registro).
const NOT_SYNCED = Symbol("not-synced");

export default function VisitDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: visit, isLoading } = useVisitQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando visita...</Typography>
      </Box>
    );
  }

  if (!visit) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/visits")} sx={{ mb: 2 }}>
          Voltar para visitas
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Visita não encontrada
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                A visita que você está tentando acessar não existe ou foi
                removida.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <VisitAttendance key={visit.id} visit={visit} />;
}

function VisitAttendance({ visit }: { visit: Visit }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const { data: client } = useClientQuery(visit.clientId);
  // Todos os animais (nao so os do cliente da visita): um animal que trocou
  // de dono depois da visita, ou que ficou sem dono, sumia da tela - e o
  // atendimento dele ficava inacessivel.
  const { data: allAnimals = [] } = useAnimalsQuery();
  const { data: inventoryItems = [] } = useInventoryQuery();
  const { data: serviceCatalog = [] } = useServiceCatalogQuery(true);

  const animals = allAnimals.filter((animal) => visit.animalIds.includes(animal.id));

  // Antes o animal selecionado era inicializado so no primeiro render - se a
  // lista de animais ainda nao estava em cache, ficava undefined e o
  // formulario de atendimento nao aparecia ate clicar num animal. Agora,
  // sem escolha explicita (ou se a escolha nao esta mais na visita), vale o
  // primeiro animal da lista.
  const [pickedAnimalId, setSelectedAnimalId] = useState<string | undefined>(undefined);
  const selectedAnimalId =
    pickedAnimalId && animals.some((animal) => animal.id === pickedAnimalId) ? pickedAnimalId : animals[0]?.id;

  const [attendance, setAttendance] = useState<AnimalAttendance>(emptyAttendance);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<VisitStatus>(visit.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [newSupplyMode, setNewSupplyMode] = useState<"estoque" | "avulso">("estoque");
  const [newSupplyItemId, setNewSupplyItemId] = useState("");
  const [newSupplyCustomName, setNewSupplyCustomName] = useState("");
  const [newSupplyCustomUnit, setNewSupplyCustomUnit] = useState("");
  const [newSupplyCustomCost, setNewSupplyCustomCost] = useState("");
  const [newSupplyQuantity, setNewSupplyQuantity] = useState("1");
  const [newServiceCatalogId, setNewServiceCatalogId] = useState("");
  const [newServiceDescription, setNewServiceDescription] = useState("");
  const [newServiceValue, setNewServiceValue] = useState("");
  const [newServiceInstallments, setNewServiceInstallments] = useState("1");
  const [newServiceFirstDueDate, setNewServiceFirstDueDate] = useState("");
  const [newKmDistance, setNewKmDistance] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const [creatingPrescription, setCreatingPrescription] = useState(false);

  const deleteVisit = useDeleteVisitMutation();
  const updateVisit = useUpdateVisitMutation();
  const saveAttendance = useSaveVisitAttendanceMutation();

  const { data: existingAttendance } = useVisitAttendanceQuery(visit.id, selectedAnimalId);
  const { data: visitPrescriptions = [] } = usePrescriptionsQuery({ visitId: visit.id });
  const animalPrescriptions = visitPrescriptions.filter(
    (prescription) => prescription.animalId === selectedAnimalId,
  );

  // Ao trocar de animal, limpa o aviso de "salvo" e o seletor de insumo -
  // fica isolado da sincronizacao abaixo pra nao ser apagado pelo refetch
  // automatico que acontece logo depois de um save bem-sucedido.
  //
  // Feito durante o render (padrao "guardar o valor anterior" da doc do
  // React) em vez de num useEffect: o efeito pintava a tela uma vez com os
  // campos do animal anterior e so depois renderizava de novo limpo.
  const [resetForAnimalId, setResetForAnimalId] = useState(selectedAnimalId);
  if (resetForAnimalId !== selectedAnimalId) {
    setResetForAnimalId(selectedAnimalId);
    setSaved(false);
    setNewSupplyMode("estoque");
    setNewSupplyItemId("");
    setNewSupplyCustomName("");
    setNewSupplyCustomUnit("");
    setNewSupplyCustomCost("");
    setNewSupplyQuantity("1");
    setNewServiceCatalogId("");
    setNewServiceDescription("");
    setNewServiceValue("");
    setNewServiceInstallments("1");
    setNewServiceFirstDueDate("");
    setNewKmDistance("");
  }

  // Preenche o formulario com o que ja foi registrado pra este animal - ou
  // limpa, se for a primeira vez. Roda de novo apos cada save (o React Query
  // invalida e refaz a busca), mas so atualiza os campos - nao mexe em `saved`,
  // senao a mensagem de sucesso desaparecia sozinha logo apos aparecer.
  const [syncedAttendance, setSyncedAttendance] = useState<typeof existingAttendance | typeof NOT_SYNCED>(NOT_SYNCED);
  // Copia do que esta gravado no servidor - usada pra saber se ha alteracoes
  // nao salvas (ver isDirty).
  const [serverSnapshot, setServerSnapshot] = useState<AnimalAttendance>(emptyAttendance);
  if (syncedAttendance !== existingAttendance) {
    setSyncedAttendance(existingAttendance);
    const fromServer: AnimalAttendance =
      existingAttendance
        ? {
            complaint: existingAttendance.complaint,
            observations: existingAttendance.observations,
            diagnosis: existingAttendance.diagnosis,
            procedures: existingAttendance.procedures,
            recommendations: existingAttendance.recommendations,
            dente: existingAttendance.dente,
            troteFrio: existingAttendance.troteFrio,
            troteCirculo: existingAttendance.troteCirculo,
            palpacoes: existingAttendance.palpacoes,
            flexoes: existingAttendance.flexoes,
            trabalhoMontado: existingAttendance.trabalhoMontado,
            services: existingAttendance.services.map((service) => ({
              id: service.id,
              description: service.description,
              value: service.value ?? "",
              installmentsCount: String(service.installmentsCount ?? 1),
              firstDueDate: service.firstDueDate ?? "",
              catalogId: service.catalogId ?? null,
              isKm: Boolean(service.isKm),
              kmDistance: service.kmDistance ?? "",
              kmMergedNote: service.kmMergedNote ?? "",
            })),
            supplies: existingAttendance.supplies.map((supply) => ({
              inventoryItemId: supply.inventoryItemId,
              customName: supply.customName ?? "",
              customUnit: supply.customUnit ?? "",
              unitCost: supply.inventoryItemId ? "" : supply.unitCost,
              clientPrice: supply.clientPrice ?? "",
              quantity: String(supply.quantity),
            })),
          }
        : emptyAttendance;
    setAttendance(fromServer);
    setServerSnapshot(fromServer);
  }

  const isDirty = JSON.stringify(attendance) !== JSON.stringify(serverSnapshot);

  const selectedAnimal = animals.find((animal) => animal.id === selectedAnimalId);

  const getInventoryItem = (id: string | null) => inventoryItems.find((item) => item.id === id);

  // Preco de venda do item; quando nao foi cadastrado (fica "0" por padrao),
  // cai no preco de compra - antes o insumo entrava no atendimento com valor
  // zero ("nao puxa o valor"). Mesma regra do servidor (routes/visits.ts).
  const inventoryUnitPrice = (item: { salePrice: string; purchasePrice: string } | undefined) => {
    if (!item) return 0;
    const sale = Number(item.salePrice);
    return sale > 0 ? sale : Number(item.purchasePrice) || 0;
  };

  // Preco unitario cobrado do cliente: o congelado no servidor quando o
  // insumo ja foi salvo (antes usava sempre o preco de venda ATUAL da
  // tabela, divergindo do que foi lancado no Financeiro depois de um
  // reajuste), o preco de venda atual num insumo novo, ou o valor digitado
  // num insumo avulso.
  const getSupplyUnitPrice = (supply: SupplyRow) => {
    if (!supply.inventoryItemId) return Number(supply.unitCost) || 0;
    if (Number(supply.clientPrice) > 0) return Number(supply.clientPrice);
    return inventoryUnitPrice(getInventoryItem(supply.inventoryItemId));
  };

  // Valor cobrado do cliente pelos insumos usados (preco de venda do item,
  // ou o valor digitado quando avulso) - e o que entra no total do
  // atendimento. O custo interno (preco de compra) nao aparece aqui, so no
  // Financeiro (e so pro ADMIN).
  const totalSupplyCost = attendance.supplies.reduce((total, supply) => {
    const quantity = Number(supply.quantity) || 0;
    return total + quantity * getSupplyUnitPrice(supply);
  }, 0);

  // So soma servicos com valor preenchido - servicos pendentes (value === "")
  // ainda nao entram na conta, um ADMIN preenche depois. Km rodado fica de
  // fora dessa soma mesmo quando ja resolvido: o valor dele ja foi somado
  // em OUTRO servico (ver comentario no schema/rota de km) - contar aqui
  // de novo duplicaria o total.
  const totalServiceValue = attendance.services.reduce(
    (total, service) =>
      total + (!service.isKm && service.value !== "" ? Number(service.value) || 0 : 0),
    0,
  );
  const hasPendingServices = attendance.services.some(
    (service) => !service.isKm && service.value === "",
  );

  const grandTotal = totalServiceValue + totalSupplyCost;

  // Serviço do catálogo (valor fixo) dispensa a validação normal de valor -
  // o preço vem sempre do catálogo, disponível pra ADMIN e VETERINARIO.
  const newServiceValueValid =
    Boolean(newServiceCatalogId) ||
    !isAdmin ||
    (Number.isFinite(Number(newServiceValue)) && Number(newServiceValue) > 0);

  const newServiceInstallmentsValid =
    Boolean(newServiceCatalogId) ||
    newServiceValue === "" ||
    (Number.isInteger(Number(newServiceInstallments)) &&
      Number(newServiceInstallments) >= 1 &&
      Number(newServiceInstallments) <= 36);

  const handleSelectCatalogService = (catalogId: string) => {
    setNewServiceCatalogId(catalogId);
    const catalogItem = serviceCatalog.find((item) => item.id === catalogId);
    setNewServiceDescription(catalogItem?.name ?? "");
    setNewServiceValue(catalogItem?.price ?? "");
    setNewServiceInstallments("1");
    setNewServiceFirstDueDate("");
  };

  const handleAddService = () => {
    if (!newServiceDescription.trim()) return;
    if (isAdmin && !newServiceValueValid) return;
    if (isAdmin && !newServiceInstallmentsValid) return;

    const fromCatalog = Boolean(newServiceCatalogId);
    const hasInstallments = !fromCatalog && isAdmin && newServiceValue !== "" && Number(newServiceInstallments) > 1;

    setAttendance((current) => ({
      ...current,
      services: [
        ...current.services,
        {
          id: null,
          description: newServiceDescription.trim(),
          // Servico do catalogo ja tem valor fixo, mesmo pra quem nao e
          // ADMIN - o back-end confirma o preco de novo com o catalogo.
          value: fromCatalog ? newServiceValue : isAdmin ? newServiceValue : "",
          installmentsCount: fromCatalog ? "1" : isAdmin && newServiceValue !== "" ? newServiceInstallments : "1",
          firstDueDate: hasInstallments ? newServiceFirstDueDate : "",
          catalogId: fromCatalog ? newServiceCatalogId : null,
          isKm: false,
          kmDistance: "",
          kmMergedNote: "",
        },
      ],
    }));

    setNewServiceCatalogId("");
    setNewServiceDescription("");
    setNewServiceValue("");
    setNewServiceInstallments("1");
    setNewServiceFirstDueDate("");
    setSaved(false);
  };

  const newKmDistanceValid = Number.isFinite(Number(newKmDistance)) && Number(newKmDistance) > 0;

  // Km rodado: so a distancia e lancada aqui - o valor em R$ e preenchido
  // depois pelo ADMIN na tela Financeiro (Pendências de valor), somado ao
  // valor de outro servico deste atendimento (nunca aparece como linha
  // separada pro cliente - ver comentario no schema).
  const handleAddKm = () => {
    if (!newKmDistanceValid) return;

    setAttendance((current) => ({
      ...current,
      services: [
        ...current.services,
        {
          id: null,
          description: "Km rodado",
          value: "",
          installmentsCount: "1",
          firstDueDate: "",
          catalogId: null,
          isKm: true,
          kmDistance: newKmDistance,
          kmMergedNote: "",
        },
      ],
    }));

    setNewKmDistance("");
    setSaved(false);
  };

  const handleRemoveService = (index: number) => {
    setAttendance((current) => ({
      ...current,
      services: current.services.filter((_, serviceIndex) => serviceIndex !== index),
    }));
    setSaved(false);
  };

  // Quantidade aceita decimais (ex: 0.75 ml de um medicamento) - ver
  // AttendanceSupply.quantity/comentário no schema.
  const newSupplyQuantityValid =
    Number.isFinite(Number(newSupplyQuantity)) && Number(newSupplyQuantity) > 0;

  const newSupplyCustomValid =
    newSupplyCustomName.trim() !== "" &&
    Number.isFinite(Number(newSupplyCustomCost)) &&
    Number(newSupplyCustomCost) >= 0;

  const canAddSupply =
    newSupplyQuantityValid &&
    (newSupplyMode === "estoque" ? Boolean(newSupplyItemId) : newSupplyCustomValid);

  const handleAddSupply = () => {
    if (!canAddSupply) return;

    if (newSupplyMode === "avulso") {
      // Insumo digitado na hora, nao cadastrado no estoque - sem merge por
      // nome (cada lancamento fica numa linha propria).
      setAttendance((current) => ({
        ...current,
        supplies: [
          ...current.supplies,
          {
            inventoryItemId: null,
            customName: newSupplyCustomName.trim(),
            customUnit: newSupplyCustomUnit.trim(),
            unitCost: newSupplyCustomCost,
            clientPrice: "",
            quantity: newSupplyQuantity,
          },
        ],
      }));
    } else {
      setAttendance((current) => {
        const existingIndex = current.supplies.findIndex(
          (supply) => supply.inventoryItemId === newSupplyItemId,
        );

        if (existingIndex === -1) {
          return {
            ...current,
            supplies: [
              ...current.supplies,
              { inventoryItemId: newSupplyItemId, customName: "", customUnit: "", unitCost: "", clientPrice: "", quantity: newSupplyQuantity },
            ],
          };
        }

        const updatedSupplies = [...current.supplies];
        const previousQuantity = Number(updatedSupplies[existingIndex].quantity) || 0;
        updatedSupplies[existingIndex] = {
          ...updatedSupplies[existingIndex],
          quantity: String(previousQuantity + Number(newSupplyQuantity)),
        };

        return { ...current, supplies: updatedSupplies };
      });
    }

    setNewSupplyItemId("");
    setNewSupplyCustomName("");
    setNewSupplyCustomUnit("");
    setNewSupplyCustomCost("");
    setNewSupplyQuantity("1");
    setSaved(false);
  };

  const handleRemoveSupply = (index: number) => {
    setAttendance((current) => ({
      ...current,
      supplies: current.supplies.filter((_, supplyIndex) => supplyIndex !== index),
    }));
    setSaved(false);
  };

  const canEditOrCancel = status !== "FINALIZADA" && status !== "CANCELADA";
  const canRecordAttendance = status === "ABERTA";

  const handleDelete = async () => {
    await deleteVisit.mutateAsync(visit.id);
    navigate("/visits");
  };

  const handleCancelVisit = async () => {
    await updateVisit.mutateAsync({ id: visit.id, input: { status: "CANCELADA" } });
    setStatus("CANCELADA");
    setCancelOpen(false);
  };

  const describeError = (err: unknown) =>
    err instanceof ApiError ? err.message : "Não foi possível atualizar a visita. Tente novamente.";

  const handleStartVisit = async () => {
    setStatusError(null);
    try {
      await updateVisit.mutateAsync({ id: visit.id, input: { status: "ABERTA" } });
      setStatus("ABERTA");
    } catch (err) {
      setStatusError(describeError(err));
    }
  };

  const handleDownloadPdf = async () => {
    setPdfError(false);
    setDownloadingPdf(true);

    try {
      await downloadFromApi(`/visits/${visit.id}/pdf`, `atendimento-${visit.id}.pdf`);
    } catch {
      setPdfError(true);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Finalizar bloqueia a edicao do atendimento - antes, o que estava
  // digitado e ainda nao salvo era perdido sem aviso (e ficava fora do PDF).
  // Agora salva antes de finalizar.
  const handleFinishVisit = async () => {
    setStatusError(null);
    if (isDirty && selectedAnimalId) {
      try {
        await handleSave();
      } catch {
        setStatusError("Não foi possível salvar o atendimento antes de finalizar. Corrija e tente de novo.");
        return;
      }
    }
    try {
      await updateVisit.mutateAsync({ id: visit.id, input: { status: "FINALIZADA" } });
      setStatus("FINALIZADA");
    } catch (err) {
      setStatusError(describeError(err));
      return;
    }
    handleDownloadPdf();
  };

  const handleChange = (field: keyof AnimalAttendance, value: string) => {
    setAttendance((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  };

  const handleSelectAnimal = (animalId: string) => {
    if (animalId === selectedAnimalId) return;
    // Trocar de animal recarrega o formulario do servidor - sem isso, o que
    // foi digitado pro animal atual sumia sem aviso.
    if (
      isDirty &&
      canRecordAttendance &&
      !window.confirm("Há alterações não salvas no atendimento deste animal. Descartar e trocar de animal?")
    ) {
      return;
    }
    setSelectedAnimalId(animalId);
    setSaved(false);
  };

  const handleSave = async () => {
    if (!selectedAnimalId) return;

    const { services, supplies, ...rest } = attendance;

    await saveAttendance.mutateAsync({
      visitId: visit.id,
      animalId: selectedAnimalId,
      input: {
        ...rest,
        // Mantem servicos so com descricao - o valor pode ficar vazio
        // (pendente) quando quem esta salvando e um VETERINARIO.
        services: services
          .filter((service) => service.description.trim() !== "")
          .map((service) => ({
            id: service.id ?? undefined,
            description: service.description.trim(),
            value: service.value,
            installmentsCount: Number(service.installmentsCount) || 1,
            firstDueDate: service.firstDueDate || undefined,
            catalogId: service.catalogId ?? undefined,
            isKm: service.isKm,
            kmDistance: service.kmDistance || undefined,
            kmMergedNote: service.kmMergedNote || undefined,
          })),
        supplies: supplies
          .filter(
            (supply) =>
              Number(supply.quantity) > 0 && (supply.inventoryItemId || supply.customName.trim() !== ""),
          )
          .map((supply) => ({
            inventoryItemId: supply.inventoryItemId || undefined,
            customName: supply.inventoryItemId ? undefined : supply.customName.trim(),
            customUnit: supply.inventoryItemId ? undefined : supply.customUnit.trim() || undefined,
            unitCost: supply.inventoryItemId ? undefined : supply.unitCost,
            quantity: Number(supply.quantity),
          })),
      },
    });

    setSaved(true);
  };

  const handleCreatePrescription = async () => {
    if (!selectedAnimalId) return;

    // Salva o atendimento antes de sair da tela pra criar a receita - sem
    // isso, tudo que foi digitado aqui se perdia: ao voltar, o formulario
    // so recarrega o que estiver salvo no servidor.
    if (canRecordAttendance) {
      setCreatingPrescription(true);
      try {
        await handleSave();
      } catch {
        setCreatingPrescription(false);
        return;
      }
      setCreatingPrescription(false);
    }

    const params = new URLSearchParams({
      clientId: visit.clientId,
      animalId: selectedAnimalId,
      visitId: visit.id,
    });

    navigate(`/prescriptions/new?${params.toString()}`);
  };

  return (
    <Box sx={{ width: "100%", pb: { xs: 3, md: 0 } }}>
      {/* Cabeçalho */}
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/visits")} sx={{ mb: 1 }}>
          Voltar para visitas
        </Button>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            gap: 1,
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Atendimento
          </Typography>

          <Chip label={`Visita #${visit.id}`} size="small" color="primary" />
        </Box>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Registre o atendimento realizado durante a visita.
        </Typography>
      </Box>

      {/* Informações da visita */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="overline" color="text.secondary">
              Cliente
            </Typography>

            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {client?.name ?? "Cliente não encontrado"}
            </Typography>

            {client && (
              <Typography color="text.secondary">
                Responsável: {client.responsible}
              </Typography>
            )}

            <Divider sx={{ my: 1 }} />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 0.5, sm: 3 }}
              sx={{ alignItems: { xs: "flex-start", sm: "center" } }}
            >
              <Typography variant="body2">
                <strong>Data:</strong> {formatDateBR(visit.date)}
              </Typography>

              <Typography variant="body2">
                <strong>Horário:</strong> {visit.time}
              </Typography>

              <Chip
                label={getVisitStatusLabel(status)}
                color={getVisitStatusColor(status)}
                size="small"
              />
            </Stack>

            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {status === "AGENDADA" && (
                <Button
                  variant="contained"
                  size="small"
                  color="success"
                  startIcon={<PlayArrowIcon />}
                  onClick={handleStartVisit}
                  disabled={updateVisit.isPending}
                >
                  Iniciar atendimento
                </Button>
              )}

              {status === "ABERTA" && (
                <Button
                  variant="contained"
                  size="small"
                  color="success"
                  startIcon={<TaskAltIcon />}
                  onClick={handleFinishVisit}
                  disabled={updateVisit.isPending || saveAttendance.isPending}
                >
                  Finalizar atendimento
                </Button>
              )}

              {status === "FINALIZADA" && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<DownloadIcon />}
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                >
                  {downloadingPdf ? "Gerando PDF..." : "Baixar PDF"}
                </Button>
              )}

              {canEditOrCancel && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/visits/${visit.id}/edit`)}
                >
                  Editar
                </Button>
              )}

              {canEditOrCancel && (
                <Button
                  variant="outlined"
                  size="small"
                  color="warning"
                  startIcon={<CancelIcon />}
                  onClick={() => setCancelOpen(true)}
                >
                  Cancelar visita
                </Button>
              )}

              {isAdmin && (
                <Button
                  variant="outlined"
                  size="small"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Excluir
                </Button>
              )}
            </Stack>

            {status === "AGENDADA" && (
              <Typography variant="body2" color="text.secondary">
                Clique em "Iniciar atendimento" para liberar o registro do atendimento e a
                prescrição.
              </Typography>
            )}

            {statusError && (
              <Typography variant="body2" sx={{ color: "error.main" }}>
                {statusError}
              </Typography>
            )}

            {pdfError && (
              <Typography variant="body2" sx={{ color: "error.main" }}>
                Não foi possível gerar o PDF do atendimento. Tente novamente.
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir visita?"
        description="Tem certeza que deseja excluir esta visita? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Cancelar visita?"
        description="Tem certeza que deseja cancelar esta visita? Ela ficará marcada como cancelada."
        confirmLabel="Cancelar visita"
        destructive
        onConfirm={handleCancelVisit}
        onCancel={() => setCancelOpen(false)}
      />

      {/* Animais da visita */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={2}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animais da visita
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Selecione o animal que será atendido.
              </Typography>
            </Box>

            <Stack spacing={1}>
              {animals.map((animal) => {
                const isSelected = animal.id === selectedAnimalId;

                return (
                  <Box
                    key={animal.id}
                    onClick={() => handleSelectAnimal(animal.id)}
                    sx={{
                      border: "1px solid",
                      borderColor: isSelected ? "primary.main" : "divider",
                      borderRadius: 2,
                      p: 1.5,
                      cursor: "pointer",
                      backgroundColor: isSelected ? "action.selected" : "transparent",
                      transition: "background-color 0.15s ease, border-color 0.15s ease",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: isSelected ? "primary.main" : "action.hover",
                          color: isSelected ? "primary.contrastText" : "text.secondary",
                          flexShrink: 0,
                        }}
                      >
                        <PetsIcon />
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.identification} • {formatSpecies(animal.species)}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {animal.breed}
                        </Typography>
                      </Box>

                      {isSelected && <CheckCircleIcon color="primary" />}
                    </Box>
                  </Box>
                );
              })}

              {animals.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Nenhum animal vinculado a esta visita.
                </Typography>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Atendimento do animal */}
      {selectedAnimal && (
        <Card>
          <CardContent>
            <Stack spacing={3}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Atendimento
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {selectedAnimal.name} • {selectedAnimal.identification}
                </Typography>
              </Box>

              <Divider />

              {!canRecordAttendance && (
                <Typography variant="body2" color="text.secondary">
                  {status === "AGENDADA"
                    ? 'A visita ainda não foi iniciada. Clique em "Iniciar atendimento" acima para poder registrar.'
                    : "Esta visita já foi encerrada, o atendimento não pode mais ser editado."}
                </Typography>
              )}

              <TextField
                fullWidth
                label="Queixa / motivo da visita"
                multiline
                minRows={3}
                value={attendance.complaint}
                onChange={(event) => handleChange("complaint", event.target.value)}
                placeholder="Descreva o motivo do atendimento..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Observações"
                multiline
                minRows={4}
                value={attendance.observations}
                onChange={(event) => handleChange("observations", event.target.value)}
                placeholder="Registre as observações realizadas durante o atendimento..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Diagnóstico"
                multiline
                minRows={3}
                value={attendance.diagnosis}
                onChange={(event) => handleChange("diagnosis", event.target.value)}
                placeholder="Informe o diagnóstico..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Procedimentos realizados"
                multiline
                minRows={3}
                value={attendance.procedures}
                onChange={(event) => handleChange("procedures", event.target.value)}
                placeholder="Informe os procedimentos realizados..."
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Recomendações"
                multiline
                minRows={3}
                value={attendance.recommendations}
                onChange={(event) => handleChange("recommendations", event.target.value)}
                placeholder="Informe as recomendações para o cliente..."
                disabled={!canRecordAttendance}
              />

              <Divider />

              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Avaliação Locomotora
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Campos opcionais do exame locomotor realizado no atendimento.
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Dente"
                multiline
                minRows={2}
                value={attendance.dente}
                onChange={(event) => handleChange("dente", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Trote Frio"
                multiline
                minRows={2}
                value={attendance.troteFrio}
                onChange={(event) => handleChange("troteFrio", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Trote em Círculo"
                multiline
                minRows={2}
                value={attendance.troteCirculo}
                onChange={(event) => handleChange("troteCirculo", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Palpações (tendões, ligamentos e coluna)"
                multiline
                minRows={2}
                value={attendance.palpacoes}
                onChange={(event) => handleChange("palpacoes", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Flexões"
                multiline
                minRows={2}
                value={attendance.flexoes}
                onChange={(event) => handleChange("flexoes", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <TextField
                fullWidth
                label="Trabalho Montado"
                multiline
                minRows={2}
                value={attendance.trabalhoMontado}
                onChange={(event) => handleChange("trabalhoMontado", event.target.value)}
                disabled={!canRecordAttendance}
              />

              <Divider />

              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Valor e insumos
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {!isAdmin
                    ? "Apenas o administrador pode definir o valor dos serviços. Lance a descrição - o valor fica pendente até o fechamento."
                    : "O valor do atendimento gera uma cobrança automática no Financeiro."}
                </Typography>
              </Box>

              <Box>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Serviços / procedimentos</Typography>

                {serviceCatalog.length > 0 && (
                  <TextField
                    fullWidth
                    select
                    label="Serviço do catálogo (valor fixo, opcional)"
                    value={newServiceCatalogId}
                    onChange={(event) => handleSelectCatalogService(event.target.value)}
                    disabled={!canRecordAttendance}
                    sx={{ mb: 1.5 }}
                  >
                    <MenuItem value="">Nenhum — serviço avulso</MenuItem>
                    {serviceCatalog.map((item) => (
                      <MenuItem key={item.id} value={item.id}>
                        {/* Valores so aparecem pro ADMIN - o veterinario via o
                            preco de cada servico do catalogo aqui. */}
                        {isAdmin ? `${item.name} (${formatCurrency(item.price)})` : item.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 1.5 }}>
                  <TextField
                    fullWidth
                    label="Descrição do serviço"
                    value={newServiceDescription}
                    onChange={(event) => setNewServiceDescription(event.target.value)}
                    placeholder="Ex: Consulta, Vacinação, Curativo..."
                    disabled={!canRecordAttendance || Boolean(newServiceCatalogId)}
                  />

                  {isAdmin && !newServiceCatalogId && (
                    <TextField
                      type="number"
                      label="Valor (R$)"
                      value={newServiceValue}
                      onChange={(event) => setNewServiceValue(event.target.value)}
                      error={newServiceValue !== "" && !newServiceValueValid}
                      disabled={!canRecordAttendance}
                      sx={{ width: { xs: "100%", sm: 160 } }}
                    />
                  )}

                  {isAdmin && newServiceCatalogId && (
                    <TextField
                      label="Valor (R$)"
                      value={formatCurrency(newServiceValue || 0)}
                      disabled
                      sx={{ width: { xs: "100%", sm: 160 } }}
                    />
                  )}

                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAddService}
                    disabled={
                      !canRecordAttendance ||
                      !newServiceDescription.trim() ||
                      !newServiceValueValid ||
                      !newServiceInstallmentsValid
                    }
                    sx={{ minWidth: { sm: 140 } }}
                  >
                    Adicionar
                  </Button>
                </Stack>

                {isAdmin && !newServiceCatalogId && newServiceValue !== "" && (
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 1.5 }}>
                    <TextField
                      type="number"
                      label="Parcelas"
                      value={newServiceInstallments}
                      onChange={(event) => setNewServiceInstallments(event.target.value)}
                      error={!newServiceInstallmentsValid}
                      disabled={!canRecordAttendance}
                      sx={{ width: { xs: "100%", sm: 120 } }}
                    />

                    {Number(newServiceInstallments) > 1 && (
                      <TextField
                        type="date"
                        label="Vencimento da 1ª parcela"
                        value={newServiceFirstDueDate}
                        onChange={(event) => setNewServiceFirstDueDate(event.target.value)}
                        disabled={!canRecordAttendance}
                        slotProps={{ inputLabel: { shrink: true } }}
                        sx={{ width: { xs: "100%", sm: 220 } }}
                      />
                    )}
                  </Stack>
                )}

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 1.5 }}>
                  <TextField
                    type="number"
                    label="Km rodado (opcional)"
                    value={newKmDistance}
                    onChange={(event) => setNewKmDistance(event.target.value)}
                    disabled={!canRecordAttendance}
                    helperText="O valor em R$ é definido depois pelo admin, sem aparecer como linha separada na fatura."
                    sx={{ width: { xs: "100%", sm: 220 } }}
                  />

                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAddKm}
                    disabled={!canRecordAttendance || !newKmDistanceValid}
                    sx={{ minWidth: { sm: 160 }, height: 56 }}
                  >
                    Registrar km
                  </Button>
                </Stack>

                {attendance.services.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Nenhum serviço lançado neste atendimento.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {attendance.services.map((service, index) => (
                      <Box
                        key={`${service.description}-${index}`}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                          p: 1.25,
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600 }}>
                            {service.isKm ? `Km rodado — ${service.kmDistance || "?"} km` : service.description}
                            {service.catalogId && (
                              <Chip label="Catálogo" size="small" sx={{ ml: 1 }} />
                            )}
                          </Typography>

                          {service.isKm && service.kmMergedNote && (
                            <Typography variant="body2" color="text.secondary">
                              {service.kmMergedNote}
                            </Typography>
                          )}

                          {!service.isKm && service.value !== "" && Number(service.installmentsCount) > 1 && (
                            <Typography variant="body2" color="text.secondary">
                              Parcelado em {service.installmentsCount}x
                              {service.firstDueDate
                                ? ` a partir de ${formatDateBR(service.firstDueDate)}`
                                : ""}
                            </Typography>
                          )}
                        </Box>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          {isAdmin && (
                            service.isKm ? (
                              service.value !== "" ? (
                                <Typography>{formatCurrency(service.value)}</Typography>
                              ) : (
                                <Chip label="Aguardando valor (admin)" size="small" color="warning" variant="outlined" />
                              )
                            ) : service.value !== "" ? (
                              <Typography>{formatCurrency(service.value)}</Typography>
                            ) : (
                              <Chip label="Valor pendente" size="small" color="warning" variant="outlined" />
                            )
                          )}

                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleRemoveService(index)}
                            disabled={!canRecordAttendance}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>
                    ))}

                    {isAdmin && (
                      <Typography sx={{ fontWeight: 700, textAlign: "right" }}>
                        Total dos serviços: {formatCurrency(totalServiceValue)}
                        {hasPendingServices && " (+ valores pendentes)"}
                      </Typography>
                    )}
                  </Stack>
                )}
              </Box>

              <Box>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Insumos utilizados</Typography>

                <TextField
                  select
                  label="Tipo de insumo"
                  value={newSupplyMode}
                  onChange={(event) => setNewSupplyMode(event.target.value as "estoque" | "avulso")}
                  disabled={!canRecordAttendance}
                  sx={{ mb: 1.5, width: { xs: "100%", sm: 260 } }}
                >
                  <MenuItem value="estoque">Cadastrado no estoque</MenuItem>
                  <MenuItem value="avulso">Avulso (não cadastrado)</MenuItem>
                </TextField>

                {newSupplyMode === "estoque" ? (
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 1.5 }}>
                    <TextField
                      fullWidth
                      select
                      label="Item do estoque"
                      value={newSupplyItemId}
                      onChange={(event) => setNewSupplyItemId(event.target.value)}
                      disabled={!canRecordAttendance}
                    >
                      <MenuItem value="">Selecione um item</MenuItem>

                      {inventoryItems.map((item) => (
                        <MenuItem key={item.id} value={item.id}>
                          {item.name} ({item.quantity} {item.unit} em estoque)
                          {isAdmin && ` - ${formatCurrency(inventoryUnitPrice(item))}/${item.unit || "un"}`}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      type="number"
                      label="Quantidade"
                      value={newSupplyQuantity}
                      onChange={(event) => setNewSupplyQuantity(event.target.value)}
                      error={newSupplyQuantity !== "" && !newSupplyQuantityValid}
                      helperText="Aceita decimal (ex: 0.75 ml)."
                      disabled={!canRecordAttendance}
                      sx={{ width: { xs: "100%", sm: 140 } }}
                    />

                    <Button
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={handleAddSupply}
                      disabled={!canRecordAttendance || !canAddSupply}
                      sx={{ minWidth: { sm: 140 } }}
                    >
                      Adicionar
                    </Button>
                  </Stack>
                ) : (
                  <Stack spacing={1.5} sx={{ mb: 1.5 }}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                      <TextField
                        fullWidth
                        label="Nome do insumo"
                        value={newSupplyCustomName}
                        onChange={(event) => setNewSupplyCustomName(event.target.value)}
                        placeholder="Ex: Medicamento trazido pelo cliente"
                        disabled={!canRecordAttendance}
                      />

                      <TextField
                        label="Unidade"
                        value={newSupplyCustomUnit}
                        onChange={(event) => setNewSupplyCustomUnit(event.target.value)}
                        placeholder="Ex: ml, un"
                        disabled={!canRecordAttendance}
                        sx={{ width: { xs: "100%", sm: 140 } }}
                      />
                    </Stack>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                      <TextField
                        type="number"
                        label="Quantidade"
                        value={newSupplyQuantity}
                        onChange={(event) => setNewSupplyQuantity(event.target.value)}
                        error={newSupplyQuantity !== "" && !newSupplyQuantityValid}
                        helperText="Aceita decimal (ex: 0.75 ml)."
                        disabled={!canRecordAttendance}
                        sx={{ width: { xs: "100%", sm: 140 } }}
                      />

                      <TextField
                        type="number"
                        label="Custo unitário (R$)"
                        value={newSupplyCustomCost}
                        onChange={(event) => setNewSupplyCustomCost(event.target.value)}
                        error={newSupplyCustomCost !== "" && !newSupplyCustomValid}
                        disabled={!canRecordAttendance}
                        sx={{ width: { xs: "100%", sm: 160 } }}
                      />

                      <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAddSupply}
                        disabled={!canRecordAttendance || !canAddSupply}
                        sx={{ minWidth: { sm: 140 } }}
                      >
                        Adicionar
                      </Button>
                    </Stack>
                  </Stack>
                )}

                {attendance.supplies.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Nenhum insumo registrado neste atendimento.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {attendance.supplies.map((supply, index) => {
                      const item = supply.inventoryItemId ? getInventoryItem(supply.inventoryItemId) : undefined;
                      const quantity = Number(supply.quantity) || 0;
                      const unitCost = getSupplyUnitPrice(supply);
                      const subtotal = quantity * unitCost;
                      const name = supply.inventoryItemId
                        ? item?.name ?? "Item removido do estoque"
                        : supply.customName || "Insumo avulso";
                      const unit = supply.inventoryItemId ? item?.unit ?? "un" : supply.customUnit || "un";

                      return (
                        <Box
                          key={index}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1,
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 2,
                            p: 1.25,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 600 }}>
                              {name}
                              {!supply.inventoryItemId && (
                                <Chip label="Avulso" size="small" sx={{ ml: 1 }} />
                              )}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                              {isAdmin
                                ? `${quantity} ${unit} × ${formatCurrency(unitCost)} = ${formatCurrency(subtotal)}`
                                : `${quantity} ${unit}`}
                            </Typography>
                          </Box>

                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleRemoveSupply(index)}
                            disabled={!canRecordAttendance}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      );
                    })}

                    {isAdmin && (
                      <Typography sx={{ fontWeight: 700, textAlign: "right" }}>
                        Valor dos insumos: {formatCurrency(totalSupplyCost)}
                      </Typography>
                    )}
                  </Stack>
                )}
              </Box>

              {isAdmin && (
                <Typography variant="h6" sx={{ fontWeight: 700, textAlign: "right" }}>
                  Total do atendimento: {formatCurrency(grandTotal)}
                  {hasPendingServices && " + pendências"}
                </Typography>
              )}

              <Box>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>
                  Receitas deste atendimento
                </Typography>

                {animalPrescriptions.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Nenhuma receita criada ainda para {selectedAnimal.name} nesta visita.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {animalPrescriptions.map((prescription) => (
                      <Box
                        key={prescription.id}
                        onClick={() => navigate(`/prescriptions/${prescription.id}`)}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                          p: 1.25,
                          cursor: "pointer",
                          "&:hover": { backgroundColor: "action.hover" },
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600 }}>
                            {formatDateBR(prescription.date)} • {prescription.veterinarian}
                          </Typography>

                          <Typography variant="body2" color="text.secondary">
                            {prescription.medications.length}{" "}
                            {prescription.medications.length === 1 ? "medicamento" : "medicamentos"}
                          </Typography>
                        </Box>

                        <ReceiptLongIcon color="action" fontSize="small" />
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  startIcon={<SaveIcon />}
                  onClick={() => {
                    // O erro ja aparece abaixo (saveAttendance.isError).
                    handleSave().catch(() => undefined);
                  }}
                  disabled={!canRecordAttendance || saveAttendance.isPending}
                  sx={{ minHeight: 52 }}
                >
                  {saveAttendance.isPending ? "Salvando..." : "Salvar atendimento"}
                </Button>

                <Button
                  variant="outlined"
                  size="large"
                  fullWidth
                  startIcon={<ReceiptLongIcon />}
                  onClick={handleCreatePrescription}
                  disabled={creatingPrescription || saveAttendance.isPending}
                  sx={{ minHeight: 52 }}
                >
                  {creatingPrescription ? "Salvando atendimento..." : "Criar receita"}
                </Button>
              </Stack>

              {saved && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    backgroundColor: "success.light",
                    color: "success.dark",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Atendimento salvo.
                  </Typography>
                </Box>
              )}

              {saveAttendance.isError && (
                <Typography variant="body2" sx={{ color: "error.main" }}>
                  {saveAttendance.error instanceof ApiError
                    ? saveAttendance.error.message
                    : "Não foi possível salvar o atendimento. Tente novamente."}
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
