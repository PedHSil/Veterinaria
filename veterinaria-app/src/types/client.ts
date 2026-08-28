export type ClientType = 'PESSOA_FISICA' | 'PESSOA_JURIDICA' | 'PROPRIEDADE_RURAL';

export type ClientStatus = 'ATIVO' | 'INATIVO';

export interface Client {
  id: string;
  name: string;
  responsible: string;
  phone: string;
  email: string;
  document: string;
  type: ClientType;
  city: string;
  state: string;
  address: string;
  notes: string;
  status: ClientStatus;
}

export type NewClientInput = Omit<Client, 'id' | 'status'> & {
  status?: ClientStatus;
};
