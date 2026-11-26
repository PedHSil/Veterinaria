/**
 * Popula o banco com um conjunto RICO de dados de demonstração, cobrindo
 * praticamente todo campo/funcionalidade da plataforma - pensado pra uma
 * apresentação pro cliente (clientes de vários tipos/status, animais com
 * dono único e com dois donos, estoque com item em falta, compras recebida
 * e pendente, visitas em todos os status, atendimento parcelado e
 * atendimento com valor pendente, receitas, os 3 jeitos de preencher um
 * exame de compra - incluindo o novo "animal ainda não cadastrado" -,
 * financeiro com mensalidade PAGA e PENDENTE, e uma cobrança avulsa
 * parcelada).
 *
 * O QUE ESSE SCRIPT APAGA (pra recriar do zero): clientes, animais,
 * visitas/atendimentos, receitas, exames de compra, estoque, compras,
 * financeiro e cobranças avulsas.
 *
 * O QUE ESSE SCRIPT *NÃO* TOCA (de propósito):
 *   - SystemUser (usuários/senhas de login) - continue usando as contas e
 *     senhas que você já tem.
 *   - ClinicSettings (nome/CNPJ/dados bancários da clínica que aparecem no
 *     PDF) - são dados reais da clínica, não de demonstração.
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco que você
 * vai usar na apresentação):
 *   npx tsx scripts/seedDemo.ts
 *
 * Pode rodar de novo se precisar resetar a demonstração - ele sempre apaga
 * e recria os dados de exemplo (menos usuários e configurações da clínica).
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/db";
import { addMonths, splitIntoInstallments } from "../src/utils/installments";
import { confirmDestructive } from "./confirmDestructive";
import {
  createDefaultChecklistSections,
  createDefaultFlexionTests,
  createDefaultRadiographAxialFindings,
  createDefaultRadiographLimbFindings,
  createDefaultVitalSigns,
} from "../../veterinaria-app/src/constants/purchaseExamTemplate";

const today = new Date().toISOString().slice(0, 10);

function addDays(dateIso: string, days: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function firstOfMonth(dateIso: string): string {
  const [year, month] = dateIso.split("-");
  return `${year}-${month}-01`;
}

function monthLabelFor(dateIso: string): string {
  const [year, month] = dateIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, 1));
  const label = date.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

async function wipeDemoData() {
  confirmDestructive("scripts/seedDemo.ts");
  console.log("Limpando dados de demonstração anteriores (usuários e configurações da clínica ficam intactos)...");

  // Ordem: sempre filho antes do pai, pra nunca esbarrar numa FK - mesmo nas
  // relações que já tem onDelete Cascade/SetNull no schema, apagar explícito
  // aqui deixa claro o que está acontecendo e funciona independente da
  // convenção de cada relação.
  await prisma.medication.deleteMany();
  await prisma.attendanceServiceInstallment.deleteMany();
  await prisma.attendanceService.deleteMany();
  await prisma.attendanceSupply.deleteMany();
  await prisma.visitAttendance.deleteMany();
  await prisma.chargeInstallment.deleteMany();
  await prisma.chargeItem.deleteMany();
  await prisma.charge.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.purchaseExam.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchase.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.animal.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.client.deleteMany();
}

async function createClients() {
  console.log("Criando clientes...");

  const hBelaVista = await prisma.client.create({
    data: {
      name: "Haras Bela Vista",
      responsible: "Roberto Giardelli",
      phone: "(19) 99111-2233",
      email: "contato@harasbelavista.com.br",
      document: "12.345.678/0001-90",
      type: "PROPRIEDADE_RURAL",
      city: "Valinhos",
      state: "SP",
      address: "Estrada Municipal, km 4, s/n",
      notes: "Cliente mensalista - cobrança automática todo dia 5.",
      status: "ATIVO",
      monthlyFee: "450.00",
    },
  });

  const roberto = await prisma.client.create({
    data: {
      name: "Roberto Giardelli",
      responsible: "Roberto Giardelli",
      phone: "(19) 99111-2233",
      email: "roberto.giardelli@exemplo.com",
      document: "123.456.789-00",
      type: "PESSOA_FISICA",
      city: "Valinhos",
      state: "SP",
      address: "Rua das Palmeiras, 210",
      notes: "Sócio da Estrela junto com o Haras Bela Vista.",
      status: "ATIVO",
      monthlyFee: "0",
    },
  });

  const equus = await prisma.client.create({
    data: {
      name: "Equus Comércio de Cavalos LTDA",
      responsible: "Fernanda Prado",
      phone: "(19) 98222-3344",
      email: "financeiro@equuscomercio.com.br",
      document: "98.765.432/0001-10",
      type: "PESSOA_JURIDICA",
      city: "Campinas",
      state: "SP",
      address: "Av. dos Criadores, 900",
      notes: "",
      status: "ATIVO",
      monthlyFee: "0",
    },
  });

  const mariana = await prisma.client.create({
    data: {
      name: "Mariana Torres",
      responsible: "Mariana Torres",
      phone: "(19) 98888-1122",
      email: "mariana.torres@exemplo.com",
      document: "234.567.890-11",
      type: "PESSOA_FISICA",
      city: "Vinhedo",
      state: "SP",
      address: "Rua das Acácias, 55",
      notes: "",
      status: "ATIVO",
      monthlyFee: "280.00",
    },
  });

  const hSeteEstrelas = await prisma.client.create({
    data: {
      name: "Haras Sete Estrelas",
      responsible: "Antônio Vieira",
      phone: "(19) 97333-4455",
      email: "contato@harassete.com.br",
      document: "23.456.789/0001-21",
      type: "PROPRIEDADE_RURAL",
      city: "Itatiba",
      state: "SP",
      address: "Rodovia dos Haras, km 12",
      notes: "Cliente inativo - animais transferidos para outro haras em 2026.",
      status: "INATIVO",
      monthlyFee: "600.00",
    },
  });

  const carlos = await prisma.client.create({
    data: {
      name: "Carlos Eduardo Lima",
      responsible: "Carlos Eduardo Lima",
      phone: "(19) 96444-5566",
      email: "carlos.lima@exemplo.com",
      document: "345.678.901-22",
      type: "PESSOA_FISICA",
      city: "Louveira",
      state: "SP",
      address: "Rua dos Ipês, 88",
      notes: "",
      status: "ATIVO",
      monthlyFee: "0",
    },
  });

  return { hBelaVista, roberto, equus, mariana, hSeteEstrelas, carlos };
}

async function createAnimals(clients: Awaited<ReturnType<typeof createClients>>) {
  console.log("Criando animais...");

  const trovao = await prisma.animal.create({
    data: {
      name: "Trovão",
      identification: "HBV-001",
      species: "EQUINO",
      breed: "Mangalarga Marchador",
      sex: "Macho",
      birthDate: "2018-03-12",
      weight: "480",
      color: "Alazão",
      notes: "Animal de sela, participa de provas de marcha.",
      status: "ATIVO",
      owners: { connect: [{ id: clients.hBelaVista.id }] },
    },
  });

  // Dono duplo de propósito - mostra como a plataforma lida com um animal
  // em sociedade entre dois clientes.
  const estrela = await prisma.animal.create({
    data: {
      name: "Estrela",
      identification: "HBV-002",
      species: "EQUINO",
      breed: "Quarto de Milha",
      sex: "Fêmea",
      birthDate: "2019-07-20",
      weight: "420",
      color: "Tordilha",
      notes: "Em sociedade entre o Haras Bela Vista e o Roberto.",
      status: "ATIVO",
      owners: { connect: [{ id: clients.hBelaVista.id }, { id: clients.roberto.id }] },
    },
  });

  const firefly = await prisma.animal.create({
    data: {
      name: "Firefly",
      identification: "MT-010",
      species: "EQUINO",
      breed: "Puro Sangue Inglês",
      sex: "Fêmea",
      birthDate: "2016-01-05",
      weight: "450",
      color: "Castanha",
      notes: "Em fase final de avaliação de compra por terceiros.",
      status: "ATIVO",
      owners: { connect: [{ id: clients.mariana.id }] },
    },
  });

  const zeus = await prisma.animal.create({
    data: {
      name: "Zeus",
      identification: "EQ-777",
      species: "EQUINO",
      breed: "Brasileiro de Hipismo",
      sex: "Macho",
      birthDate: "2014-09-01",
      weight: "500",
      color: "Preto",
      notes: "Aposentado das competições.",
      status: "INATIVO",
      owners: { connect: [{ id: clients.equus.id }] },
    },
  });

  const ventania = await prisma.animal.create({
    data: {
      name: "Ventania",
      identification: "CEL-021",
      species: "EQUINO",
      breed: "Crioulo",
      sex: "Fêmea",
      birthDate: "2020-02-14",
      weight: "400",
      color: "Baia",
      notes: "",
      status: "ATIVO",
      owners: { connect: [{ id: clients.carlos.id }] },
    },
  });

  const pantera = await prisma.animal.create({
    data: {
      name: "Pantera",
      identification: "HSE-005",
      species: "EQUINO",
      breed: "Mangalarga Paulista",
      sex: "Macho",
      birthDate: "2017-11-30",
      weight: "460",
      color: "Preta",
      notes: "",
      status: "ATIVO",
      owners: { connect: [{ id: clients.hSeteEstrelas.id }] },
    },
  });

  return { trovao, estrela, firefly, zeus, ventania, pantera };
}

async function createInventory() {
  console.log("Criando itens de estoque...");

  const vacina = await prisma.inventoryItem.create({
    data: {
      name: "Vacina Antitetânica",
      category: "VACINA",
      unit: "dose",
      quantity: 40,
      minQuantity: 10,
      expirationDate: addDays(today, 300),
      supplier: "Agropecuária Vale Verde",
      notes: "",
      purchasePrice: "18.00",
      salePrice: "35.00",
    },
  });

  // De propósito abaixo do mínimo - pra aparecer o alerta de estoque baixo
  // na tela de Estoque durante a demonstração.
  const ivermectina = await prisma.inventoryItem.create({
    data: {
      name: "Ivermectina 1% (pasta)",
      category: "MEDICAMENTO",
      unit: "tubo",
      quantity: 3,
      minQuantity: 10,
      expirationDate: addDays(today, 400),
      supplier: "Agropecuária Vale Verde",
      notes: "Estoque baixo - repor com urgência.",
      purchasePrice: "12.00",
      salePrice: "28.00",
    },
  });

  const seringa = await prisma.inventoryItem.create({
    data: {
      name: "Seringa Descartável 10ml",
      category: "MATERIAL",
      unit: "unidade",
      quantity: 200,
      minQuantity: 50,
      expirationDate: "",
      supplier: "MedVet Distribuidora",
      notes: "",
      purchasePrice: "0.80",
      salePrice: "2.00",
    },
  });

  const soro = await prisma.inventoryItem.create({
    data: {
      name: "Soro Fisiológico 500ml",
      category: "MEDICAMENTO",
      unit: "frasco",
      quantity: 25,
      minQuantity: 15,
      expirationDate: addDays(today, 500),
      supplier: "MedVet Distribuidora",
      notes: "",
      purchasePrice: "6.50",
      salePrice: "15.00",
    },
  });

  const vitaminico = await prisma.inventoryItem.create({
    data: {
      name: "Complexo Vitamínico ADE",
      category: "MEDICAMENTO",
      unit: "frasco",
      quantity: 8,
      minQuantity: 5,
      expirationDate: addDays(today, 250),
      supplier: "Agropecuária Vale Verde",
      notes: "",
      purchasePrice: "22.00",
      salePrice: "48.00",
    },
  });

  const bandagem = await prisma.inventoryItem.create({
    data: {
      name: "Bandagem Elástica",
      category: "OUTRO",
      unit: "rolo",
      quantity: 60,
      minQuantity: 20,
      expirationDate: "",
      supplier: "MedVet Distribuidora",
      notes: "",
      purchasePrice: "4.00",
      salePrice: "9.00",
    },
  });

  return { vacina, ivermectina, seringa, soro, vitaminico, bandagem };
}

async function createPurchases(inventory: Awaited<ReturnType<typeof createInventory>>) {
  console.log("Criando compras...");

  await prisma.purchase.create({
    data: {
      supplier: "Agropecuária Vale Verde",
      date: addDays(today, -10),
      notes: "Reposição mensal de vacinas e vitamínicos.",
      status: "RECEBIDA",
      items: {
        create: [
          { inventoryItemId: inventory.vacina.id, quantity: 20, unitPrice: "18.00" },
          { inventoryItemId: inventory.vitaminico.id, quantity: 5, unitPrice: "22.00" },
        ],
      },
    },
  });

  await prisma.purchase.create({
    data: {
      supplier: "MedVet Distribuidora",
      date: addDays(today, -1),
      notes: "Pedido ainda não entregue pelo fornecedor.",
      status: "PENDENTE",
      items: {
        create: [
          { inventoryItemId: inventory.seringa.id, quantity: 100, unitPrice: "0.80" },
          { inventoryItemId: inventory.bandagem.id, quantity: 30, unitPrice: "4.00" },
        ],
      },
    },
  });
}

/** Mesma lógica de routes/visits.ts (createServiceInstallments): cria o
 * AttendanceService já parcelado + uma AttendanceServiceInstallment e uma
 * Transaction pra cada parcela. */
