import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewSystemUserInput, SystemUser } from "../../types/user";

const KEY = "users";

export type NewSystemUserWithPassword = NewSystemUserInput & { password: string };
export type UpdateSystemUserInput = Partial<NewSystemUserInput> & { password?: string };

export function useSystemUsersQuery() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api.get<SystemUser[]>("/users"),
  });
}

export function useSystemUserQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => api.get<SystemUser>(`/users/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateSystemUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewSystemUserWithPassword) => api.post<SystemUser>("/users", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateSystemUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateSystemUserInput }) =>
      api.put<SystemUser>(`/users/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
    },
  });
}

export function useDeleteSystemUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/users/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}
