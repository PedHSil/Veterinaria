import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Contador de banco por requisicao.
 *
 * O objetivo aqui e diagnostico: saber, pra CADA requisicao, quantas idas ao
 * banco ela fez e quanto tempo somou nelas. Isso e o que separa "o banco
 * esta lento" de "a requisicao faz 12 consultas sequenciais" - dois
 * problemas com solucoes completamente diferentes.
 *
 * O numero sai em dois lugares:
 *   - no header `Server-Timing` da resposta (visivel na aba Network do
 *     navegador, sem precisar de ferramenta nenhuma);
 *   - numa linha de log por requisicao (visivel em Netlify > Functions >
 *     Logs).
 *
 * Usa AsyncLocalStorage porque um middleware do Prisma nao tem como saber
 * sozinho qual requisicao disparou aquela query - o contexto viaja junto com
 * a cadeia de await.
 */

export interface RequestStats {
  dbMs: number;
  queries: number;
}

export const requestContext = new AsyncLocalStorage<RequestStats>();

/** Chamado pelo middleware do Prisma a cada query concluida. */
export function recordQuery(durationMs: number): void {
  const stats = requestContext.getStore();
  if (!stats) return;
  stats.dbMs += durationMs;
  stats.queries += 1;
}
