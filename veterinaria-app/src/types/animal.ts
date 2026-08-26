export type AnimalSex = 'Macho' | 'Fêmea';

export interface Animal {
  id: string;
  name: string;
  identification: string;
  species: string;
  breed: string;
  sex: AnimalSex;
  ownerId: string;
  ownerName: string;
  birthDate?: string;
  weight?: string;
  color?: string;
  notes?: string;
}
