/**
 * Copia todos os dados do banco antigo (Postgres/Supabase,
 * prisma/schema.postgres-legacy.prisma) pro banco novo no MySQL da Hostinger
 * (prisma/schema.prisma). Espelha o scripts/migrate-to-supabase.ts, so no
 * sentido contrario e cobrindo os modelos adicionados desde aquela migracao
 * (Charge/ChargeItem/ChargeInstallment, ServiceCatalog,
 * AttendanceServiceInstallment, Animal.owners como muitos-para-muitos).
 *
 * Como rodar (dentro de `server`):
 *   npm run prisma:generate:postgres-legacy   (client que le o Supabase)
 *   npx prisma generate                       (client do MySQL, o "normal")
 *   npm run db:mysql:init                     (cria as tabelas no MySQL vazio)
 *   npm run migrate:to-mysql                  (este script)
 *
 * Variaveis de ambiente (server/.env):
 *   LEGACY_DATABASE_URL - connection string DIRETA do Supabase (origem) - o
 *                         valor que antes estava em DIRECT_URL.
 *   DATABASE_URL        - connection string do MySQL da Hostinger (destino).
 *
 * Seguranca:
 * - So le do Supabase (nunca escreve la) - se algo der errado, o banco antigo
 *   continua intacto.
 * - Antes de gravar qualquer coisa, confere se o MySQL esta vazio (pra nao
 *   duplicar dados se rodar duas vezes) e se algum texto do Supabase e maior
 *   do que a coluna correspondente no MySQL aceita (VARCHAR(191)) - se tiver,
 *   para e lista o que precisa virar @db.Text no schema, sem gravar nada.
 * - Preserva os IDs (UUID) e as datas de criacao/atualizacao originais.
 */
import "dotenv/config";

import { Prisma, PrismaClient } from "@prisma/client";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { PrismaClient: LegacyPrismaClient } = require("../node_modules/.prisma/client-postgres-legacy");

const legacyUrl = process.env.LEGACY_DATABASE_URL;
const targetUrl = process.env.DATABASE_URL;

