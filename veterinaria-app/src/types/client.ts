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
  // Valor da mensalidade cobrada enquanto o cliente estiver ATIVO ("0" =
  // sem mensalidade configurada, não entra na geração automática).
  monthlyFee: string;
}

export type NewClientInput = Omit<Client, 'id' | 'status'> & {
  status?: ClientStatus;
};
