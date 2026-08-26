export type VisitStatus = 'AGENDADA' | 'ABERTA' | 'FINALIZADA' | 'CANCELADA';

export interface Visit {
  id: string;
  date: string;
  time: string;
  clientId: string;
  clientName: string;
  animalIds: string[];
  animalsCount: number;
  type: string;
  status: VisitStatus;
}
