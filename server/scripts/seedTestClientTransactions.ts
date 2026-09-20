/**
 * Cria (ou reaproveita) um cliente de teste com VÁRIOS lançamentos
 * financeiros espalhados num período, pra testar na prática o novo
 * "Extrato financeiro por período" (Relatórios -> escolher cliente + De/Até
 * -> Gerar PDF). Os lançamentos cobrem as 5 origens que o extrato agrupa:
 * Atendimentos, Insumos, Cobranças avulsas, Mensalidades e manuais.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo):
 *   npx tsx scripts/seedTestClientTransactions.ts
 *   (ou: npm run seed:test-client)
 *
 * Não apaga nada - reaproveita o cliente se ele já existir (pelo nome) e
 * sempre adiciona um novo lote de lançamentos, então pode rodar de novo
 * quando quiser ter dados frescos pra testar.
 *
 * Depois de rodar, vá em Relatórios (admin) e gere o extrato pro cliente
 * "Cliente Teste - Extrato" no período sugerido no console.
 */
import "dotenv/config";
import type { TransactionOrigin, TransactionStatus, TransactionType } from "@prisma/client";
import { prisma } from "../src/db";

const CLIENT_NAME = "Cliente Teste - Extrato";

function isoDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

async function ensureClient() {
  const existing = await prisma.client.findFirst({ where: { name: CLIENT_NAME } });
  if (existing) return existing;

  return prisma.client.create({
    data: {
      name: CLIENT_NAME,
      responsible: "Fulano de Tal",
      phone: "(11) 99999-0000",
      email: "cliente.teste@exemplo.com",
      document: "000.000.000-00",
      type: "PESSOA_FISICA",
      city: "São Paulo",
      state: "SP",
      address: "Rua de Teste, 123",
      notes: "Cliente criado automaticamente (seedTestClientTransactions) para testar o extrato financeiro por período.",
      status: "ATIVO",
      monthlyFee: "350.00",
    },
  });
}

interface TestTransaction {
  type: TransactionType;
  description: string;
  amount: string;
  dueDateOffsetDays: number;
  status: TransactionStatus;
  origin: TransactionOrigin | null;
}

const TRANSACTIONS: TestTransaction[] = [
  { type: "RECEITA", description: "Consulta de rotina", amount: "350.00", dueDateOffsetDays: -20, status: "PAGO", origin: "ATENDIMENTO" },
  { type: "RECEITA", description: "Vacinação antitetânica", amount: "180.00", dueDateOffsetDays: -18, status: "PAGO", origin: "ATENDIMENTO" },
  { type: "DESPESA", description: "Insumos usados - visita de rotina", amount: "95.50", dueDateOffsetDays: -18, status: "PAGO", origin: "INSUMOS" },
  { type: "RECEITA", description: "Exame de sangue completo", amount: "420.00", dueDateOffsetDays: -10, status: "PENDENTE", origin: "ATENDIMENTO" },
  { type: "DESPESA", description: "Insumos usados - exame de sangue", amount: "60.00", dueDateOffsetDays: -10, status: "PAGO", origin: "INSUMOS" },
  { type: "RECEITA", description: "Acompanhamento em campeonato - Parcela 1/2", amount: "600.00", dueDateOffsetDays: -7, status: "PAGO", origin: "COBRANCA_AVULSA" },
  { type: "RECEITA", description: "Acompanhamento em campeonato - Parcela 2/2", amount: "600.00", dueDateOffsetDays: 23, status: "PENDENTE", origin: "COBRANCA_AVULSA" },
  { type: "RECEITA", description: "Mensalidade do mês", amount: "350.00", dueDateOffsetDays: -5, status: "PAGO", origin: "MENSALIDADE" },
  { type: "RECEITA", description: "Mensalidade do mês seguinte", amount: "350.00", dueDateOffsetDays: 25, status: "PENDENTE", origin: "MENSALIDADE" },
  { type: "DESPESA", description: "Ajuste manual - devolução de material", amount: "40.00", dueDateOffsetDays: -2, status: "PAGO", origin: null },
  { type: "RECEITA", description: "Ferrageamento avulso", amount: "250.00", dueDateOffsetDays: -1, status: "ATRASADO", origin: null },
];

async function main() {
  const client = await ensureClient();

  for (const t of TRANSACTIONS) {
    await prisma.transaction.create({
      data: {
        type: t.type,
        description: t.description,
        amount: t.amount,
        dueDate: isoDate(t.dueDateOffsetDays),
        clientId: client.id,
        notes: "Lançamento de teste (seedTestClientTransactions).",
        status: t.status,
        origin: t.origin,
      },
    });
  }

  const from = isoDate(-25);
  const to = isoDate(30);

  console.log("---");
  console.log(`Cliente: ${client.name}  (${client.id})`);
  console.log(`${TRANSACTIONS.length} lançamentos criados.`);
  console.log("");
  console.log("Pra testar: Relatórios -> Extrato financeiro por período ->");
  console.log(`  Cliente: ${client.name}`);
  console.log(`  De: ${from}   Até: ${to}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
