import type { NewPurchaseExamInput, PurchaseExam } from '../types/purchaseExam';

export const purchaseExamsMock: PurchaseExam[] = [
  {
    id: '1',
    animalId: '6',
    animalName: '',
    requesterName: 'Fernanda Costa',
    requesterPhone: '(19) 95555-4444',
    date: '2026-08-12',
    veterinarian: 'Dr. Veterinário',
    examTypes: ['Clínico', 'Hemograma'],
    price: '450',
    notes: 'Exame solicitado para negociação de compra do animal.',
    result: 'APROVADO',
  },
  {
    id: '2',
    animalId: '3',
    animalName: '',
    requesterName: 'Paulo Ribeiro',
    requesterPhone: '(19) 94444-3333',
    date: '2026-08-20',
    veterinarian: 'Dr. Veterinário',
    examTypes: ['Clínico', 'Raio-X'],
    price: '680',
    notes: '',
    result: 'PENDENTE',
  },
];

function nextId(): string {
  const max = purchaseExamsMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getPurchaseExamById(id: string | undefined): PurchaseExam | undefined {
  if (!id) return undefined;

  return purchaseExamsMock.find((item) => item.id === id);
}

export function addPurchaseExam(input: NewPurchaseExamInput): PurchaseExam {
  const exam: PurchaseExam = {
    id: nextId(),
    result: 'PENDENTE',
    ...input,
  };

  purchaseExamsMock.push(exam);

  return exam;
}

export function updatePurchaseExam(
  id: string,
  input: Partial<Omit<PurchaseExam, 'id'>>,
): PurchaseExam | undefined {
  const exam = getPurchaseExamById(id);

  if (!exam) return undefined;

  Object.assign(exam, input);

  return exam;
}

export function updatePurchaseExamResult(
  id: string,
  result: PurchaseExam['result'],
): PurchaseExam | undefined {
  const exam = getPurchaseExamById(id);

  if (!exam) return undefined;

  exam.result = result;

  return exam;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deletePurchaseExam(id: string): boolean {
  const index = purchaseExamsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  purchaseExamsMock.splice(index, 1);

  return true;
}
