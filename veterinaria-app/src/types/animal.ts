export type AnimalSpecies = 'BOVINO' | 'EQUINO' | 'OVINO' | 'CAPRINO' | 'OUTRO';

export type AnimalSex = 'MACHO' | 'FEMEA';

export type AnimalStatus = 'ATIVO' | 'INATIVO';

export interface Animal {
  id: string;
  clientId: string;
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
}

export type NewAnimalInput = Omit<Animal, 'id' | 'status'> & {
  status?: AnimalStatus;
};
