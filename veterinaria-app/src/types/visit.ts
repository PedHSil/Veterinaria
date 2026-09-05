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

export interface VisitAttendance {
  id: string;
  visitId: string;
  animalId: string;
  complaint: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  recommendations: string;
}

export type VisitAttendanceInput = Omit<VisitAttendance, 'id' | 'visitId' | 'animalId'>;
