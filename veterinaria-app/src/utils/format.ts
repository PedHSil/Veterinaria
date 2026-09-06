import type { AnimalSex, AnimalSpecies } from '../types/animal';
import type { ClientType } from '../types/client';
import type { VisitStatus } from '../types/visit';
import type { PrescriptionStatus } from '../types/prescription';
import type { PurchaseExamResult } from '../types/purchaseExam';
import type { PurchaseStatus } from '../types/purchase';
import type { TransactionStatus } from '../types/financial';
import type { InventoryCategory } from '../types/inventory';

const speciesLabels: Record<AnimalSpecies, string> = {
  BOVINO: 'Bovino',
  EQUINO: 'Equino',
  OVINO: 'Ovino',
  CAPRINO: 'Caprino',
  OUTRO: 'Outro',
};

const sexLabels: Record<AnimalSex, string> = {
  MACHO: 'Macho',
  FEMEA: 'Fêmea',
};

const clientTypeLabels: Record<ClientType, string> = {
  PESSOA_FISICA: 'Pessoa Física',
  PESSOA_JURIDICA: 'Pessoa Jurídica',
  PROPRIEDADE_RURAL: 'Propriedade Rural',
};

const visitStatusLabels: Record<VisitStatus, string> = {
  AGENDADA: 'Agendada',
  ABERTA: 'Em atendimento',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

const visitStatusColors: Record<
  VisitStatus,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  AGENDADA: 'warning',
  ABERTA: 'success',
  FINALIZADA: 'default',
  CANCELADA: 'error',
};

export function formatSpecies(species: string): string {
  return speciesLabels[species as AnimalSpecies] ?? species;
}

export function formatSex(sex: string): string {
  return sexLabels[sex as AnimalSex] ?? sex;
}

export function formatClientType(type: string): string {
  return clientTypeLabels[type as ClientType] ?? type;
}

export function getVisitStatusLabel(status: VisitStatus): string {
  return visitStatusLabels[status] ?? status;
}

export function getVisitStatusColor(status: VisitStatus) {
  return visitStatusColors[status] ?? 'default';
}

/** Recebe uma data ISO (yyyy-mm-dd) e devolve dd/mm/aaaa para exibição. */
export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';

  const [year, month, day] = isoDate.split('-');

  if (!year || !month || !day) return isoDate;

  return `${day}/${month}/${year}`;
}

/** Data de hoje no formato ISO (yyyy-mm-dd), usada para comparações e defaults. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Horário atual local no formato HH:mm, usado como default em visitas criadas na hora. */
export function nowTime(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  return `${hours}:${minutes}`;
}

const prescriptionStatusLabels: Record<PrescriptionStatus, string> = {
  ATIVA: 'Ativa',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

const prescriptionStatusColors: Record<
  PrescriptionStatus,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  ATIVA: 'success',
  FINALIZADA: 'default',
  CANCELADA: 'error',
};

export function getPrescriptionStatusLabel(status: PrescriptionStatus): string {
  return prescriptionStatusLabels[status] ?? status;
}

export function getPrescriptionStatusColor(status: PrescriptionStatus) {
  return prescriptionStatusColors[status] ?? 'default';
}

const purchaseExamResultLabels: Record<PurchaseExamResult, string> = {
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
};

const purchaseExamResultColors: Record<
  PurchaseExamResult,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  PENDENTE: 'warning',
  APROVADO: 'success',
  REPROVADO: 'error',
};

export function getPurchaseExamResultLabel(result: PurchaseExamResult): string {
  return purchaseExamResultLabels[result] ?? result;
}

export function getPurchaseExamResultColor(result: PurchaseExamResult) {
  return purchaseExamResultColors[result] ?? 'default';
}

const purchaseStatusLabels: Record<PurchaseStatus, string> = {
  PENDENTE: 'Pendente',
  RECEBIDA: 'Recebida',
  CANCELADA: 'Cancelada',
};

const purchaseStatusColors: Record<
  PurchaseStatus,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  PENDENTE: 'warning',
  RECEBIDA: 'success',
  CANCELADA: 'error',
};

export function getPurchaseStatusLabel(status: PurchaseStatus): string {
  return purchaseStatusLabels[status] ?? status;
}

export function getPurchaseStatusColor(status: PurchaseStatus) {
  return purchaseStatusColors[status] ?? 'default';
}

const transactionStatusLabels: Record<TransactionStatus, string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  ATRASADO: 'Atrasado',
};

const transactionStatusColors: Record<
  TransactionStatus,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  PENDENTE: 'warning',
  PAGO: 'success',
  ATRASADO: 'error',
};

export function getTransactionStatusLabel(status: TransactionStatus): string {
  return transactionStatusLabels[status] ?? status;
}

export function getTransactionStatusColor(status: TransactionStatus) {
  return transactionStatusColors[status] ?? 'default';
}

/** Formata um valor numérico (string ou number) como moeda BRL. */
export function formatCurrency(value: string | number): string {
  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric)) return 'R$ 0,00';

  return numeric.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const inventoryCategoryLabels: Record<InventoryCategory, string> = {
  MEDICAMENTO: 'Medicamento',
  VACINA: 'Vacina',
  MATERIAL: 'Material',
  OUTRO: 'Outro',
};

export function formatInventoryCategory(category: string): string {
  return inventoryCategoryLabels[category as InventoryCategory] ?? category;
}

