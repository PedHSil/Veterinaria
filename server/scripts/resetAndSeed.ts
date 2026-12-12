/**
 * Reset completo do banco + carga inicial, pedido pelo Pedro pra "limpar o
 * banco" antes de ir pra produção de verdade:
 *
 *   1. Apaga TODOS os dados operacionais (clientes, animais, visitas,
 *      atendimentos, financeiro, cobranças, estoque, catálogo de serviços,
 *      receitas, exames de compra e usuários do sistema) - TRUNCATE ...
 *      CASCADE, irreversível. NÃO toca em ClinicSettings (nome/endereço/
 *      dados bancários da clínica, se já estiverem configurados).
 *   2. Cria duas contas em SystemUser:
 *        - uma conta ADMIN "master" oculta (hidden=true - não aparece na
 *          lista de Usuários pra mais ninguém, nem pode ser editada/
 *          excluída por outra conta) com o e-mail do Pedro.
 *        - uma conta ADMIN normal (visível) com o e-mail
 *          giardellivet123@gmail.com.
 *      As senhas são geradas aqui (consts abaixo) - troque pela sua depois
 *      do primeiro login, em "Trocar senha".
 *   3. Importa os itens de estoque (remédios + produtos de higiene) e os
 *      serviços de valor fixo extraídos da planilha
 *      "Tabela de remédio 05_11_2026", em scripts/data/remedios-seed.json -
 *      itens de estoque entram com quantidade 0 (é só uma lista de preços
 *      antiga, não o estoque físico atual).
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo):
 *   npx tsx scripts/resetAndSeed.ts
 *
 * O script pede uma confirmação digitada antes de apagar qualquer coisa -
 * mostra o host do banco (sem a senha) pra você confirmar que é o banco
 * certo antes de continuar. Não tem como desfazer depois de confirmado.
 */
import "dotenv/config";
import readline from "node:readline";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import type { InventoryCategory } from "@prisma/client";
import { prisma } from "../src/db";

// ---- Contas novas (troque a senha depois do primeiro login) ----
// As senhas sao geradas a cada execucao e mostradas so no terminal - antes
// ficavam escritas aqui no codigo, ou seja, no repositorio do GitHub, ao
// alcance de qualquer um com acesso ao codigo.
const MASTER_EMAIL = "pedroh422silva@gmail.com";
const MASTER_PASSWORD = randomPassword();

const GIARDELLI_EMAIL = "giardellivet123@gmail.com";
const GIARDELLI_PASSWORD = randomPassword();

function randomPassword(): string {
  return randomBytes(12).toString("base64url");
}

const SEED_DATA_PATH = path.join(__dirname, "data", "remedios-seed.json");

interface SeedInventoryItem {
  name: string;
  category: InventoryCategory;
  unit: string;
  salePrice: string;
}
interface SeedServiceCatalogItem {
  name: string;
  price: string;
}
interface SeedData {
  inventoryItems: SeedInventoryItem[];
  serviceCatalog: SeedServiceCatalogItem[];
}

