import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { NewTransactionInput, PayTransactionInput, Transaction } from "../../types/financial";

const KEY = "transactions";

function normalize(transaction: Transaction): Transaction {
  return { ...transaction, clientId: transaction.clientId ?? "" };
}

export function useTransactionsQuery(clientId?: string) {
  return useQuery({
    queryKey: clientId ? [KEY, { clientId }] : [KEY],
    queryFn: async () => {
      const data = await api.get<Transaction[]>(
        clientId ? `/transactions?clientId=${clientId}` : "/transactions",
      );
      return data.map(normalize);
    },
  });
}

export function useTransactionQuery(id: string | undefined) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: async () => normalize(await api.get<Transaction>(`/transactions/${id}`)),
    enabled: Boolean(id),
  });
}

export function useCreateTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewTransactionInput) => api.post<Transaction>("/transactions", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useUpdateTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewTransactionInput> }) =>
      api.put<Transaction>(`/transactions/${id}`, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: [KEY, variables.id] });
      // Status/vencimento de parcela aparecem tambem no atendimento e na
      // cobranca avulsa de origem (ex: trava de "ja pago" na edicao).
      queryClient.invalidateQueries({ queryKey: ["visit-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["charges"] });
    },
  });
}

export function useDeleteTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/transactions/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
}

/** Baixa de pagamento com data, forma e valor (parcial gera saldo restante). */
export function usePayTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PayTransactionInput }) =>
      api.post<{ transaction: Transaction; remainder: Transaction | null }>(`/transactions/${id}/pay`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: ["visit-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["charges"] });
    },
  });
}
