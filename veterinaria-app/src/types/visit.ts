export type VisitStatus = 'AGENDADA' | 'ABERTA' | 'FINALIZADA' | 'CANCELADA';

export interface Visit {
  id: string;
  clientId: string;
  animalIds: string[];
  date: string;
  time: string;
  type: string;
  notes: string;
  status: VisitStatus;
}

export type NewVisitInput = Omit<Visit, 'id' | 'status'> & {
  status?: VisitStatus;
};

export interface AttendanceSupply {
  id: string;
  inventoryItemId: string;
  quantity: number;
  unitCost: string;
}

export interface AttendanceSupplyInput {
  inventoryItemId: string;
  quantity: number;
}

export interface AttendanceServiceInstallment {
  id: string;
  number: number;
  dueDate: string;
  amount: string;
  transactionId: string | null;
}

export interface AttendanceService {
  id: string;
  description: string;
  // Fica `null` quando um VETERINARIO lançou o serviço: o valor só pode ser
  // preenchido por um ADMIN (no atendimento, ou depois no fechamento do mês).
  value: string | null;
  // Parcelamento (mesmo padrão de Charge): quando > 1, o valor é dividido em
  // N parcelas mensais a partir de `firstDueDate`, cada uma virando sua
  // própria transação no Financeiro.
  installmentsCount: number;
  firstDueDate: string | null;
  installments: AttendanceServiceInstallment[];
}

export interface AttendanceServiceInput {
  description: string;
  value: string;
  installmentsCount?: number;
  firstDueDate?: string;
}

export interface VisitAttendance {
  id: string;
  visitId: string;
  animalId: string;
  complaint: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
  // Avaliação locomotora - campos de texto livre.
  dente: string;
  troteFrio: string;
  troteCirculo: string;
  palpacoes: string;
  flexoes: string;
  trabalhoMontado: string;
  services: AttendanceService[];
  supplies: AttendanceSupply[];
}

export type VisitAttendanceInput = Omit<
  VisitAttendance,
  'id' | 'visitId' | 'animalId' | 'services' | 'supplies'
> & {
  services: AttendanceServiceInput[];
  supplies: AttendanceSupplyInput[];
};
