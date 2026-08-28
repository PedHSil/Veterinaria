export type TransactionType = 'RECEITA' | 'DESPESA';

export type TransactionStatus = 'PENDENTE' | 'PAGO' | 'ATRASADO';

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: string;
  dueDate: string;
  clientId: string;
  notes: string;
  status: TransactionStatus;
}

export type NewTransactionInput = Omit<Transaction, 'id' | 'status'> & {
  status?: TransactionStatus;
};
