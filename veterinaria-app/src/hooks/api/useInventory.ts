import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type {
  InventoryItem,
  InventoryItemPurchase,
  NewInventoryItemInput,
  NewInventoryItemPurchaseInput,
} from "../../types/inventory";

const KEY = "inventory";

export function useInventoryQuery() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api.get<InventoryItem[]>("/inventory"),
  });
}

export function useInventoryItemQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<InventoryItem>(`/inventory/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateInventoryItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewInventoryItemInput) => api.post<InventoryItem>("/inventory", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateInventoryItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewInventoryItemInput> }) =>
      api.put<InventoryItem>(`/inventory/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteInventoryItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/inventory/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

// ---- Compras deste item (Estoque + Compras fundidos, ver types/inventory.ts) ----

export function useInventoryItemPurchasesQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id, "purchases"],
    queryFn: () => api.get<InventoryItemPurchase[]>(`/inventory/${id}/purchases`),
    enabled: Boolean(id),
  });
}

export function useCreateInventoryItemPurchaseMutation(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewInventoryItemPurchaseInput) =>
      api.post(`/inventory/${id}/purchases`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, id] });
      queryClient.invalidateQueries({ queryKey: [KEY, id, "purchases"] });
    },
  });
}