async function createServiceWithInstallments(
  tx: Prisma.TransactionClient,
  attendanceId: string,
  clientId: string,
  description: string,
  value: number,
  installmentsCount: number,
  firstDueDate: string,
) {
  const service = await tx.attendanceService.create({
    data: { attendanceId, description, value: value.toFixed(2), installmentsCount, firstDueDate },
  });

  const totalCents = Math.round(value * 100);
  const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);
  const transactionIds: string[] = [];

  for (let index = 0; index < installmentCentsList.length; index += 1) {
    const number = index + 1;
    const amount = (installmentCentsList[index] / 100).toFixed(2);
    const dueDate = addMonths(firstDueDate, index);
    const transactionDescription =
      installmentsCount > 1 ? `${description} - Parcela ${number}/${installmentsCount}` : description;

    const transaction = await tx.transaction.create({
      data: {
        type: "RECEITA",
        description: transactionDescription,
        amount,
        dueDate,
        clientId,
        notes: "",
        visitAttendanceId: attendanceId,
        origin: "ATENDIMENTO",
      },
    });
    transactionIds.push(transaction.id);

    await tx.attendanceServiceInstallment.create({
      data: { serviceId: service.id, number, dueDate, amount, transactionId: transaction.id },
    });
  }

  return { service, transactionIds };
}

