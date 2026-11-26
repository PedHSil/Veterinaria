import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { VisitAttendance, VisitAttendanceInput } from "../../types/visit";

const KEY = "visit-attendance";
const PENDING_KEY = "visit-attendance-pending-services";
const TRANSACTIONS_KEY = "transactions";
// Gravar um atendimento debita/devolve insumos do estoque.
const INVENTORY_KEY = "inventory";

export function useVisitAttendanceQuery(visitId: string | undefined, animalId: string | undefined) {
  return useQuery({
    queryKey: [KEY, visitId, animalId],
    queryFn: () => api.get<VisitAttendance | null>(`/visits/${visitId}/attendance/${animalId}`),
    enabled: Boolean(visitId) && Boolean(animalId),
  });
}

export function useSaveVisitAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      visitId,
      animalId,
      input,
    }: {
      visitId: string;
      animalId: string;
      input: VisitAttendanceInput;
    }) => api.put<VisitAttendance>(`/visits/${visitId}/attendance/${animalId}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.visitId, variables.animalId] });
      queryClient.invalidateQueries({ queryKey: [PENDING_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_KEY] });
    },
  });
}

export interface PendingAttendanceServiceTarget {
  id: string;
  description: string;
  value: string | null;
}

export interface PendingAttendanceService {
  id: string;
  description: string;
  attendanceId: string;
  visitId: string;
  visitDate: string;
  clientId: string;
  clientName: string;
  animalId: string;
  animalName: string;
  // Quilometragem rodada (ver AttendanceService no schema) - isKm=true muda
  // o fluxo de resolução: em vez de valor + parcelamento, o admin escolhe
  // um serviço já precificado do MESMO atendimento (eligibleTargets) pra
  // somar o valor (ver useFillKmValueMutation). Nunca vira transação
  // própria - o cliente não vê km como linha separada na fatura.
  isKm?: boolean;
  kmDistance?: string | null;
  eligibleTargets?: PendingAttendanceServiceTarget[];
}

/** Servicos de atendimento lançados por um VETERINARIO sem valor - so ADMIN
 * ve essa lista (usada na seção "Pendências" do Financeiro e no aviso da
 * Dashboard). `enabled` deixa quem consome decidir quando buscar - a rota é
 * admin-only no servidor, então a Dashboard só chama isso quando o usuário
 * logado é admin, pra não disparar um 403 pra veterinário. */
export function usePendingAttendanceServicesQuery(enabled: boolean = true) {
  return useQuery({
    queryKey: [PENDING_KEY],
    queryFn: () => api.get<PendingAttendanceService[]>("/visits/attendance/pending-services"),
    enabled,
  });
}

export function useFillAttendanceServiceValueMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      visitId,
      animalId,
      serviceId,
      value,
      installmentsCount,
      firstDueDate,
    }: {
      visitId: string;
      animalId: string;
      serviceId: string;
      value: string;
      installmentsCount?: number;
      firstDueDate?: string;
    }) =>
      api.patch<VisitAttendance>(`/visits/${visitId}/attendance/${animalId}/services/${serviceId}`, {
        value,
        installmentsCount,
        firstDueDate,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.visitId, variables.animalId] });
      queryClient.invalidateQueries({ queryKey: [PENDING_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
    },
  });
}

export function useFillKmValueMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      visitId,
      animalId,
      serviceId,
      value,
      targetServiceId,
    }: {
      visitId: string;
      animalId: string;
      serviceId: string;
      value: string;
      targetServiceId: string;
    }) =>
      api.patch<VisitAttendance>(`/visits/${visitId}/attendance/${animalId}/km/${serviceId}`, {
        value,
        targetServiceId,
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.visitId, variables.animalId] });
      queryClient.invalidateQueries({ queryKey: [PENDING_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
    },
  });
}
