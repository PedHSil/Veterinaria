/**
 * Trava para scripts que APAGAM dados (seed.ts, seedDemo.ts).
 *
 * O .env deste projeto aponta pro banco de producao (MySQL da Hostinger). Antes, um
 * `npm run seed` ou `npm run seed:demo` digitado por engano apagava todas as
 * tabelas de producao sem perguntar nada. Agora o script so roda se a
 * variavel CONFIRM_WIPE_DB tiver exatamente o host do banco que vai ser
 * apagado - obriga a pessoa a olhar pra qual banco esta apontando:
 *
 *   CONFIRM_WIPE_DB=<host do MySQL> npm run seed:demo
 */
export function confirmDestructive(scriptName: string): void {
  // So DATABASE_URL: e o banco que o Prisma Client realmente usa (desde a
  // troca pro MySQL nao existe mais DIRECT_URL - se ainda sobrar um no .env,
  // ele apontaria pro Supabase e a trava conferiria o banco errado).
  const url = process.env.DATABASE_URL ?? "";
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // URL invalida - o Prisma vai reclamar de qualquer jeito.
  }

  if (!host || process.env.CONFIRM_WIPE_DB !== host) {
    console.error(
      `\n${scriptName} APAGA todos os dados do banco em "${host || "(DATABASE_URL nao definida)"}".\n` +
        `Para confirmar, rode de novo com CONFIRM_WIPE_DB=${host || "<host do banco>"}\n`,
    );
    process.exit(1);
  }
}
