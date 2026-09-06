import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { clientsMock } from "../../veterinaria-app/src/mocks/clients";
import { animalsMock } from "../../veterinaria-app/src/mocks/animals";
import { visitsMock } from "../../veterinaria-app/src/mocks/visits";
import { prescriptionsMock } from "../../veterinaria-app/src/mocks/prescriptions";
import { purchaseExamsMock } from "../../veterinaria-app/src/mocks/purchaseExams";
import { inventoryMock } from "../../veterinaria-app/src/mocks/inventory";
import { purchasesMock } from "../../veterinaria-app/src/mocks/purchases";
import { transactionsMock } from "../../veterinaria-app/src/mocks/financial";
import { usersMock } from "../../veterinaria-app/src/mocks/users";
import { clinicSettingsMock } from "../../veterinaria-app/src/mocks/clinicSettings";

const prisma = new PrismaClient();

async function main() {
  console.log("Limpando dados existentes...");

  await prisma.medication.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.purchaseExam.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchase.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.animal.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.client.deleteMany();
  await prisma.systemUser.deleteMany();

  console.log("Inserindo clientes...");
  for (const client of clientsMock) {
    await prisma.client.create({ data: client });
  }

  console.log("Inserindo animais...");
  for (const animal of animalsMock) {
    await prisma.animal.create({ data: animal });
  }

  console.log("Inserindo itens de estoque...");
  for (const item of inventoryMock) {
    await prisma.inventoryItem.create({ data: item });
  }

  console.log("Inserindo visitas...");
  for (const visit of visitsMock) {
    const { animalIds, ...rest } = visit;
    await prisma.visit.create({
      data: {
        ...rest,
        animals: { connect: animalIds.map((id) => ({ id })) },
      },
    });
  }

  console.log("Inserindo receitas...");
  for (const prescription of prescriptionsMock) {
    const { medications, visitId, ...rest } = prescription;
    await prisma.prescription.create({
      data: {
        ...rest,
        visitId: visitId || null,
        medications: { create: medications },
      },
    });
  }

  console.log("Inserindo exames de compra...");
  for (const exam of purchaseExamsMock) {
    await prisma.purchaseExam.create({ data: exam });
  }

  console.log("Inserindo compras...");
  for (const purchase of purchasesMock) {
    const { items, ...rest } = purchase;
    await prisma.purchase.create({
      data: {
        ...rest,
        items: { create: items },
      },
    });
  }

  console.log("Inserindo lancamentos financeiros...");
  for (const transaction of transactionsMock) {
    const { clientId, ...rest } = transaction;
    await prisma.transaction.create({
      data: { ...rest, clientId: clientId || null },
    });
  }

  console.log("Inserindo usuarios...");
  const defaultPasswordHash = await bcrypt.hash("123456", 10);
  for (const user of usersMock) {
    await prisma.systemUser.create({ data: { ...user, password: defaultPasswordHash } });
  }
  console.log("Senha padrao de todos os usuarios de teste: 123456");

  console.log("Inserindo configuracoes da clinica...");
  await prisma.clinicSettings.upsert({
    where: { id: clinicSettingsMock.id },
    update: clinicSettingsMock,
    create: clinicSettingsMock,
  });

  console.log("Seed concluido com sucesso.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
