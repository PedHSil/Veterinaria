import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewServiceCatalogItemInput, ServiceCatalogItem } from "../../types/inventory";

const KEY = "service-catalog";

// onlyActive=true é usado na hora de adicionar um serviço no atendimento
// (VisitDetails.tsx) - não faz sentido oferecer um serviço desativado. A
// tela de administração do catálogo busca tudo (inclusive inativos).
export function useServiceCatalogQuery(onlyActive = false) {
  return useQuery({
    queryKey: [KEY, { onlyActive }],
    queryFn: () =>
      api.get<ServiceCatalogItem[]>(`/service-catalog${onlyActive ? "?onlyActive=true" : ""}`),
  });
}

export function useCreateServiceCatalogItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewServiceCatalogItemInput) =>
      api.post<ServiceCatalogItem>("/service-catalog", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateServiceCatalogItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewServiceCatalogItemInput> }) =>
      api.put<ServiceCatalogItem>(`/service-catalog/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useDeleteServiceCatalogItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/service-catalog/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
