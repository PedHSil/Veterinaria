import "dotenv/config";

import type { Handler } from "@netlify/functions";
import { generateMonthlyFees } from "../../src/jobs/generateMonthlyFees";

/**
 * Netlify Scheduled Function - roda sozinha, sem precisar ninguém abrir a
 * plataforma, todo dia 5 de cada mês (ver o bloco
 * [functions."generate-monthly-fees"] em netlify.toml, na raiz do repo, que
 * define esse horário). Diferente da function `api` (que atende chamadas
 * HTTP normais do front-end), essa aqui só é disparada pela própria Netlify
 * no horário agendado - não tem rota, não é chamada pelo navegador.
 *
 * A lógica de verdade (quem é cobrado, quanto, e como evita duplicar) fica
 * em src/jobs/generateMonthlyFees.ts, compartilhada com o script de teste
 * manual (scripts/generateMonthlyFeesNow.ts).
 */
export const handler: Handler = async () => {
  try {
    const result = await generateMonthlyFees();

    console.log(
      `Mensalidades geradas (vencimento ${result.dueDate}): ${result.created.length} criadas, ` +
        `${result.skippedAlreadyGenerated.length} já existiam, ${result.skippedNoFee} sem mensalidade configurada.`,
    );

    return { statusCode: 200, body: JSON.stringify(result) };
  } catch (err) {
    console.error("Falha ao gerar mensalidades:", err);
    return { statusCode: 500, body: "Falha ao gerar mensalidades" };
  }
};
