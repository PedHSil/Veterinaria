import type { NewVisitInput, Visit } from '../types/visit';

export const visitsMock: Visit[] = [
  {
    id: '1',
    clientId: '1',
    animalIds: ['1', '2', '3'],
    date: '2026-08-17',
    time: '09:00',
    type: 'Atendimento',
    notes: '',
    status: 'ABERTA',
  },
  {
    id: '2',
    clientId: '2',
    animalIds: ['4', '5'],
    date: '2026-08-17',
    time: '14:00',
    type: 'Preventivo',
    notes: '',
    status: 'AGENDADA',
  },
  {
    id: '3',
    clientId: '3',
    animalIds: ['6'],
    date: '2026-08-18',
    time: '08:30',
    type: 'Consulta',
    notes: '',
    status: 'AGENDADA',
  },
  {
    id: '4',
    clientId: '4',
    animalIds: ['7', '8'],
    date: '2026-08-16',
    time: '10:00',
    type: 'Atendimento',
    notes: '',
    status: 'FINALIZADA',
  },
  {
    id: '5',
    clientId: '1',
    animalIds: ['1'],
    date: '2026-08-10',
    time: '14:00',
    type: 'Retorno',
    notes: '',
    status: 'FINALIZADA',
  },
];

function nextId(): string {
  const max = visitsMock.reduce((acc, visit) => Math.max(acc, Number(visit.id) || 0), 0);

  return String(max + 1);
}

export function getVisitById(id: string | undefined): Visit | undefined {
  if (!id) return undefined;

  return visitsMock.find((visit) => visit.id === id);
}

export function getVisitsByClientId(clientId: string | undefined): Visit[] {
  if (!clientId) return [];

  return visitsMock.filter((visit) => visit.clientId === clientId);
}

/**
 * Adiciona uma visita ao mock em memória. Sem backend ainda, então isso
 * não persiste entre reloads — serve para a navegação parecer funcional.
 */
export function addVisit(input: NewVisitInput): Visit {
  const visit: Visit = {
    id: nextId(),
    status: 'AGENDADA',
    ...input,
  };

  visitsMock.push(visit);

  return visit;
}

export function updateVisit(id: string, input: Partial<NewVisitInput>): Visit | undefined {
  const visit = getVisitById(id);

  if (!visit) return undefined;

  Object.assign(visit, input);

  return visit;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteVisit(id: string): boolean {
  const index = visitsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  visitsMock.splice(index, 1);

  return true;
}
