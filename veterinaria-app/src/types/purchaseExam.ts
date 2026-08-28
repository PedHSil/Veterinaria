export type PurchaseExamResult = 'PENDENTE' | 'APROVADO' | 'REPROVADO';

export interface PurchaseExam {
  id: string;
  animalId: string;
  requesterName: string;
  requesterPhone: string;
  date: string;
  veterinarian: string;
  examTypes: string[];
  price: string;
  notes: string;
  result: PurchaseExamResult;
}

export type NewPurchaseExamInput = Omit<PurchaseExam, 'id' | 'result'> & {
  result?: PurchaseExamResult;
};
