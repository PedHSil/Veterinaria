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
}

export type ClinicSettingsInput = Omit<ClinicSettings, 'id'>;
