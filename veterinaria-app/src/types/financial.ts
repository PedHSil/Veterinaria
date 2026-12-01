export type TransactionType = 'RECEITA' | 'DESPESA';

export type TransactionStatus = 'PENDENTE' | 'PAGO' | 'ATRASADO';

export type TransactionOrigin = 'ATENDIMENTO' | 'INSUMOS' | 'COBRANCA_AVULSA' | 'MENSALIDADE';

export interface TransactionAttendanceService {
  id: string;
  description: string;
  value: string | null;
  installmentsCount: number;
}

export interface TransactionAttendanceSupply {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  unitCost: string;
}

/** Presente quando a transação veio de um atendimento (origin ATENDIMENTO
 * ou INSUMOS) - dá pra tela de detalhe mostrar a visita/animal/itens que
 * geraram o valor, não só a descrição genérica. */
export interface TransactionAttendanceContext {
  visitId: string;
  visitDate: string;
  visitTime: string;
  visitType: string;
  animalId: string;
  animalName: string;
  complaint: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
  observations: string;
  services: TransactionAttendanceService[];
  supplies: TransactionAttendanceSupply[];
  // Presente quando esta transação específica é a parcela de um serviço
  // parcelado (mesmo padrão do chargeContext.installmentNumber/Count).
  installmentNumber: number | null;
  installmentsCount: number | null;
}

export interface TransactionChargeItem {
  animalId: string;
  animalName: string;
  value: string;
}

/** Presente quando a transação é a parcela de uma cobrança avulsa (origin
 * COBRANCA_AVULSA). */
export interface TransactionChargeContext {
  chargeId: string;
  title: string;
  notes: string;
  installmentNumber: number;
  installmentsCount: number;
  items: TransactionChargeItem[];
}

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: string;
  dueDate: string;
  clientId: string;
  notes: string;
  status: TransactionStatus;
  // Baixa do pagamento - vazios enquanto nao pago.
  paidAt?: string;
  paymentMethod?: string;
  // Animal da mensalidade por animal.
  animalId?: string | null;
  origin?: TransactionOrigin | null;
  attendanceContext?: TransactionAttendanceContext | null;
  chargeContext?: TransactionChargeContext | null;
}

export interface PayTransactionInput {
  paidAt: string;
  paymentMethod: string;
  // Ausente = valor total. Menor que o total = pagamento parcial (gera saldo).
  amount?: string;
}

export type NewTransactionInput = Omit<Transaction, 'id' | 'status' | 'origin' | 'paidAt' | 'paymentMethod' | 'animalId'> & {
  status?: TransactionStatus;
};
