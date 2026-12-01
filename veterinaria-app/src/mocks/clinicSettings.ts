import type { ClinicSettings } from '../types/clinicSettings';

/**
 * Configuracao inicial (seed) da clinica, usada no cabecalho e no bloco de
 * dados bancarios do PDF gerado ao finalizar uma visita. Editavel depois em
 * Administração > Configurações da clínica.
 */
export const clinicSettingsMock: ClinicSettings = {
  id: 'default',
  name: 'GiardelliVet Serviços Veterinários',
  document: '03.085.539/0001-89',
  phone: '',
  email: '',
  address: '',
  bankName: 'Nubank',
  pixKey: '03.085.539/0001-89',
  accountHolder: 'GiardelliVet Serviços Veterinários',
  kmRate: '0',
  closedThrough: '',
};
