import type { Animal } from '../types/animal';

/*
 * Dados de exemplo usados enquanto a API real (src/services/animals.service.ts)
 * não está implementada. Único ponto de verdade para animais mockados —
 * evite duplicar esta lista em outras telas.
 */
export const animalsMock: Animal[] = [
  {
    id: '1',
    name: 'Bela',
    identification: 'BR-001',
    species: 'Bovino',
    breed: 'Nelore',
    sex: 'Fêmea',
    ownerId: '1',
    ownerName: 'João da Silva',
    birthDate: '15/03/2022',
    weight: '480 kg',
    color: 'Branca',
  },
  {
    id: '2',
    name: 'Thor',
    identification: 'BR-002',
    species: 'Bovino',
    breed: 'Angus',
    sex: 'Macho',
    ownerId: '4',
    ownerName: 'Roberto Almeida',
    birthDate: '02/01/2021',
    weight: '520 kg',
    color: 'Preta',
  },
  {
    id: '3',
    name: 'Luna',
    identification: 'BR-003',
    species: 'Equino',
    breed: 'Quarto de Milha',
    sex: 'Fêmea',
    ownerId: '2',
    ownerName: 'Maria Oliveira',
    birthDate: '20/06/2020',
    weight: '410 kg',
    color: 'Alazã',
  },
];

export function findAnimalById(id: string | undefined): Animal | undefined {
  return animalsMock.find((animal) => animal.id === id);
}

export function findAnimalsByOwnerId(ownerId: string | undefined): Animal[] {
  return animalsMock.filter((animal) => animal.ownerId === ownerId);
}
