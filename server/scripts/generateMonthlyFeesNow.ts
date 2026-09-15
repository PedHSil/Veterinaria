/**
 * Roda manualmente a geração de mensalidade do mês - a mesma lógica que a
 * Netlify Scheduled Function roda sozinha todo dia 5 (ver
 * netlify/functions/generate-monthly-fees.ts). Serve pra testar sem esperar
 * a data: lança a mensalidade de hoje pra cada cliente ATIVO com mensalidade
 * configurada (Client.monthlyFee > 0), e mostra no terminal o que foi
 * criado/pulado.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo):
 *   npx tsx scripts/generateMonthlyFeesNow.ts
 *
 * Seguro rodar mais de uma vez - é idempotente (não duplica lançamento pro
 * mesmo cliente no mesmo dia).
 */
import "dotenv/config";
import { prisma } from "../src/db";
import { generateMonthlyFees } from "../src/jobs/generateMonthlyFees";

async function main() {
  const result = await generateMonthlyFees();

  console.log("---");
  console.log(`Data de vencimento usada: ${result.dueDate}`);
  console.log(`Mensalidades criadas: ${result.created.length}`);
  for (const item of result.created) {
    console.log(`  - ${item.clientName}: R$ ${item.amount}`);
  }
  if (result.skippedAlreadyGenerated.length > 0) {
    console.log(
      `Já tinham mensalidade lançada hoje (puladas): ${result.skippedAlreadyGenerated.join(", ")}`,
    );
  }
  console.log(`Clientes ativos sem mensalidade configurada (pulados): ${result.skippedNoFee}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
