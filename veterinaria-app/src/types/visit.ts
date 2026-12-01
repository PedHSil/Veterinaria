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
  // Ausente/null quando o insumo foi digitado na hora do atendimento (não
  // cadastrado no estoque) - nesse caso customName/customUnit vêm
  // preenchidos.
  inventoryItemId: string | null;
  customName: string | null;
  customUnit: string | null;
  quantity: number;
  unitCost: string;
  clientPrice: string;
}

export interface AttendanceSupplyInput {
  inventoryItemId?: string | null;
  customName?: string | null;
  customUnit?: string | null;
  unitCost?: string | null;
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
  // Serviço vindo do catálogo (catalogId) já sai com valor preenchido, de
  // qualquer papel. Quilometragem (isKm) fica pendente até o admin resolver
  // na tela Financeiro, e o valor nunca vira transação própria.
  value: string | null;
  // Parcelamento (mesmo padrão de Charge): quando > 1, o valor é dividido em
  // N parcelas mensais a partir de `firstDueDate`, cada uma virando sua
  // própria transação no Financeiro.
  installmentsCount: number;
  firstDueDate: string | null;
  installments: AttendanceServiceInstallment[];
  // Presente quando o serviço veio do catálogo de valores fixos.
  catalogId?: string | null;
  // Quilometragem rodada - ver comentário no schema (AttendanceService).
  isKm?: boolean;
  kmDistance?: string | null;
  kmMergedNote?: string | null;
}

export interface AttendanceServiceInput {
  // Id do servico ja gravado (ausente num servico novo).
  id?: string;
  description: string;
  value: string;
  installmentsCount?: number;
  firstDueDate?: string;
  catalogId?: string | null;
  isKm?: boolean;
  kmDistance?: string | null;
  kmMergedNote?: string | null;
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
