import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type {
  ClinicalEvaluation,
  ClinicalEvaluationListItem,
  NewClinicalEvaluationInput,
} from "../../types/clinicalEvaluation";

const KEY = "clinicalEvaluations";

export function useClinicalEvaluationsQuery(animalId?: string) {
  return useQuery({
    queryKey: animalId ? [KEY, { animalId }] : [KEY],
    queryFn: () =>
      api.get<ClinicalEvaluationListItem[]>(
        animalId ? `/clinical-evaluations?animalId=${animalId}` : "/clinical-evaluations",
      ),
  });
}

export function useClinicalEvaluationQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<ClinicalEvaluation>(`/clinical-evaluations/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateClinicalEvaluationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewClinicalEvaluationInput) =>
      api.post<ClinicalEvaluation>("/clinical-evaluations", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateClinicalEvaluationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewClinicalEvaluationInput> }) =>
      api.put<ClinicalEvaluation>(`/clinical-evaluations/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteClinicalEvaluationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/clinical-evaluations/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
