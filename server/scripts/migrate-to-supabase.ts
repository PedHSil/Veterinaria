/**
 * Copia todos os dados do banco local antigo (MariaDB/MySQL) pro banco novo
 * no Supabase (Postgres). Roda uma vez so, na maquina onde o MariaDB local
 * esta rodando (o Supabase e alcancavel de qualquer lugar com internet, mas
 * o banco local so responde em 127.0.0.1 - ou seja, so da sua propria
 * maquina).
 *
 * Como rodar (depois de configurar as variaveis abaixo no .env):
 *   npx prisma generate --schema=prisma/schema.mysql-legacy.prisma
 *   npx prisma generate
 *   npx tsx scripts/migrate-to-supabase.ts
 *
 * Variaveis de ambiente necessarias (server/.env):
 *   LEGACY_DATABASE_URL - a *antiga* DATABASE_URL do MariaDB local
 *                         (a mesma que ja estava no .env antes de mexer em
 *                         Supabase - algo como mysql://vet_app:...@127.0.0.1:3306/veterinaria_db)
 *   DIRECT_URL          - a connection string DIRETA do Supabase (nao a
 *                         "pooled"/pgbouncer) - usar a direta aqui evita
 *                         problemas de timeout/transacao com o pooler numa
 *                         carga de dados grande de uma vez so.
 *
 * O script preserva os IDs (UUID) e as datas de criacao/atualizacao
 * originais - os registros no Supabase ficam identicos aos do banco local,
 * so num banco diferente.
 */
import "dotenv/config";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { PrismaClient: LegacyPrismaClient } = require("../node_modules/.prisma/client-mysql-legacy");
import { PrismaClient } from "@prisma/client";

const legacyUrl = process.env.LEGACY_DATABASE_URL;
const targetUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!legacyUrl) {
  console.error("Defina LEGACY_DATABASE_URL no .env (a DATABASE_URL antiga, do MariaDB local).");
  process.exit(1);
}
if (!targetUrl) {
  console.error("Defina DIRECT_URL (ou DATABASE_URL) no .env com a connection string do Supabase.");
  process.exit(1);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const legacy: any = new LegacyPrismaClient({ datasources: { db: { url: legacyUrl } } });
const target = new PrismaClient({ datasources: { db: { url: targetUrl } } });

async function copyMany<T extends Record<string, unknown>>(label: string, rows: T[], write: (data: T) => Promise<unknown>) {
  console.log(`- ${label}: ${rows.length} registro(s)`);
  for (const row of rows) {
    await write(row);
  }
}

async function main() {
  console.log("Lendo do banco local e gravando no Supabase...\n");

  // Ordem importa: modelos sem dependencia primeiro, depois quem depende
  // deles - senao a foreign key falha ao tentar inserir.

  const users = await legacy.systemUser.findMany();
  await copyMany("Usuarios do sistema", users, (row: any) => target.systemUser.create({ data: row }));

  const clinicSettings = await legacy.clinicSettings.findMany();
  await copyMany("Configuracoes da clinica", clinicSettings, (row: any) => target.clinicSettings.create({ data: row }));

  const clients = await legacy.client.findMany();
  await copyMany("Clientes", clients, (row: any) => target.client.create({ data: row }));

  const inventoryItems = await legacy.inventoryItem.findMany();
  await copyMany("Itens de estoque", inventoryItems, (row: any) => target.inventoryItem.create({ data: row }));

  const animals = await legacy.animal.findMany();
  await copyMany("Animais", animals, (row: any) => target.animal.create({ data: row }));

  // Visit tem uma relacao muitos-para-muitos com Animal (visita pode
  // envolver varios animais) - isso nao e uma coluna comum, entao precisa
  // buscar quais animais cada visita tem no banco antigo e reconectar no
  // banco novo via "connect" (os animais ja foram copiados no passo acima).
  const visits = await legacy.visit.findMany({ include: { animals: { select: { id: true } } } });
  console.log(`- Visitas: ${visits.length} registro(s)`);
  for (const visit of visits) {
    const { animals: visitAnimals, ...visitData } = visit;
    await target.visit.create({
      data: {
        ...visitData,
        animals: { connect: visitAnimals.map((a: { id: string }) => ({ id: a.id })) },
      },
    });
  }

  const attendances = await legacy.visitAttendance.findMany();
  await copyMany("Atendimentos", attendances, (row: any) => target.visitAttendance.create({ data: row }));

  const attendanceSupplies = await legacy.attendanceSupply.findMany();
  await copyMany("Insumos usados em atendimentos", attendanceSupplies, (row: any) =>
    target.attendanceSupply.create({ data: row }),
  );

  const attendanceServices = await legacy.attendanceService.findMany();
  await copyMany("Servicos cobrados em atendimentos", attendanceServices, (row: any) =>
    target.attendanceService.create({ data: row }),
  );

  const prescriptions = await legacy.prescription.findMany();
  await copyMany("Receitas", prescriptions, (row: any) => target.prescription.create({ data: row }));

  const medications = await legacy.medication.findMany();
  await copyMany("Medicamentos das receitas", medications, (row: any) => target.medication.create({ data: row }));

  const purchaseExams = await legacy.purchaseExam.findMany();
  await copyMany("Exames de compra", purchaseExams, (row: any) => target.purchaseExam.create({ data: row }));

  const purchases = await legacy.purchase.findMany();
  await copyMany("Compras", purchases, (row: any) => target.purchase.create({ data: row }));

  const purchaseItems = await legacy.purchaseItem.findMany();
  await copyMany("Itens de compra", purchaseItems, (row: any) => target.purchaseItem.create({ data: row }));

  const transactions = await legacy.transaction.findMany();
  await copyMany("Lancamentos financeiros", transactions, (row: any) => target.transaction.create({ data: row }));

  console.log("\nMigracao concluida.");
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