async function createVisits(
  clients: Awaited<ReturnType<typeof createClients>>,
  animals: Awaited<ReturnType<typeof createAnimals>>,
  inventory: Awaited<ReturnType<typeof createInventory>>,
) {
  console.log("Criando visitas e atendimentos...");

  // ---- Visita 1: FINALIZADA, dois animais, um atendimento parcelado ----
  const visit1 = await prisma.visit.create({
    data: {
      clientId: clients.hBelaVista.id,
      date: today,
      time: "09:00",
      type: "Consulta de rotina",
      notes: "",
      status: "FINALIZADA",
      animals: { connect: [{ id: animals.trovao.id }, { id: animals.estrela.id }] },
    },
  });

  const paidTransactionIds: string[] = [];

  await prisma.$transaction(async (tx) => {
    const attTrovao = await tx.visitAttendance.create({
      data: {
        visitId: visit1.id,
        animalId: animals.trovao.id,
        complaint: "Check-up de rotina",
        observations: "Bom estado geral, sem alterações.",
        diagnosis: "Hígido",
        procedures: "Exame clínico completo, ausculta cardiorrespiratória",
        recommendations: "Retorno em 6 meses",
      },
    });
    const { transactionIds } = await createServiceWithInstallments(
      tx,
      attTrovao.id,
      clients.hBelaVista.id,
      "Consulta clínica",
      300,
      1,
      today,
    );
    paidTransactionIds.push(...transactionIds);
    await tx.attendanceSupply.create({
      data: { attendanceId: attTrovao.id, inventoryItemId: inventory.ivermectina.id, quantity: 1, unitCost: "12.00" },
    });

    const attEstrela = await tx.visitAttendance.create({
      data: {
        visitId: visit1.id,
        animalId: animals.estrela.id,
        complaint: "Avaliação para vacinação",
        observations: "Animal calmo, sem sinais de reação.",
        diagnosis: "Apta para vacinação",
        procedures: "Vacinação múltipla + exame clínico",
        recommendations: "Retorno em 12 meses para reforço",
      },
    });
    const { transactionIds: installmentIds } = await createServiceWithInstallments(
      tx,
      attEstrela.id,
      clients.hBelaVista.id,
      "Vacinação + Consulta",
      450,
      3,
      today,
    );
    // Só a 1a parcela já vencida/paga - as outras ficam PENDENTE, mostrando
    // o parcelamento em andamento.
    if (installmentIds[0]) paidTransactionIds.push(installmentIds[0]);
    await tx.attendanceSupply.create({
      data: { attendanceId: attEstrela.id, inventoryItemId: inventory.vacina.id, quantity: 2, unitCost: "18.00" },
    });
  });

  if (paidTransactionIds.length > 0) {
    await prisma.transaction.updateMany({ where: { id: { in: paidTransactionIds } }, data: { status: "PAGO" } });
  }

  // ---- Visita 2: AGENDADA (futura, sem atendimento ainda) ----
  await prisma.visit.create({
    data: {
      clientId: clients.mariana.id,
      date: addDays(today, 7),
      time: "14:30",
      type: "Retorno pós-tratamento",
      notes: "",
      status: "AGENDADA",
      animals: { connect: [{ id: animals.firefly.id }] },
    },
  });

  // ---- Visita 3: FINALIZADA, com um serviço PENDENTE (vet deixou em branco
  // pro admin preencher depois - fluxo real da plataforma) ----
  const visit3 = await prisma.visit.create({
    data: {
      clientId: clients.carlos.id,
      date: addDays(today, -2),
      time: "10:00",
      type: "Avaliação de claudicação",
      notes: "",
      status: "FINALIZADA",
      animals: { connect: [{ id: animals.ventania.id }] },
    },
  });
  const attVentania = await prisma.visitAttendance.create({
    data: {
      visitId: visit3.id,
      animalId: animals.ventania.id,
      complaint: "Claudicação leve no membro anterior direito",
      observations: "Sensibilidade à palpação do boleto.",
      diagnosis: "Suspeita de tendinite",
      procedures: "Exame físico + testes de flexão",
      recommendations: "Repouso por 15 dias, retorno para reavaliação",
    },
  });
  await prisma.attendanceService.create({
    data: {
      attendanceId: attVentania.id,
      description: "Avaliação ortopédica",
      value: null,
      installmentsCount: 1,
      firstDueDate: null,
    },
  });

  // ---- Visita 4: CANCELADA ----
  await prisma.visit.create({
    data: {
      clientId: clients.hSeteEstrelas.id,
      date: addDays(today, -10),
      time: "08:00",
      type: "Consulta de rotina",
      notes: "Cliente cancelou - animal foi transferido para outro haras.",
      status: "CANCELADA",
      animals: { connect: [{ id: animals.pantera.id }] },
    },
  });

  return { visit1 };
}

