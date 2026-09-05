import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewPurchaseInput, Purchase } from "../../types/purchase";

const KEY = "purchases";

export function usePurchasesQuery() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api.get<Purchase[]>("/purchases"),
  });
}

export function usePurchaseQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<Purchase>(`/purchases/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreatePurchaseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewPurchaseInput) => api.post<Purchase>("/purchases", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdatePurchaseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewPurchaseInput> }) =>
      api.put<Purchase>(`/purchases/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeletePurchaseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/purchases/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
