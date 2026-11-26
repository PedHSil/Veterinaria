/**
 * Helpers de parcelamento compartilhados entre cobrancas avulsas
 * (routes/charges.ts) e servicos de atendimento parcelados
 * (routes/visits.ts) - os dois seguem exatamente o mesmo modelo: um valor
 * total dividido em N parcelas mensais, cada uma virando uma Transaction no
 * Financeiro.
 */

/**
 * Soma meses a uma data "AAAA-MM-DD". Quando o dia nao existe no mes de
 * destino, usa o ultimo dia daquele mes (31/01 + 1 mes = 28/02 ou 29/02) - o
 * `Date.UTC` puro "transbordava" pro mes seguinte (31/01 + 1 mes virava
 * 03/03, pulando fevereiro inteiro no parcelamento).
 */
export function addMonths(dateIso: string, months: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  if (!year || !month || !day) {
    throw Object.assign(new Error(`Data invalida: ${dateIso}`), { statusCode: 400, expose: true });
  }
  const targetMonthIndex = month - 1 + months;
  const lastDayOfTargetMonth = new Date(Date.UTC(year, targetMonthIndex + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, targetMonthIndex, Math.min(day, lastDayOfTargetMonth)));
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