function maskedDatabaseHost(): string {
  const url = process.env.DATABASE_URL || "";
  const match = url.match(/@([^/]+)\//);
  return match ? match[1] : "(DATABASE_URL não encontrada no .env)";
}

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function confirmOrAbort() {
  console.log("==================================================================");
  console.log("ATENÇÃO: isso vai APAGAR TODOS os dados de Clientes, Animais,");
  console.log("Visitas/Atendimentos, Financeiro, Cobranças, Estoque, Catálogo de");
  console.log("Serviços, Receitas, Exames de Compra e Usuários do sistema.");
  console.log("Não apaga ClinicSettings (configurações da clínica).");
  console.log("");
  console.log("Banco de destino (host, sem a senha):", maskedDatabaseHost());
  console.log("Essa ação NÃO pode ser desfeita.");
  console.log("==================================================================");

  const answer = await ask('Digite exatamente "APAGAR TUDO" para continuar: ');
  if (answer !== "APAGAR TUDO") {
    console.log("Cancelado - nada foi alterado.");
    process.exit(1);
  }
}

async function resetDatabase() {
  console.log("\nApagando dados...");
  // Era um TRUNCATE ... CASCADE (so existe no Postgres). No MySQL, apaga
  // na ordem inversa das dependencias (filhos antes dos pais), numa
  // transacao so - os vinculos muitos-para-muitos (_AnimalToClient,
  // _AnimalToVisit) somem junto com Animal/Visit. ClinicSettings fica de
  // fora de proposito.
  await prisma.$transaction([
    prisma.attendanceServiceInstallment.deleteMany(),
    prisma.chargeInstallment.deleteMany(),
    prisma.chargeItem.deleteMany(),
    prisma.charge.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.attendanceService.deleteMany(),
    prisma.attendanceSupply.deleteMany(),
    prisma.visitAttendance.deleteMany(),
    prisma.medication.deleteMany(),
    prisma.prescription.deleteMany(),
    prisma.purchaseExam.deleteMany(),
    prisma.visit.deleteMany(),
    prisma.purchaseItem.deleteMany(),
    prisma.purchase.deleteMany(),
    prisma.inventoryItem.deleteMany(),
    prisma.serviceCatalog.deleteMany(),
    prisma.animal.deleteMany(),
    prisma.client.deleteMany(),
    prisma.systemUser.deleteMany(),
  ]);
  console.log("Banco limpo.");
}

async function createUsers() {
  console.log("\nCriando usuários...");

  const masterHash = await bcrypt.hash(MASTER_PASSWORD, 10);
  await prisma.systemUser.create({
    data: {
      name: "Pedro Henrique",
      email: MASTER_EMAIL,
      phone: "",
      role: "ADMIN",
      active: true,
      hidden: true,
      password: masterHash,
    },
  });
  console.log(`  - Master oculto criado: ${MASTER_EMAIL}`);

  const giardelliHash = await bcrypt.hash(GIARDELLI_PASSWORD, 10);
  await prisma.systemUser.create({
    data: {
      name: "Giardelli Vet",
      email: GIARDELLI_EMAIL,
      phone: "",
      role: "ADMIN",
      active: true,
      hidden: false,
      password: giardelliHash,
    },
  });
  console.log(`  - Admin visível criado: ${GIARDELLI_EMAIL}`);
}

async function importSeedData() {
  console.log("\nImportando planilha de remédios/serviços...");

  if (!fs.existsSync(SEED_DATA_PATH)) {
    console.log(`  Arquivo não encontrado (${SEED_DATA_PATH}) - pulando importação.`);
    return;
  }

  const raw = fs.readFileSync(SEED_DATA_PATH, "utf-8");
  const data: SeedData = JSON.parse(raw);

  if (data.inventoryItems?.length) {
    await prisma.inventoryItem.createMany({
      data: data.inventoryItems.map((item) => ({
        name: item.name,
        category: item.category,
        unit: item.unit,
        quantity: 0,
        minQuantity: 0,
        expirationDate: "",
        batchNumber: "",
        supplier: "",
        notes: "",
        purchasePrice: "0",
        salePrice: item.salePrice,
      })),
    });
    console.log(`  - ${data.inventoryItems.length} itens de estoque importados (quantidade 0).`);
  }

  if (data.serviceCatalog?.length) {
    await prisma.serviceCatalog.createMany({
      data: data.serviceCatalog.map((item) => ({
        name: item.name,
        price: item.price,
        active: true,
      })),
    });
    console.log(`  - ${data.serviceCatalog.length} serviços de valor fixo importados.`);
  }
}

async function main() {
  await confirmOrAbort();
  await resetDatabase();
  await createUsers();
  await importSeedData();

  console.log("\n==================================================================");
  console.log("Pronto! Guarde essas senhas agora - troque depois do primeiro login:");
  console.log(`  ${MASTER_EMAIL}  (oculto, não aparece em Usuários)  senha: ${MASTER_PASSWORD}`);
  console.log(`  ${GIARDELLI_EMAIL}  senha: ${GIARDELLI_PASSWORD}`);
  console.log("==================================================================");
}

main()
  .catch((err) => {
    console.error("Erro:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
