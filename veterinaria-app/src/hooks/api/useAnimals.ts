import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Animal, NewAnimalInput } from "../../types/animal";

const KEY = "animals";

export function useAnimalsQuery(clientId?: string) {
  return useQuery({
    queryKey: clientId ? [KEY, { clientId }] : [KEY],
    queryFn: () => api.get<Animal[]>(clientId ? `/animals?clientId=${clientId}` : "/animals"),
  });
}

export function useAnimalQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<Animal>(`/animals/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateAnimalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewAnimalInput) => api.post<Animal>("/animals", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateAnimalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewAnimalInput> }) =>
      api.put<Animal>(`/animals/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteAnimalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/animals/${id}`),
    // Excluir o animal remove ele das visitas, apaga as receitas dele e
    // desvincula os exames de compra.
    onSuccess: () => {
      for (const key of [KEY, "visits", "prescriptions", "purchaseExams", "visit-attendance-pending-services"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
