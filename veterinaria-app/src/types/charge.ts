import type { Transaction } from './financial';

export interface ChargeItem {
  id: string;
  chargeId: string;
  animalId: string;
  value: string;
}

export interface ChargeInstallment {
  id: string;
  chargeId: string;
  number: number;
  dueDate: string;
  amount: string;
  transactionId: string | null;
  transaction: Transaction | null;
}

export interface Charge {
  id: string;
  title: string;
  clientId: string;
  notes: string;
  installmentsCount: number;
  firstDueDate: string;
  items: ChargeItem[];
  installments: ChargeInstallment[];
}

export interface ChargeItemInput {
  animalId: string;
  value: string;
}

export interface NewChargeInput {
  title: string;
  clientId: string;
  notes: string;
  installmentsCount: number;
  firstDueDate: string;
  items: ChargeItemInput[];
}
