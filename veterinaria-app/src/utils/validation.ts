export function isValidEmail(value: string): boolean {
  if (!value.trim()) return true; // e-mail é opcional em vários formulários

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPhoneBR(value: string): boolean {
  if (!value.trim()) return true; // telefone e opcional

  const digits = value.replace(/\D/g, '');

  return digits.length >= 10 && digits.length <= 11;
}

/** Validação leve de CPF/CNPJ: apenas checa quantidade de dígitos (11 ou 14). Não valida dígitos verificadores. */
export function isValidDocument(value: string): boolean {
  if (!value.trim()) return true; // documento é opcional

  const digits = value.replace(/\D/g, '');

  return digits.length === 11 || digits.length === 14;
}

export function isPositiveNumber(value: string): boolean {
  if (!value.trim()) return true; // campo opcional em alguns formulários

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0;
}
