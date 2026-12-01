import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Client, NewClientInput } from "../../types/client";

const KEY = "clients";

export function useClientsQuery() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api.get<Client[]>("/clients"),
  });
}

export function useClientQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<Client>(`/clients/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewClientInput) => api.post<Client>("/clients", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewClientInput> }) =>
      api.put<Client>(`/clients/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/clients/${id}`),
    // Excluir o cliente apaga em cascata visitas, atendimentos, cobrancas e
    // receitas dele, e devolve insumos ao estoque - tudo isso precisa sair
    // do cache, senao as outras telas mostram registros que nao existem mais.
    onSuccess: () => {
      for (const key of [KEY, "animals", "visits", "visit-attendance", "visit-attendance-pending-services", "charges", "transactions", "inventory", "prescriptions"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
