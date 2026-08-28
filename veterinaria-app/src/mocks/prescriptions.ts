import type { NewPrescriptionInput, Prescription } from '../types/prescription';

export const prescriptionsMock: Prescription[] = [
  {
    id: '1',
    clientId: '1',
    animalId: '1',
    visitId: '5',
    date: '2026-08-10',
    veterinarian: 'Dr. Veterinário',
    medications: [
      {
        name: 'Ivermectina 1%',
        dosage: '1 ml a cada 50 kg',
        frequency: 'Dose única',
        duration: '1 dia',
        instructions: 'Aplicar via subcutânea.',
      },
    ],
    notes: 'Reavaliar em 30 dias.',
    status: 'FINALIZADA',
  },
  {
    id: '2',
    clientId: '4',
    animalId: '7',
    visitId: '4',
    date: '2026-08-16',
    veterinarian: 'Dr. Veterinário',
    medications: [
      {
        name: 'Amoxicilina 500mg',
        dosage: '1 comprimido a cada 10 kg',
        frequency: '12 em 12 horas',
        duration: '7 dias',
        instructions: 'Administrar com alimento.',
      },
      {
        name: 'Dipirona 500mg/ml',
        dosage: '0,5 ml a cada 10 kg',
        frequency: '8 em 8 horas se dor',
        duration: '3 dias',
        instructions: 'Uso conforme necessidade.',
      },
    ],
    notes: '',
    status: 'ATIVA',
  },
];

function nextId(): string {
  const max = prescriptionsMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getPrescriptionById(id: string | undefined): Prescription | undefined {
  if (!id) return undefined;

  return prescriptionsMock.find((item) => item.id === id);
}

export function getPrescriptionsByAnimalId(animalId: string | undefined): Prescription[] {
  if (!animalId) return [];

  return prescriptionsMock.filter((item) => item.animalId === animalId);
}

export function addPrescription(input: NewPrescriptionInput): Prescription {
  const prescription: Prescription = {
    id: nextId(),
    status: 'ATIVA',
    ...input,
  };

  prescriptionsMock.push(prescription);

  return prescription;
}

export function updatePrescription(
  id: string,
  input: Partial<Omit<Prescription, 'id'>>,
): Prescription | undefined {
  const prescription = getPrescriptionById(id);

  if (!prescription) return undefined;

  Object.assign(prescription, input);

  return prescription;
}

export function updatePrescriptionStatus(
  id: string,
  status: Prescription['status'],
): Prescription | undefined {
  const prescription = getPrescriptionById(id);

  if (!prescription) return undefined;

  prescription.status = status;

  return prescription;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deletePrescription(id: string): boolean {
  const index = prescriptionsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  prescriptionsMock.splice(index, 1);

  return true;
}
