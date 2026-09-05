import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { VisitAttendance, VisitAttendanceInput } from "../../types/visit";

const KEY = "visit-attendance";

export function useVisitAttendanceQuery(visitId: string | undefined, animalId: string | undefined) {
  return useQuery({
    queryKey: [KEY, visitId, animalId],
    queryFn: () => api.get<VisitAttendance | null>(`/visits/${visitId}/attendance/${animalId}`),
    enabled: Boolean(visitId) && Boolean(animalId),
  });
}

export function useSaveVisitAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      visitId,
      animalId,
      input,
    }: {
      visitId: string;
      animalId: string;
      input: VisitAttendanceInput;
    }) => api.put<VisitAttendance>(`/visits/${visitId}/attendance/${animalId}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.visitId, variables.animalId] });
    },
  });
}
