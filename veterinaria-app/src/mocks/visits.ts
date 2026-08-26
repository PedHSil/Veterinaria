import type { Visit } from '../types/visit';

/*
 * Dados de exemplo usados enquanto a API real (src/services/visits.service.ts)
 * não está implementada. Único ponto de verdade para visitas mockadas —
 * evite duplicar esta lista em outras telas.
 */
export const visitsMock: Visit[] = [
  {
    id: '1',
    date: '17/08/2026',
    time: '09:00',
    clientId: '1',
    clientName: 'Fazenda Boa Vista',
    animalIds: ['1'],
    animalsCount: 3,
    type: 'Atendimento',
    status: 'ABERTA',
  },
  {
    id: '2',
    date: '17/08/2026',
    time: '14:00',
    clientId: '2',
    clientName: 'Haras Primavera',
    animalIds: ['3'],
    animalsCount: 5,
    type: 'Consulta',
    status: 'AGENDADA',
  },
  {
    id: '3',
    date: '18/08/2026',
    time: '08:30',
    clientId: '3',
    clientName: 'Sítio São José',
    animalIds: [],
    animalsCount: 1,
    type: 'Consulta',
    status: 'AGENDADA',
  },
  {
    id: '4',
    date: '16/08/2026',
    time: '10:00',
    clientId: '4',
    clientName: 'Fazenda Santa Maria',
    animalIds: ['2'],
    animalsCount: 8,
    type: 'Preventivo',
    status: 'FINALIZADA',
  },
];

export function findVisitById(id: string | undefined): Visit | undefined {
  return visitsMock.find((visit) => visit.id === id);
}

export function findVisitsByClientId(clientId: string | undefined): Visit[] {
  return visitsMock.filter((visit) => visit.clientId === clientId);
}

export function findVisitsByAnimalId(animalId: string | undefined): Visit[] {
  return visitsMock.filter((visit) => visit.animalIds.includes(animalId ?? ''));
}
