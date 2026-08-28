export type PrescriptionStatus = 'ATIVA' | 'FINALIZADA' | 'CANCELADA';

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface Prescription {
  id: string;
  clientId: string;
  animalId: string;
  visitId: string;
  date: string;
  veterinarian: string;
  medications: Medication[];
  notes: string;
  status: PrescriptionStatus;
}

export type NewPrescriptionInput = Omit<Prescription, 'id' | 'status'> & {
  status?: PrescriptionStatus;
};
