/**
 * Cria um atendimento de EXEMPLO com serviço parcelado, pra você conseguir
 * ver na prática como fica o parcelamento: as parcelas aparecendo como
 * linhas separadas no Financeiro e no PDF do atendimento, no mesmo formato
 * da fatura antiga da clínica (ex: "2x700,00 - 1ª parcela").
 *
 * Cria (ou reaproveita, se já existirem pelo nome) um cliente e dois
 * animais de exemplo, e SEMPRE cria uma visita nova (finalizada) com o
 * atendimento de cada animal:
 *   - Japloup: "Acompanhamento Veterinário" de R$ 700,00 em 2x (R$ 350,00 cada)
 *   - Luna:    "Acompanhamento Veterinário" de R$ 500,00 em 2x (R$ 250,00 cada)
 *
 * Depois de rodar, é só abrir a visita criada na plataforma (o ID sai no
 * console), conferir o Financeiro (4 transações: 2 parcelas por animal) e
 * baixar o PDF do atendimento pra comparar com o modelo da fatura antiga.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo,
 * DEPOIS de aplicar a migration `20260911130000_attendance_service_installments`
 * e rodar `npx prisma generate`):
 *   npx tsx scripts/seedInstallmentExample.ts
 *
 * Pode rodar mais de uma vez - o cliente e os animais são reaproveitados,
 * mas cada execução cria uma visita/atendimento novos (não fica lotando o
 * Financeiro de duplicata do mesmo exemplo, mas também não reaproveita a
 * visita - se quiser repetir o teste do zero, apague a visita de exemplo
 * pela própria plataforma antes de rodar de novo).
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/db";
import { addMonths, splitIntoInstallments } from "../src/utils/installments";

const CLIENT_NAME = "Cliente Exemplo (Parcelamento)";

async function ensureClient() {
  const existing = await prisma.client.findFirst({ where: { name: CLIENT_NAME } });
  if (existing) return existing;

  return prisma.client.create({
    data: {
      name: CLIENT_NAME,
      responsible: "Exemplo da Silva",
      phone: "(19) 99999-0000",
      email: "exemplo@cliente.com",
      document: "000.000.000-00",
      type: "PESSOA_FISICA",
      city: "Valinhos",
      state: "SP",
      address: "Endereço de exemplo, 123",
      notes: "Cliente criado automaticamente pelo script de exemplo de parcelamento (scripts/seedInstallmentExample.ts). Pode apagar quando quiser.",
      status: "ATIVO",
    },
  });
}

async function ensureAnimal(clientId: string, name: string) {
  const existing = await prisma.animal.findFirst({
    where: { name, owners: { some: { id: clientId } } },
  });
  if (existing) return existing;

  return prisma.animal.create({
    data: {
      name,
      identification: `EX-${name.toUpperCase()}`,
      species: "EQUINO",
      breed: "Exemplo",
      sex: "Macho",
      birthDate: "",
      weight: "",
      color: "",
      notes: "Animal criado automaticamente pelo script de exemplo de parcelamento. Pode apagar quando quiser.",
      status: "ATIVO",
      owners: { connect: [{ id: clientId }] },
    },
  });
}

/** Espelha a lógica de routes/visits.ts (createServiceInstallments): cria o
 * AttendanceService já parcelado, e uma AttendanceServiceInstallment +
 * Transaction pra cada parcela. */
async function createServiceWithInstallments(
  tx: Prisma.TransactionClient,
  attendanceId: string,
  visit: { clientId: string },
  description: string,
  value: number,
  installmentsCount: number,
  firstDueDate: string,
) {
  const service = await tx.attendanceService.create({
    data: {
      attendanceId,
      description,
      value: value.toFixed(2),
      installmentsCount,
      firstDueDate,
    },
  });

  const totalCents = Math.round(value * 100);
  const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

  for (let index = 0; index < installmentCentsList.length; index += 1) {
    const number = index + 1;
    const amount = (installmentCentsList[index] / 100).toFixed(2);
    const dueDate = addMonths(firstDueDate, index);
    const transactionDescription =
      installmentsCount > 1
        ? `${description} - Parcela ${number}/${installmentsCount}`
        : description;

    const transaction = await tx.transaction.create({
      data: {
        type: "RECEITA",
        description: transactionDescription,
        amount,
        dueDate,
        clientId: visit.clientId,
        notes: "Gerado automaticamente pelo script de exemplo de parcelamento.",
        visitAttendanceId: attendanceId,
        origin: "ATENDIMENTO",
      },
    });

    await tx.attendanceServiceInstallment.create({
      data: { serviceId: service.id, number, dueDate, amount, transactionId: transaction.id },
    });
  }

  return service;
}

async function main() {
  const client = await ensureClient();
  const animalA = await ensureAnimal(client.id, "Japloup");
  const animalB = await ensureAnimal(client.id, "Luna");

  const today = new Date().toISOString().slice(0, 10);

  const visit = await prisma.visit.create({
    data: {
      clientId: client.id,
      date: today,
      time: "09:00",
      type: "Acompanhamento mensal",
      notes: "Visita de exemplo criada pelo script de parcelamento (scripts/seedInstallmentExample.ts).",
      status: "FINALIZADA",
      animals: { connect: [{ id: animalA.id }, { id: animalB.id }] },
    },
  });

  await prisma.$transaction(async (tx) => {
    const attendanceA = await tx.visitAttendance.create({
      data: {
        visitId: visit.id,
        animalId: animalA.id,
        complaint: "Acompanhamento de rotina",
        observations: "Animal em bom estado geral.",
        diagnosis: "",
        procedures: "Avaliação clínica geral",
        recommendations: "Retorno em 30 dias",
      },
    });
    await createServiceWithInstallments(
      tx,
      attendanceA.id,
      visit,
      "Acompanhamento Veterinário",
      700,
      2,
      today,
    );

    const attendanceB = await tx.visitAttendance.create({
      data: {
        visitId: visit.id,
        animalId: animalB.id,
        complaint: "Acompanhamento de rotina",
        observations: "Animal em bom estado geral.",
        diagnosis: "",
        procedures: "Avaliação clínica geral",
        recommendations: "Retorno em 30 dias",
      },
    });
    await createServiceWithInstallments(
      tx,
      attendanceB.id,
      visit,
      "Acompanhamento Veterinário",
      500,
      2,
      today,
    );
  });

  console.log("---");
  console.log(`Cliente:  ${client.name}  (${client.id})`);
  console.log(`Animais:  ${animalA.name}, ${animalB.name}`);
  console.log(`Visita de exemplo criada: ${visit.id}`);
  console.log("");
  console.log(`Abra em: /visits/${visit.id} na plataforma.`);
  console.log("No Financeiro devem aparecer 4 lançamentos ATENDIMENTO (2 parcelas de cada animal).");
  console.log("Baixe o PDF do atendimento pra ver as parcelas no formato da fatura antiga.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
