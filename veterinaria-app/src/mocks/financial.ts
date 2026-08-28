import type { NewTransactionInput, Transaction } from '../types/financial';

export const transactionsMock: Transaction[] = [
  {
    id: '1',
    type: 'RECEITA',
    description: 'Atendimento - Fazenda Boa Vista',
    amount: '450',
    dueDate: '2026-08-20',
    clientId: '1',
    notes: '',
    status: 'PAGO',
  },
  {
    id: '2',
    type: 'RECEITA',
    description: 'Atendimento - Haras Primavera',
    amount: '620',
    dueDate: '2026-08-25',
    clientId: '2',
    notes: '',
    status: 'PENDENTE',
  },
  {
    id: '3',
    type: 'DESPESA',
    description: 'Compra de insumos - Distribuidora VetFarma',
    amount: '445',
    dueDate: '2026-08-05',
    clientId: '',
    notes: 'Referente à compra #1.',
    status: 'PAGO',
  },
  {
    id: '4',
    type: 'RECEITA',
    description: 'Atendimento - Fazenda Santa Maria',
    amount: '780',
    dueDate: '2026-08-10',
    clientId: '4',
    notes: '',
    status: 'ATRASADO',
  },
];

function nextId(): string {
  const max = transactionsMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getTransactionById(id: string | undefined): Transaction | undefined {
  if (!id) return undefined;

  return transactionsMock.find((item) => item.id === id);
}

export function addTransaction(input: NewTransactionInput): Transaction {
  const transaction: Transaction = {
    id: nextId(),
    status: 'PENDENTE',
    ...input,
  };

  transactionsMock.push(transaction);

  return transaction;
}

export function updateTransaction(
  id: string,
  input: Partial<Omit<Transaction, 'id'>>,
): Transaction | undefined {
  const transaction = getTransactionById(id);

  if (!transaction) return undefined;

  Object.assign(transaction, input);

  return transaction;
}

export function updateTransactionStatus(
  id: string,
  status: Transaction['status'],
): Transaction | undefined {
  const transaction = getTransactionById(id);

  if (!transaction) return undefined;

  transaction.status = status;

  return transaction;
}

export function getFinancialSummary() {
  const receitas = transactionsMock.filter((t) => t.type === 'RECEITA');
  const despesas = transactionsMock.filter((t) => t.type === 'DESPESA');

  const totalReceitas = receitas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalDespesas = despesas.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  return {
    totalReceitas,
    totalDespesas,
    saldo: totalReceitas - totalDespesas,
    pendentes: transactionsMock.filter((t) => t.status === 'PENDENTE' || t.status === 'ATRASADO').length,
  };
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteTransaction(id: string): boolean {
  const index = transactionsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  transactionsMock.splice(index, 1);

  return true;
}
