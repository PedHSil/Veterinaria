import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewPurchaseExamInput, PurchaseExam, PurchaseExamListItem } from "../../types/purchaseExam";

const KEY = "purchaseExams";

export function usePurchaseExamsQuery(animalId?: string) {
  return useQuery({
    queryKey: animalId ? [KEY, { animalId }] : [KEY],
    queryFn: () =>
      api.get<PurchaseExamListItem[]>(
        animalId ? `/purchase-exams?animalId=${animalId}` : "/purchase-exams",
      ),
  });
}

export function usePurchaseExamQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<PurchaseExam>(`/purchase-exams/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreatePurchaseExamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewPurchaseExamInput) => api.post<PurchaseExam>("/purchase-exams", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdatePurchaseExamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewPurchaseExamInput> }) =>
      api.put<PurchaseExam>(`/purchase-exams/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeletePurchaseExamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/purchase-exams/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
