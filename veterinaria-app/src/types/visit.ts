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
