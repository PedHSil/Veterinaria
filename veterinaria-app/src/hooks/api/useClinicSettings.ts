import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { ClinicSettings, ClinicSettingsInput } from "../../types/clinicSettings";

const KEY = "clinic-settings";

export function useClinicSettingsQuery() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api.get<ClinicSettings>("/clinic-settings"),
  });
}

export function useUpdateClinicSettingsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ClinicSettingsInput) => api.put<ClinicSettings>("/clinic-settings", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
