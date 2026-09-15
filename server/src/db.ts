import { PrismaClient } from "@prisma/client";

import { recordQuery } from "./lib/requestContext";

/**
 * Cliente Prisma - com tres cuidados que fazem diferenca real rodando como
 * Netlify Function.
 *
 * 1. SINGLETON DE VERDADE (globalThis)
 *    `export const prisma = new PrismaClient()` no topo do modulo ja e
 *    reaproveitado enquanto a mesma instancia da function estiver "quente".
 *    Mas em dev com `tsx watch`, e em qualquer situacao em que o modulo seja
 *    recarregado, isso cria um cliente novo a cada reload - cada um com seu
 *    proprio pool de conexoes, que ninguem fecha. Guardar no globalThis
 *    evita esse vazamento.
 *
 * 2. CONEXAO ADIANTADA (`$connect` no carregamento do modulo)
 *    Por padrao o Prisma so conecta na primeira query. Isso joga o custo do
 *    handshake TCP+TLS com o pooler pra dentro da primeira requisicao. Como
 *    a Netlify executa o topo do modulo enquanto ainda esta inicializando a
 *    function, disparar `$connect()` aqui adianta esse trabalho e tira
 *    algumas centenas de ms da primeira resposta.
 *
 * 3. MEDICAO
 *    O middleware abaixo soma tempo e quantidade de queries por requisicao -
 *    ver src/lib/requestContext.ts e src/middleware/timing.ts.
 *
 * IMPORTANTE - variavel de ambiente:
 *    Se DATABASE_URL for a URL do pooler (Supabase, porta 6543), garanta que
 *    termina em `?pgbouncer=true&connection_limit=1`. Sem `pgbouncer=true` da
 *    erro intermitente de "prepared statement already exists"; sem
 *    `connection_limit=1` cada instancia da function abre um pool proprio e
 *    o limite de conexoes do pooler estoura quando varias sobem juntas.
 */

const globalForPrisma = globalThis as unknown as {
  __veterinariaPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: [
      { emit: "event", level: "query" },
      { emit: "stdout", level: "warn" },
      { emit: "stdout", level: "error" },
    ],
  });

  // Log do SQL cru - ligue com PRISMA_LOG_QUERIES=1 quando estiver
  // investigando. Fica desligado por padrao porque e barulhento e o tempo
  // por requisicao ja sai no Server-Timing.
  if (process.env.PRISMA_LOG_QUERIES === "1") {
    client.$on("query", (event) => {
      console.log(`[sql ${event.duration}ms] ${event.query}`);
    });
  }

  // Contabiliza cada ida ao banco na requisicao atual.
  client.$use(async (params, next) => {
    const startedAt = Date.now();
    try {
      return await next(params);
    } finally {
      recordQuery(Date.now() - startedAt);
    }
  });

  return client;
}

export const prisma = globalForPrisma.__veterinariaPrisma ?? createPrismaClient();

globalForPrisma.__veterinariaPrisma = prisma;

// Adianta o handshake com o banco (ver item 2 acima). O catch e obrigatorio:
// se o banco estiver fora do ar no momento em que a function sobe, queremos
// que a requisicao falhe com um erro tratado na rota, nao que o processo
// morra com uma promise rejeitada sem dono.
void prisma.$connect().catch((err: unknown) => {
  console.error("Falha ao conectar no banco durante a inicializacao:", err);
});
