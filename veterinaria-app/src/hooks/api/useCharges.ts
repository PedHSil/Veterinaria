import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Charge, NewChargeInput } from "../../types/charge";

const KEY = "charges";
const TRANSACTIONS_KEY = "transactions";

export function useChargesQuery(clientId?: string) {
  return useQuery({
    queryKey: clientId ? [KEY, { clientId }] : [KEY],
    queryFn: () => api.get<Charge[]>(clientId ? `/charges?clientId=${clientId}` : "/charges"),
  });
}

export function useChargeQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<Charge>(`/charges/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateChargeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewChargeInput) => api.post<Charge>("/charges", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      // Cada parcela da cobranca vira uma Transaction, entao o Financeiro
      // tambem precisa ser atualizado.
      queryClient.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
    },
  });
}

export function useDeleteChargeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/charges/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
    },
  });
}
