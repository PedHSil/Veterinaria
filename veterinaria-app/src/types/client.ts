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
  // Descontinuado: a mensalidade agora é só por animal (Animal.monthlyFee).
  monthlyFee?: string;
  // Dia do mês em que o período de cobrança do cliente fecha (10, 15, 30...)
  // - null = fim do mês. closedThrough = último dia já fechado/cobrado
  // ("AAAA-MM-DD", vazio = nenhum) - preenchido ao gerar a fatura dele.
  closingDay?: number | null;
  closedThrough?: string;
}

export type NewClientInput = Omit<Client, 'id' | 'status' | 'closedThrough'> & {
  status?: ClientStatus;
};
