import type { Client, NewClientInput } from '../types/client';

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
    monthlyFee: '0',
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
    monthlyFee: '0',
  },
  {
    id: '3',
    name: 'Sítio São José',
    responsible: 'Carlos Santos',
    phone: '(19) 97777-7777',
    email: 'carlos@sitiosaojose.com',
    document: '111.111.111-11',
    type: 'PESSOA_FISICA',
    city: 'Indaiatuba',
    state: 'SP',
    address: 'Estrada São José, 45',
    notes: '',
    status: 'ATIVO',
    monthlyFee: '0',
  },
  {
    id: '4',
    name: 'Fazenda Santa Maria',
    responsible: 'Roberto Almeida',
    phone: '(19) 96666-6666',
    email: 'roberto@santamaria.com',
    document: '22.222.222/0001-22',
    type: 'PROPRIEDADE_RURAL',
    city: 'Campinas',
    state: 'SP',
    address: 'Estrada Santa Maria, km 5',
    notes: '',
    status: 'INATIVO',
    monthlyFee: '0',
  },
];

function nextId(): string {
  const max = clientsMock.reduce((acc, client) => Math.max(acc, Number(client.id) || 0), 0);

  return String(max + 1);
}

export function getClientById(id: string | undefined): Client | undefined {
  if (!id) return undefined;

  return clientsMock.find((client) => client.id === id);
}

/**
 * Adiciona um cliente ao mock em memória. Como ainda não existe backend,
 * isso NÃO persiste entre reloads da página — serve apenas para a navegação
 * dentro da sessão parecer funcional enquanto a API real não é integrada.
 */
export function addClient(input: NewClientInput): Client {
  const client: Client = {
    id: nextId(),
    status: 'ATIVO',
    ...input,
  };

  clientsMock.push(client);

  return client;
}

export function updateClient(id: string, input: Partial<NewClientInput>): Client | undefined {
  const client = getClientById(id);

  if (!client) return undefined;

  Object.assign(client, input);

  return client;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteClient(id: string): boolean {
  const index = clientsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  clientsMock.splice(index, 1);

  return true;
}
