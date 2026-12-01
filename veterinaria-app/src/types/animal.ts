// A clinica atende somente equinos - fixo, sem outra opção selecionável.
export type AnimalSpecies = 'EQUINO';

export type AnimalSex = 'MACHO' | 'FEMEA';

export type AnimalStatus = 'ATIVO' | 'INATIVO';

export interface Animal {
  id: string;
  // Um animal pode ter mais de um dono - por isso uma lista de ids, em vez
  // de um clientId unico.
  ownerIds: string[];
  name: string;
  identification: string;
  species: AnimalSpecies;
  breed: string;
  sex: AnimalSex | '';
  birthDate: string;
  weight: string;
  color: string;
  notes: string;
  status: AnimalStatus;
  // Mensalidade por animal ("0" = sem). Opcional pra compatibilidade com mocks.
  monthlyFee?: string;
}

export type NewAnimalInput = Omit<Animal, 'id' | 'status'> & {
  status?: AnimalStatus;
};
