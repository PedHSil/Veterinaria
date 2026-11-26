import type { NextFunction, Request, Response } from "express";

import { requestContext, type RequestStats } from "../lib/requestContext";

/**
 * Mede cada requisicao e devolve o resultado de duas formas:
 *
 *   - Header `Server-Timing` - o navegador mostra isso na aba Network
 *     (coluna Timing), sem precisar instalar nada:
 *         Server-Timing: db;dur=42;desc="3 queries", total;dur=57.3
 *
 *   - Uma linha de log por requisicao, visivel em Netlify > Functions > Logs:
 *         GET /visits 200 - total 57.3ms | db 42.0ms em 3 queries
 *
 * Como ler o resultado:
 *   - `db` alto e `queries` baixo  -> o banco esta lento de verdade (indice
 *     faltando, tabela grande, plano ruim).
 *   - `db` alto e `queries` alto   -> a rota faz idas demais ao banco; o
 *     custo e latencia de rede acumulada, nao o banco.
 *   - `db` baixo mas `total` alto  -> o tempo esta fora do banco: cold start
 *     da function, serializacao de payload grande, geracao de PDF.
 *
 * Esse terceiro caso e o mais comum em ambiente serverless, e e exatamente o
 * que nao da pra ver sem medir.
 */
/**
 * O header expoe pra qualquer cliente quanto tempo cada requisicao passa no
 * banco e quantas queries faz - informacao util pra quem investiga, mas
 * tambem pra quem quer mapear a API. Fica ligado no dev local e, em
 * producao, so quando EXPOSE_SERVER_TIMING=1 (ligue temporariamente no painel
 * da Netlify pra diagnosticar latencia). A linha de log sai sempre.
 */
const EXPOSE_HEADER =
  process.env.EXPOSE_SERVER_TIMING === "1" ||
  (process.env.NODE_ENV !== "production" && !process.env.AWS_LAMBDA_FUNCTION_NAME);

export function requestTiming(req: Request, res: Response, next: NextFunction) {
  const stats: RequestStats = { dbMs: 0, queries: 0 };
  const startedAt = process.hrtime.bigint();

  const finish = () => {
    const totalMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

    // O header precisa ser gravado antes de os cabecalhos irem pro cliente -
    // por isso o gancho e no writeHead, e nao no evento "finish" (que so
    // dispara depois que a resposta ja foi enviada).
    if (EXPOSE_HEADER && !res.headersSent) {
      res.setHeader(
        "Server-Timing",
        `db;dur=${stats.dbMs};desc="${stats.queries} queries", total;dur=${totalMs.toFixed(1)}`,
      );
    }

    console.log(
      `${req.method} ${req.path} ${res.statusCode} - total ${totalMs.toFixed(1)}ms | ` +
        `db ${stats.dbMs.toFixed(1)}ms em ${stats.queries} queries`,
    );
  };

  const originalWriteHead = res.writeHead.bind(res);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  res.writeHead = function patchedWriteHead(this: Response, ...args: any[]) {
    finish();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (originalWriteHead as any)(...args);
  } as typeof res.writeHead;

  requestContext.run(stats, () => next());
}