async function createPrescriptions(
  clients: Awaited<ReturnType<typeof createClients>>,
  animals: Awaited<ReturnType<typeof createAnimals>>,
  visits: Awaited<ReturnType<typeof createVisits>>,
) {
  console.log("Criando receitas...");

  await prisma.prescription.create({
    data: {
      clientId: clients.hBelaVista.id,
      animalId: animals.trovao.id,
      visitId: visits.visit1.id,
      date: today,
      veterinarian: "Dra. Camila Andrade",
      notes: "Reavaliar em 15 dias.",
      status: "ATIVA",
      medications: {
        create: [
          {
            name: "Flunixina Meglumine",
            dosage: "1,1 mg/kg",
            frequency: "1x ao dia",
            duration: "3 dias",
            instructions: "Administrar via IV, sob supervisão.",
          },
          {
            name: "Complexo Vitamínico ADE",
            dosage: "10 ml",
            frequency: "1x por semana",
            duration: "4 semanas",
            instructions: "Via intramuscular.",
          },
        ],
      },
    },
  });

  await prisma.prescription.create({
    data: {
      clientId: clients.mariana.id,
      animalId: animals.firefly.id,
      visitId: null,
      date: addDays(today, -30),
      veterinarian: "Dr. Rafael Nogueira",
      notes: "Tratamento concluído com sucesso.",
      status: "FINALIZADA",
      medications: {
        create: [
          {
            name: "Fenilbutazona",
            dosage: "2 g",
            frequency: "2x ao dia",
            duration: "5 dias",
            instructions: "Junto com a ração.",
          },
        ],
      },
    },
  });
}

