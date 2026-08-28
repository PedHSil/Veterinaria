import type { NewSystemUserInput, SystemUser } from '../types/user';

export const usersMock: SystemUser[] = [
  {
    id: '1',
    name: 'Administrador',
    email: 'admin@demo.com',
    phone: '(19) 99000-0001',
    role: 'ADMIN',
    active: true,
  },
  {
    id: '2',
    name: 'Dr. Veterinário',
    email: 'veterinario@demo.com',
    phone: '(19) 99000-0002',
    role: 'VETERINARIO',
    active: true,
  },
  {
    id: '3',
    name: 'Dra. Camila Rocha',
    email: 'camila@demo.com',
    phone: '(19) 99000-0003',
    role: 'VETERINARIO',
    active: false,
  },
];

function nextId(): string {
  const max = usersMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getUserById(id: string | undefined): SystemUser | undefined {
  if (!id) return undefined;

  return usersMock.find((item) => item.id === id);
}

export function addSystemUser(input: NewSystemUserInput): SystemUser {
  const user: SystemUser = {
    id: nextId(),
    active: true,
    ...input,
  };

  usersMock.push(user);

  return user;
}

export function updateSystemUser(id: string, input: Partial<NewSystemUserInput>): SystemUser | undefined {
  const user = getUserById(id);

  if (!user) return undefined;

  Object.assign(user, input);

  return user;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteSystemUser(id: string): boolean {
  const index = usersMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  usersMock.splice(index, 1);

  return true;
}
