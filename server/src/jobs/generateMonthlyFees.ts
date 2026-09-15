import { prisma } from "../db";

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
 * Idempotente: se rodar mais de uma vez no mesmo dia (reexecução manual de
 * teste, ou um retry da própria Netlify), não duplica - confere antes se já
 * existe uma transação MENSALIDADE daquele cliente com a mesma data de
 * vencimento.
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

  const activeClients = await prisma.client.findMany({ where: { status: "ATIVO" } });

  const created: GenerateMonthlyFeesResult["created"] = [];
  const skippedAlreadyGenerated: string[] = [];
  let skippedNoFee = 0;

  for (const client of activeClients) {
    const fee = Number(client.monthlyFee || 0);
    if (!(fee > 0)) {
      skippedNoFee += 1;
      continue;
    }

    const existing = await prisma.transaction.findFirst({
      where: { clientId: client.id, origin: "MENSALIDADE", dueDate },
    });
    if (existing) {
      skippedAlreadyGenerated.push(client.name);
      continue;
    }

    await prisma.transaction.create({
      data: {
        type: "RECEITA",
        description: `Mensalidade - ${monthLabel}`,
        amount: fee.toFixed(2),
        dueDate,
        clientId: client.id,
        notes: "Gerado automaticamente (mensalidade mensal de cliente ativo).",
        origin: "MENSALIDADE",
      },
    });

    created.push({ clientId: client.id, clientName: client.name, amount: fee.toFixed(2) });
  }

  return { dueDate, created, skippedAlreadyGenerated, skippedNoFee };
}
