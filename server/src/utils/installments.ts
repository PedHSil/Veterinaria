/**
 * Helpers de parcelamento compartilhados entre cobrancas avulsas
 * (routes/charges.ts) e servicos de atendimento parcelados
 * (routes/visits.ts) - os dois seguem exatamente o mesmo modelo: um valor
 * total dividido em N parcelas mensais, cada uma virando uma Transaction no
 * Financeiro.
 */

export function addMonths(dateIso: string, months: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month - 1) + months, day));
  return date.toISOString().slice(0, 10);
}

/** Divide um valor total em N parcelas com 2 casas decimais, ajustando a
 * ultima parcela para que a soma bata exatamente com o total (evita perder
 * ou sobrar centavos por causa de arredondamento). */
export function splitIntoInstallments(totalCents: number, count: number): number[] {
  const base = Math.floor(totalCents / count);
  const amounts = new Array(count).fill(base);
  amounts[count - 1] += totalCents - base * count;
  return amounts;
}
