import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewPrescriptionInput, Prescription } from "../../types/prescription";

const KEY = "prescriptions";

function normalize(prescription: Prescription): Prescription {
  return { ...prescription, visitId: prescription.visitId ?? "" };
}

export function usePrescriptionsQuery(params?: {
  clientId?: string;
  animalId?: string;
  visitId?: string;
}) {
  const search = new URLSearchParams();
  if (params?.clientId) search.set("clientId", params.clientId);
  if (params?.animalId) search.set("animalId", params.animalId);
  if (params?.visitId) search.set("visitId", params.visitId);
  const query = search.toString();

  return useQuery({
    queryKey: [KEY, params ?? {}],
    queryFn: async () => {
      const data = await api.get<Prescription[]>(`/prescriptions${query ? `?${query}` : ""}`);
      return data.map(normalize);
    },
  });
}

export function usePrescriptionQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: async () => normalize(await api.get<Prescription>(`/prescriptions/${id}`)),
    enabled: Boolean(id),
  });
}

export function useCreatePrescriptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewPrescriptionInput) => api.post<Prescription>("/prescriptions", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdatePrescriptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewPrescriptionInput> }) =>
      api.put<Prescription>(`/prescriptions/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeletePrescriptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/prescriptions/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
