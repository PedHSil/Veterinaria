import type { Client } from '../types/client';

/*
 * Dados de exemplo usados enquanto a API real (src/services/clients.service.ts)
 * não está implementada. Único ponto de verdade para clientes mockados —
 * evite duplicar esta lista em outras telas.
 */
export const clientsMock: Client[] = [
  {
    id: '1',
    name: 'Fazenda Boa Vista',
    responsible: 'João da Silva',
    phone: '(19) 99999-9999',
    email: 'joao@boavista.com',
    document: '00.000.000/0001-00',
    type: 'PROPRIEDADE_RURAL',
    city: 'Campinas',
    state: 'SP',
    address: 'Estrada Boa Vista, km 12',
    notes: '',
    status: 'ATIVO',
    animalsCount: 3,
  },
  {
    id: '2',
    name: 'Haras Primavera',
    responsible: 'Maria Oliveira',
    phone: '(19) 98888-8888',
    email: 'maria@primavera.com',
    document: '000.000.000-00',
    type: 'PESSOA_FISICA',
    city: 'Valinhos',
    state: 'SP',
    address: 'Estrada Primavera, 250',
    notes: '',
    status: 'ATIVO',
    animalsCount: 5,
  },
  {
    id: '3',
    name: 'Sítio São José',
    responsible: 'Carlos Santos',
    phone: '(19) 97777-7777',
    email: 'carlos@sitiosaojose.com',
    document: '000.000.000-00',
    type: 'PESSOA_FISICA',
    city: 'Indaiatuba',
    state: 'SP',
    address: 'Estrada São José, s/n',
    notes: '',
    status: 'ATIVO',
    animalsCount: 1,
  },
  {
    id: '4',
    name: 'Fazenda Santa Maria',
    responsible: 'Roberto Almeida',
    phone: '(19) 96666-6666',
    email: 'roberto@santamaria.com',
    document: '00.000.000/0001-00',
    type: 'PROPRIEDADE_RURAL',
    city: 'Campinas',
    state: 'SP',
    address: 'Estrada Santa Maria, km 5',
    notes: '',
    status: 'INATIVO',
    animalsCount: 8,
  },
];

export function findClientById(id: string | undefined): Client | undefined {
  return clientsMock.find((client) => client.id === id);
}
