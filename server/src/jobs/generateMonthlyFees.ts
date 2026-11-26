import { prisma } from "../db";
import { addMonths } from "../utils/installments";

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export interface GenerateMonthlyFeesResult {
  dueDate: string;
  created: { clientId: string; clientName: string; amount: string }[];
  skippedAlreadyGenerated: string[];
  skippedNoFee: number;
}

/**
 * Lança a mensalidade do mês no Financeiro pra cada cliente ATIVO com
 * mensalidade configurada (Client.monthlyFee > 0) - cliente INATIVO ou sem
 * mensalidade configurada (valor "0", o default) é pulado.
 *
 * Roda sozinha todo dia 5 de cada mês via Netlify Scheduled Function (ver
 * netlify/functions/generate-monthly-fees.ts e o bloco
 * [functions."generate-monthly-fees"] em netlify.toml, que define o
 * horário). Também pode ser rodada manualmente pra teste - ver
 * scripts/generateMonthlyFeesNow.ts.
 *
 * Idempotente: se rodar mais de uma vez no mesmo mês (reexecução manual de
 * teste, ou um retry da própria Netlify em outro dia), não duplica - confere
 * antes se já existe uma transação MENSALIDADE daquele cliente com
 * vencimento no mesmo mês.
 *
 * Um cliente que vira INATIVO no meio do mês mantém qualquer mensalidade já
 * lançada (essa função não mexe em transações existentes) - só deixa de
 * entrar nas gerações dos meses seguintes, já que o filtro é por status
 * ATIVO no momento em que a função roda.
 */
export async function generateMonthlyFees(): Promise<GenerateMonthlyFeesResult> {
  const dueDate = new Date().toISOString().slice(0, 10);
  const [year, month] = dueDate.split("-").map(Number);
  const monthLabel = `${MONTH_NAMES[month - 1]}/${year}`;

  // So os campos usados - e so quem tem mensalidade de fato entra no laco.
  const activeClients = await prisma.client.findMany({
    where: { status: "ATIVO" },
    select: { id: true, name: true, monthlyFee: true },
  });

  // Idempotencia por MES, nao por dia. Antes a checagem era "ja existe
  // mensalidade com vencimento exatamente hoje" - uma reexecucao em outro
  // dia do mesmo mes (retry da Netlify no dia 6, rodada manual de teste)
  // duplicava a mensalidade de todo mundo. E uma consulta so pro mes inteiro,
  // em vez de uma por cliente.
  const monthPrefix = dueDate.slice(0, 7);
  const alreadyGenerated = await prisma.transaction.findMany({
    // Intervalo (>= dia 01 e < dia 01 do mes seguinte) em vez de `startsWith`:
    // LIKE 'AAAA-MM%' nao usa o indice (origin, dueDate) com a collation padrao.
    where: {
      origin: "MENSALIDADE",
      dueDate: { gte: `${monthPrefix}-01`, lt: addMonths(`${monthPrefix}-01`, 1) },
      clientId: { not: null },
    },
    select: { clientId: true },
  });
  const generatedClientIds = new Set(alreadyGenerated.map((transaction) => transaction.clientId));

  const created: GenerateMonthlyFeesResult["created"] = [];
  const skippedAlreadyGenerated: string[] = [];
  let skippedNoFee = 0;

  for (const client of activeClients) {
    const fee = Number(client.monthlyFee || 0);
    if (!(fee > 0) || !Number.isFinite(fee)) {
      skippedNoFee += 1;
      continue;
    }
    if (generatedClientIds.has(client.id)) {
      skippedAlreadyGenerated.push(client.name);
      continue;
    }
    created.push({ clientId: client.id, clientName: client.name, amount: fee.toFixed(2) });
  }

  if (created.length > 0) {
    await prisma.transaction.createMany({
      data: created.map((entry) => ({
        type: "RECEITA" as const,
        description: `Mensalidade - ${monthLabel}`,
        amount: entry.amount,
        dueDate,
        clientId: entry.clientId,
        notes: "Gerado automaticamente (mensalidade mensal de cliente ativo).",
        origin: "MENSALIDADE" as const,
      })),
    });
  }

  return { dueDate, created, skippedAlreadyGenerated, skippedNoFee };
}
