/**
 * Backfill: sincroniza a transacao "ATENDIMENTO" (receita) no Financeiro pra
 * TODOS os atendimentos que ja existem no banco.
 *
 * Contexto: ate essa correcao, so cliente Inativo (avulso) gerava a receita
 * automatica no Financeiro a partir do valor lancado num atendimento -
 * cliente Ativo (mensalista) nao gerava nada, mesmo com valor preenchido.
 * Isso foi removido (agora todo atendimento com valor gera a receita,
 * independente do status do cliente), mas a mudanca so entra em vigor
 * quando o atendimento e salvo de novo. Esse script aplica a mesma regra
 * de uma vez so em cima de tudo que ja esta gravado, sem precisar abrir e
 * salvar atendimento por atendimento na mao.
 *
 * E seguro rodar mais de uma vez - so cria/atualiza/remove o que estiver
 * diferente do que deveria ser; atendimento ja sincronizado corretamente
 * fica intocado.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo):
 *   npx tsx scripts/backfillAttendanceTransactions.ts
 *
 * Rodando so pra ver o que mudaria, sem gravar nada:
 *   npx tsx scripts/backfillAttendanceTransactions.ts --dry-run
 */
import "dotenv/config";
import { prisma } from "../src/db";

const DRY_RUN = process.argv.includes("--dry-run");

async function main() {
  const attendances = await prisma.visitAttendance.findMany({
    include: {
      services: true,
      visit: true,
    },
    orderBy: { createdAt: "asc" },
  });

  let created = 0;
  let updated = 0;
  let removed = 0;
  let unchanged = 0;

  for (const attendance of attendances) {
    const totalServiceValue = attendance.services.reduce(
      (total, service) => total + Number(service.value ?? 0),
      0,
    );

    const existing = await prisma.transaction.findUnique({
      where: {
        visitAttendanceId_origin: { visitAttendanceId: attendance.id, origin: "ATENDIMENTO" },
      },
    });

    if (totalServiceValue > 0) {
      const amount = totalServiceValue.toFixed(2);

      if (!existing) {
        console.log(
          `[criar]     attendance ${attendance.id} (visita ${attendance.visit.id}, ${attendance.visit.date}) -> R$ ${amount}`,
        );
        created += 1;

        if (!DRY_RUN) {
          await prisma.transaction.create({
            data: {
              type: "RECEITA",
              description: `Atendimento - visita ${attendance.visit.type || ""}`.trim(),
              amount,
              dueDate: attendance.visit.date,
              clientId: attendance.visit.clientId,
              notes: "Gerado automaticamente a partir do atendimento (backfill).",
              visitAttendanceId: attendance.id,
              origin: "ATENDIMENTO",
            },
          });
        }
      } else if (existing.amount !== amount || existing.dueDate !== attendance.visit.date) {
        console.log(
          `[atualizar] attendance ${attendance.id} -> de R$ ${existing.amount} para R$ ${amount}`,
        );
        updated += 1;

        if (!DRY_RUN) {
          await prisma.transaction.update({
            where: { id: existing.id },
            data: { amount, dueDate: attendance.visit.date, clientId: attendance.visit.clientId },
          });
        }
      } else {
        unchanged += 1;
      }
    } else if (existing) {
      console.log(`[remover]   attendance ${attendance.id} (sem valor lancado)`);
      removed += 1;

      if (!DRY_RUN) {
        await prisma.transaction.delete({ where: { id: existing.id } });
      }
    } else {
      unchanged += 1;
    }
  }

  console.log("---");
  console.log(`${DRY_RUN ? "[dry-run] " : ""}Atendimentos verificados: ${attendances.length}`);
  console.log(`Criados:        ${created}`);
  console.log(`Atualizados:    ${updated}`);
  console.log(`Removidos:      ${removed}`);
  console.log(`Sem alteração:  ${unchanged}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
