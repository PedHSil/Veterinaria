/**
 * Backfill: recria as transacoes "ATENDIMENTO" (receita) no Financeiro pra
 * TODOS os atendimentos que ja existem no banco, no NOVO formato (uma
 * transacao por parcela de cada servico, em vez de uma unica transacao
 * agregada por atendimento).
 *
 * Contexto: antes, todo o valor dos servicos de um atendimento virava UMA
 * unica transacao ATENDIMENTO no Financeiro (soma de tudo). Agora, cada
 * servico pode ser parcelado (installmentsCount/firstDueDate) e cada
 * parcela vira sua propria transacao - pra bater com o formato das faturas
 * antigas da clinica (ex: "2x250,00 - 2ª parcela") e aparecer como linhas
 * separadas no Financeiro. Esse script:
 *
 *   1. Remove qualquer transacao ATENDIMENTO de um atendimento que nao
 *      esteja ligada a nenhuma parcela de servico (isso cobre a transacao
 *      agregada do modelo antigo).
 *   2. Para cada servico com valor preenchido que ainda nao tem parcelas
 *      geradas, cria as parcelas (AttendanceServiceInstallment) e as
 *      transacoes correspondentes - respeitando o parcelamento configurado
 *      no servico (ou parcela unica, se nao foi parcelado).
 *
 * E seguro rodar mais de uma vez - servico que ja tem parcelas geradas fica
 * intocado.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo, DEPOIS
 * de aplicar a migration `20260911130000_attendance_service_installments`):
 *   npx tsx scripts/backfillAttendanceTransactions.ts
 *
 * Rodando so pra ver o que mudaria, sem gravar nada:
 *   npx tsx scripts/backfillAttendanceTransactions.ts --dry-run
 */
import "dotenv/config";
import { prisma } from "../src/db";
import { addMonths, splitIntoInstallments } from "../src/utils/installments";

const DRY_RUN = process.argv.includes("--dry-run");

async function main() {
  const attendances = await prisma.visitAttendance.findMany({
    include: {
      services: { include: { installments: true } },
      visit: true,
    },
    orderBy: { createdAt: "asc" },
  });

  let attendancesTouched = 0;
  let servicesCreated = 0;
  let transactionsRemoved = 0;
  let unchanged = 0;

  for (const attendance of attendances) {
    const servicesWithValue = attendance.services.filter(
      (service) => service.value !== null && Number(service.value) > 0,
    );

    const linkedTransactionIds = new Set(
      attendance.services.flatMap((service) =>
        service.installments.map((installment) => installment.transactionId).filter(Boolean),
      ),
    );

    // Remove qualquer transacao ATENDIMENTO desse atendimento que nao esteja
    // ligada a nenhuma parcela de servico - cobre a antiga transacao
    // agregada (1 por atendimento, modelo anterior) e qualquer sobra de uma
    // execucao anterior deste script.
    const existingTransactions = await prisma.transaction.findMany({
      where: { visitAttendanceId: attendance.id, origin: "ATENDIMENTO" },
    });
    const staleTransactionIds = existingTransactions
      .filter((transaction) => !linkedTransactionIds.has(transaction.id))
      .map((transaction) => transaction.id);

    let attendanceChanged = false;

    if (staleTransactionIds.length > 0) {
      console.log(
        `[limpar]  attendance ${attendance.id}: removendo ${staleTransactionIds.length} transação(ões) antiga(s)`,
      );
      attendanceChanged = true;
      transactionsRemoved += staleTransactionIds.length;

      if (!DRY_RUN) {
        await prisma.transaction.deleteMany({ where: { id: { in: staleTransactionIds } } });
      }
    }

    for (const service of servicesWithValue) {
      if (service.installments.length > 0) {
        unchanged += 1;
        continue;
      }

      const totalCents = Math.round(Number(service.value) * 100);
      const installmentsCount = Math.max(1, service.installmentsCount || 1);
      const firstDueDate = service.firstDueDate || attendance.visit.date;
      const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

      console.log(
        `[criar]   serviço ${service.id} ("${service.description}", attendance ${attendance.id}) -> ${installmentsCount}x`,
      );
      servicesCreated += 1;
      attendanceChanged = true;

      if (!DRY_RUN) {
        for (let index = 0; index < installmentCentsList.length; index += 1) {
          const number = index + 1;
          const amount = (installmentCentsList[index] / 100).toFixed(2);
          const dueDate = addMonths(firstDueDate, index);
          const description =
            installmentsCount > 1
              ? `${service.description} - Parcela ${number}/${installmentsCount}`
              : service.description || `Atendimento - visita ${attendance.visit.type || ""}`.trim();

          const transaction = await prisma.transaction.create({
            data: {
              type: "RECEITA",
              description,
              amount,
              dueDate,
              clientId: attendance.visit.clientId,
              notes: "Gerado automaticamente a partir do atendimento (backfill).",
              visitAttendanceId: attendance.id,
              origin: "ATENDIMENTO",
            },
          });

          await prisma.attendanceServiceInstallment.create({
            data: {
              serviceId: service.id,
              number,
              dueDate,
              amount,
              transactionId: transaction.id,
            },
          });
        }
      }
    }

    if (attendanceChanged) attendancesTouched += 1;
  }

  console.log("---");
  console.log(`${DRY_RUN ? "[dry-run] " : ""}Atendimentos verificados:      ${attendances.length}`);
  console.log(`Atendimentos alterados:        ${attendancesTouched}`);
  console.log(`Serviços com parcelas criadas: ${servicesCreated}`);
  console.log(`Transações antigas removidas:  ${transactionsRemoved}`);
  console.log(`Serviços já sincronizados:     ${unchanged}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
