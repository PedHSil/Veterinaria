import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewVisitInput, Visit } from "../../types/visit";

const KEY = "visits";

export function useVisitsQuery(clientId?: string) {
  return useQuery({
    queryKey: clientId ? [KEY, { clientId }] : [KEY],
    queryFn: () => api.get<Visit[]>(clientId ? `/visits?clientId=${encodeURIComponent(clientId)}` : "/visits"),
  });
}

/** Visitas de um animal - filtradas no servidor (antes a tela de detalhe do
 * animal baixava todas as visitas da clinica e filtrava no navegador). */
export function useAnimalVisitsQuery(animalId: string | undefined) {
  return useQuery({
    queryKey: [KEY, { animalId }],
    queryFn: () => api.get<Visit[]>(`/visits?animalId=${encodeURIComponent(animalId ?? "")}`),
    enabled: Boolean(animalId),
  });
}

export function useVisitQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<Visit>(`/visits/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewVisitInput) => api.post<Visit>("/visits", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewVisitInput> }) =>
      api.put<Visit>(`/visits/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/visits/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