if (!legacyUrl) {
  console.error("Defina LEGACY_DATABASE_URL no .env (a connection string DIRETA do Supabase - o antigo DIRECT_URL).");
  process.exit(1);
}
if (!targetUrl || !targetUrl.startsWith("mysql://")) {
  console.error("DATABASE_URL no .env precisa ser a connection string do MySQL da Hostinger (comecando com mysql://).");
  process.exit(1);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const legacy: any = new LegacyPrismaClient({ datasources: { db: { url: legacyUrl } } });
const target = new PrismaClient({ datasources: { db: { url: targetUrl } } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const models = Prisma.dmmf.datamodel.models;

function accessor(modelName: string) {
  return modelName.charAt(0).toLowerCase() + modelName.slice(1);
}

/**
 * Ajustes linha a linha pro formato que o Prisma aceita no `create`:
 * Json opcional nulo precisa ser Prisma.DbNull (null literal da erro).
 */
function prepare(modelName: string, row: Row): Row {
  const model = models.find((m) => m.name === modelName)!;
  const data: Row = { ...row };
  for (const field of model.fields) {
    if (field.type === "Json" && data[field.name] === null) {
      data[field.name] = Prisma.DbNull;
    }
  }
  return data;
}

// Ordem de insercao: quem nao depende de ninguem primeiro. Transaction vem
// ANTES de ChargeInstallment/AttendanceServiceInstallment (as duas tem um
// transactionId apontando pra ela). Animal e Visit sao tratados a parte por
// causa das relacoes muitos-para-muitos.
const ORDER = [
  "SystemUser",
  "ClinicSettings",
  "ServiceCatalog",
  "Client",
  "InventoryItem",
  "Animal",
  "Visit",
  "VisitAttendance",
  "AttendanceSupply",
  "AttendanceService",
  "Prescription",
  "Medication",
  "PurchaseExam",
  "Purchase",
  "PurchaseItem",
  "Transaction",
  "Charge",
  "ChargeItem",
  "ChargeInstallment",
  "AttendanceServiceInstallment",
] as const;

async function main() {
  // Garante que a lista acima cobre todos os modelos do schema - se alguem
  // adicionar um modelo novo e esquecer daqui, o script para em vez de
  // "migrar" deixando uma tabela pra tras.
  const missing = models.map((m) => m.name).filter((name) => !(ORDER as readonly string[]).includes(name));
  if (missing.length > 0) {
    throw new Error(`Modelos fora da lista de migracao: ${missing.join(", ")}`);
  }

  // 1. MySQL precisa estar vazio.
  for (const name of ORDER) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const count = await (target as any)[accessor(name)].count();
    if (count > 0) {
      throw new Error(
        `O MySQL ja tem dados (${name}: ${count} registro(s)). Esse script so roda num banco vazio - ` +
          "pra repetir, recrie as tabelas (npx prisma migrate reset) e rode de novo.",
      );
    }
  }

  // 2. Le tudo do Supabase.
  console.log("Lendo do Supabase (Postgres)...");
  const data: Record<string, Row[]> = {};
  for (const name of ORDER) {
    const include =
      name === "Animal"
        ? { owners: { select: { id: true } } }
        : name === "Visit"
          ? { animals: { select: { id: true } } }
          : undefined;
    data[name] = await legacy[accessor(name)].findMany(include ? { include } : undefined);
    console.log(`- ${name}: ${data[name].length} registro(s)`);
  }

  // 3. Confere tamanho dos textos contra as colunas VARCHAR(191) do MySQL.
  const tooLong: string[] = [];
  for (const name of ORDER) {
    const model = models.find((m) => m.name === name)!;
    const varcharFields = model.fields.filter((f) => f.kind === "scalar" && f.type === "String" && !f.nativeType);
    for (const row of data[name]) {
      for (const field of varcharFields) {
        const value = row[field.name];
        if (typeof value === "string" && value.length > 191) {
          tooLong.push(`${name}.${field.name} (id ${row.id}): ${value.length} caracteres`);
        }
      }
    }
  }
  if (tooLong.length > 0) {
    console.error("\nTextos maiores que a coluna do MySQL (VARCHAR 191) - nada foi gravado:");
    tooLong.forEach((line) => console.error(`  ${line}`));
    console.error("\nMarque esses campos com @db.Text no prisma/schema.prisma e recrie as tabelas antes de rodar de novo.");
    process.exitCode = 1;
    return;
  }

  // 4. Grava no MySQL, na ordem.
  console.log("\nGravando no MySQL da Hostinger...");
  for (const name of ORDER) {
    const rows = data[name];
    for (const row of rows) {
      if (name === "Animal") {
        const { owners, ...rest } = row;
        await target.animal.create({
          data: {
            ...(prepare(name, rest) as Prisma.AnimalCreateInput),
            owners: { connect: owners.map((c: { id: string }) => ({ id: c.id })) },
          },
        });
      } else if (name === "Visit") {
        const { animals, ...rest } = row;
        await target.visit.create({
          data: {
            ...(prepare(name, rest) as Prisma.VisitUncheckedCreateInput),
            animals: { connect: animals.map((a: { id: string }) => ({ id: a.id })) },
          },
        });
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (target as any)[accessor(name)].create({ data: prepare(name, row) });
      }
    }
    console.log(`- ${name}: ${rows.length} gravado(s)`);
  }

  // 5. Confere: mesma quantidade de registros dos dois lados.
  console.log("\nConferindo contagens...");
  let ok = true;
  for (const name of ORDER) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const count = await (target as any)[accessor(name)].count();
    const expected = data[name].length;
    const status = count === expected ? "ok" : "DIFERENTE";
    if (count !== expected) ok = false;
    console.log(`- ${name}: Supabase ${expected} / MySQL ${count} ${status}`);
  }

  console.log(ok ? "\nMigracao concluida - tudo bateu." : "\nATENCAO: alguma contagem nao bateu - veja acima.");
  if (!ok) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error("\nErro durante a migracao:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await legacy.$disconnect();
    await target.$disconnect();
  });