async function createPurchaseExams(animals: Awaited<ReturnType<typeof createAnimals>>) {
  console.log("Criando exames de compra (animal cadastrado, protocolo completo e animal não cadastrado)...");

  // 1) Animal CADASTRADO na plataforma, protocolo completo (pra mostrar o
  // PDF cheio) - reaproveita os defaults do próprio front-end.
  await prisma.purchaseExam.create({
    data: {
      animalId: animals.firefly.id,
      animalName: "",
      requesterName: "Juliana Ramos",
      requesterPhone: "(19) 98888-1234",
      date: today,
      veterinarian: "Dra. Camila Andrade",
      veterinarianCrmv: "SP-12345",
      examTypes: ["Clínico", "Hemograma", "Raio-X", "Claudicação"],
      price: "1200.00",
      notes: "Exame de compra completo solicitado pela interessada.",
      result: "APROVADO",
      examLocation: "Haras Sete Estrelas",
      ownerName: "Mariana Torres",
      trainingLevel: "Iniciada em prova de salto",
      purpose: "Hipismo (salto)",
      height: "1,62m",
      registration: "ABCCC-88421",
      passport: "BR0234599",
      hasAbnormalFindings: false,
      checklistSections: createDefaultChecklistSections() as unknown as Prisma.InputJsonValue,
      vitalSigns: {
        ...createDefaultVitalSigns(),
        cardiac: { ...createDefaultVitalSigns().cardiac, frequencia: "36 bpm", ritmoSinusal: "Presente", pulso: "Forte e regular" },
        respiratory: { ...createDefaultVitalSigns().respiratory, frequencia: "14 mpm", auscultacao: "Murmúrio vesicular normal" },
      } as unknown as Prisma.InputJsonValue,
      musculoskeletalAssessment: "Bom",
      flexionTests: createDefaultFlexionTests() as unknown as Prisma.InputJsonValue,
      radiographsPerformed: true,
      radiographAxialFindings: createDefaultRadiographAxialFindings() as unknown as Prisma.InputJsonValue,
      radiographLimbFindings: createDefaultRadiographLimbFindings() as unknown as Prisma.InputJsonValue,
      radiographObservation: "Sem alterações radiográficas significativas.",
      radiographFindingsRating: "Bom",
      ultrasoundFindingsRating: "Bom",
      mountedWork: "Salto até 1,10m sem alterações.",
      conclusion: "Animal apto para a atividade pretendida, sem achados que contraindiquem a compra.",
      imagesLink: "https://drive.google.com/drive/folders/exemplo-firefly-exame-compra",
    },
  });

  // 2) Animal cadastrado, exame ainda PENDENTE (protocolo mínimo).
  await prisma.purchaseExam.create({
    data: {
      animalId: animals.trovao.id,
      animalName: "",
      requesterName: "Fernando Costa",
      requesterPhone: "(19) 97777-5555",
      date: addDays(today, -3),
      veterinarian: "Dr. Rafael Nogueira",
      examTypes: ["Clínico"],
      price: "400.00",
      notes: "Aguardando definição de data para conclusão do exame.",
      result: "PENDENTE",
    },
  });

  // 3) Animal AINDA NÃO CADASTRADO na plataforma - mostra a nova
  // funcionalidade de digitar o nome manualmente.
  await prisma.purchaseExam.create({
    data: {
      animalId: null,
      animalName: "Cavalo sem nome ainda (haras vizinho)",
      requesterName: "Bruno Alves",
      requesterPhone: "(19) 96666-4444",
      date: addDays(today, -1),
      veterinarian: "Dra. Camila Andrade",
      examTypes: ["Clínico", "Claudicação"],
      price: "350.00",
      notes: "Animal ainda não está cadastrado na plataforma - cliente avaliando a compra.",
      result: "REPROVADO",
      hasAbnormalFindings: true,
      conclusion:
        "Identificada claudicação grau 3 no membro posterior esquerdo durante o trote. Não recomendada a compra no estado atual.",
    },
  });
}

