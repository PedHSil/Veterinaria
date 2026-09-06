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
  inventoryItemId: string;
  quantity: number;
  unitCost: string;
}

export interface AttendanceSupplyInput {
  inventoryItemId: string;
  quantity: number;
}

export interface AttendanceService {
  id: string;
  description: string;
  value: string;
}

export interface AttendanceServiceInput {
  description: string;
  value: string;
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
