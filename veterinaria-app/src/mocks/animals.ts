import type { Animal, NewAnimalInput } from '../types/animal';

// A clinica atende somente equinos - todo o mock (usado so pelo seed de
// dados de teste) reflete isso.
export const animalsMock: Animal[] = [
  {
    id: '1',
    ownerIds: ['1'],
    name: 'Bela',
    identification: 'BR-001',
    species: 'EQUINO',
    breed: 'Mangalarga',
    sex: 'FEMEA',
    birthDate: '2022-03-15',
    weight: '480',
    color: 'Branca',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '2',
    ownerIds: ['1'],
    name: 'Estrela',
    identification: 'BR-002',
    species: 'EQUINO',
    breed: 'Mangalarga',
    sex: 'FEMEA',
    birthDate: '2021-11-02',
    weight: '460',
    color: 'Malhada',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '3',
    ownerIds: ['1'],
    name: 'Trovão',
    identification: 'BR-003',
    species: 'EQUINO',
    breed: 'Crioulo',
    sex: 'MACHO',
    birthDate: '2020-05-20',
    weight: '540',
    color: 'Preta',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '4',
    ownerIds: ['2'],
    name: 'Luna',
    identification: 'BR-004',
    species: 'EQUINO',
    breed: 'Quarto de Milha',
    sex: 'FEMEA',
    birthDate: '2020-01-20',
    weight: '430',
    color: 'Alazã',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '5',
    ownerIds: ['2'],
    name: 'Relâmpago',
    identification: 'BR-005',
    species: 'EQUINO',
    breed: 'Mangalarga',
    sex: 'MACHO',
    birthDate: '2019-09-12',
    weight: '450',
    color: 'Castanho',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '6',
    ownerIds: ['3'],
    name: 'Thor',
    identification: 'BR-006',
    species: 'EQUINO',
    breed: 'Crioulo',
    sex: 'MACHO',
    birthDate: '2021-06-10',
    weight: '520',
    color: 'Preta',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '7',
    ownerIds: ['4'],
    name: 'Mimosa',
    identification: 'BR-007',
    species: 'EQUINO',
    breed: 'Quarto de Milha',
    sex: 'FEMEA',
    birthDate: '2018-02-01',
    weight: '500',
    color: 'Branca',
    notes: '',
    status: 'ATIVO',
  },
  {
    id: '8',
    ownerIds: ['4'],
    name: 'Sultão',
    identification: 'BR-008',
    species: 'EQUINO',
    breed: 'Puro Sangue Inglês',
    sex: 'MACHO',
    birthDate: '2017-08-08',
    weight: '610',
    color: 'Vermelha',
    notes: '',
    status: 'ATIVO',
  },
];

function nextId(): string {
  const max = animalsMock.reduce((acc, animal) => Math.max(acc, Number(animal.id) || 0), 0);

  return String(max + 1);
}

export function getAnimalById(id: string | undefined): Animal | undefined {
  if (!id) return undefined;

  return animalsMock.find((animal) => animal.id === id);
}

export function getAnimalsByClientId(clientId: string | undefined): Animal[] {
  if (!clientId) return [];

  return animalsMock.filter((animal) => animal.ownerIds.includes(clientId));
}

/**
 * Adiciona um animal ao mock em memória. Sem backend ainda, então isso
 * não persiste entre reloads — serve para a navegação parecer funcional.
 */
export function addAnimal(input: NewAnimalInput): Animal {
  const animal: Animal = {
    id: nextId(),
    status: 'ATIVO',
    ...input,
  };

  animalsMock.push(animal);

  return animal;
}

export function updateAnimal(id: string, input: Partial<NewAnimalInput>): Animal | undefined {
  const animal = getAnimalById(id);

  if (!animal) return undefined;

  Object.assign(animal, input);

  return animal;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteAnimal(id: string): boolean {
  const index = animalsMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  animalsMock.splice(index, 1);

  return true;
}