async function createManualTransactions(clients: Awaited<ReturnType<typeof createClients>>) {
  console.log("Criando lançamentos manuais no financeiro...");

  await prisma.transaction.create({
    data: {
      type: "DESPESA",
      description: "Conta de energia elétrica - clínica",
      amount: "480.00",
      dueDate: addDays(today, -5),
      clientId: null,
      notes: "",
      status: "PAGO",
    },
  });

  await prisma.transaction.create({
    data: {
      type: "DESPESA",
      description: "Aluguel da clínica",
      amount: "3500.00",
      dueDate: addDays(today, 10),
      clientId: null,
      notes: "",
      status: "PENDENTE",
    },
  });

  await prisma.transaction.create({
    data: {
      type: "RECEITA",
      description: "Atendimento emergencial",
      amount: "250.00",
      dueDate: addDays(today, -20),
      clientId: clients.hSeteEstrelas.id,
      notes: "Lançamento manual, sem visita associada.",
      status: "ATRASADO",
    },
  });
}

async function createMensalidadeTransactions(clients: Awaited<ReturnType<typeof createClients>>) {
  console.log("Criando mensalidades de exemplo (uma paga, uma pendente)...");

  const currentDue = firstOfMonth(today);
  const monthLabel = monthLabelFor(currentDue);

  await prisma.transaction.create({
    data: {
      type: "RECEITA",
      description: `Mensalidade - ${monthLabel}`,
      amount: clients.hBelaVista.monthlyFee,
      dueDate: currentDue,
      clientId: clients.hBelaVista.id,
      notes: "Gerado automaticamente pela geração mensal de mensalidades.",
      status: "PAGO",
      origin: "MENSALIDADE",
    },
  });

  await prisma.transaction.create({
    data: {
      type: "RECEITA",
      description: `Mensalidade - ${monthLabel}`,
      amount: clients.mariana.monthlyFee,
      dueDate: currentDue,
      clientId: clients.mariana.id,
      notes: "Gerado automaticamente pela geração mensal de mensalidades.",
      status: "PENDENTE",
      origin: "MENSALIDADE",
    },
  });
}

