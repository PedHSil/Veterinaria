export interface ClinicSettings {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  address: string;
  bankName: string;
  pixKey: string;
  accountHolder: string;
  kmRate: string;
  // Ultimo mes fechado ("AAAA-MM", "" = nenhum) - lancamento retroativo com
  // vencimento num mes fechado vai pro mes seguinte.
  closedThrough?: string;
}

export type ClinicSettingsInput = Omit<ClinicSettings, 'id'>;