async function createCharge(
  clients: Awaited<ReturnType<typeof createClients>>,
  animals: Awaited<ReturnType<typeof createAnimals>>,
) {
  console.log("Criando cobrança avulsa parcelada...");

  const items = [
    { animalId: animals.trovao.id, value: "600.00" },
    { animalId: animals.estrela.id, value: "450.00" },
  ];
  const installmentsCount = 3;
  const firstDueDate = today;

  const totalCents = items.reduce((total, item) => total + Math.round(Number(item.value) * 100), 0);
  const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

  await prisma.$transaction(async (tx) => {
    const charge = await tx.charge.create({
      data: {
        title: "Acompanhamento Campeonato Paulista de Hipismo",
        clientId: clients.hBelaVista.id,
        notes: "Acompanhamento veterinário durante a competição.",
        installmentsCount,
        firstDueDate,
        items: { create: items },
      },
    });

    for (let index = 0; index < installmentCentsList.length; index += 1) {
      const number = index + 1;
      const amount = (installmentCentsList[index] / 100).toFixed(2);
      const dueDate = addMonths(firstDueDate, index);

      const transaction = await tx.transaction.create({
        data: {
          type: "RECEITA",
          description: `${charge.title} - Parcela ${number}/${installmentsCount}`,
          amount,
          dueDate,
          clientId: clients.hBelaVista.id,
          notes: "Gerado automaticamente a partir de uma cobrança avulsa.",
          origin: "COBRANCA_AVULSA",
        },
      });

      await tx.chargeInstallment.create({
        data: { chargeId: charge.id, number, dueDate, amount, transactionId: transaction.id },
      });
    }
  });
}

async function main() {
  await wipeDemoData();

  const clients = await createClients();
  const animals = await createAnimals(clients);
  const inventory = await createInventory();
  await createPurchases(inventory);
  const visits = await createVisits(clients, animals, inventory);
  await createPrescriptions(clients, animals, visits);
  await createPurchaseExams(animals);
  await createManualTransactions(clients);
  await createMensalidadeTransactions(clients);
  await createCharge(clients, animals);

  console.log("---");
  console.log("Dados de demonstração criados com sucesso.");
  console.log("Clientes: Haras Bela Vista, Roberto Giardelli, Equus Comércio, Mariana Torres,");
  console.log("          Haras Sete Estrelas (inativo), Carlos Eduardo Lima.");
  console.log("Animais:  Trovão, Estrela (dois donos), Firefly, Zeus (inativo), Ventania, Pantera.");
  console.log("Login: continue usando os usuários/senhas que você já tem - não foram alterados.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
