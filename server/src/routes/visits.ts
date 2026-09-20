import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { generateVisitPdf } from "../pdf/visitPdf";
import { visitCreateSchema, visitUpdateSchema, attendanceServiceValueSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { addMonths, splitIntoInstallments } from "../utils/installments";
import { getClinicSettings } from "../lib/clinicSettings";

export const visitsRouter = Router();

visitsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const visits = await prisma.visit.findMany({
      where: clientId ? { clientId: String(clientId) } : undefined,
      include: { animals: true },
      orderBy: { date: "desc" },
    });
    res.json(
      visits.map((v) => ({ ...v, animalIds: v.animals.map((a) => a.id), animals: undefined })),
    );
  } catch (err) {
    next(err);
  }
});

// ---- Servicos de atendimento pendentes de valor (so ADMIN preenche) ----
// Fica antes de "/:id" porque tem dois segmentos ("/attendance/pending-services"),
// entao nao colide com a rota parametrizada de um segmento so.
visitsRouter.get("/attendance/pending-services", requireRole("ADMIN"), async (_req, res, next) => {
  try {
    const pendingServices = await prisma.attendanceService.findMany({
      where: { value: null },
      include: {
        attendance: { include: { visit: { include: { client: true } } } },
      },
      orderBy: { createdAt: "asc" },
    });

    // VisitAttendance.animalId nao tem @relation de verdade (de proposito, ver
    // comentario no schema), entao os nomes dos animais sao buscados a parte.
    const animalIds = [...new Set(pendingServices.map((service) => service.attendance.animalId))];
    const animals = await prisma.animal.findMany({ where: { id: { in: animalIds } } });
    const animalById = new Map(animals.map((animal) => [animal.id, animal]));

    res.json(
      pendingServices.map((service) => {
        const { attendance } = service;
        const { visit } = attendance;
        const animal = animalById.get(attendance.animalId);

        return {
          id: service.id,
          description: service.description,
          attendanceId: attendance.id,
          visitId: visit.id,
          visitDate: visit.date,
          clientId: visit.clientId,
          clientName: visit.client.name,
          animalId: attendance.animalId,
          animalName: animal?.name ?? "Animal removido",
        };
      }),
    );
  } catch (err) {
    next(err);
  }
});

visitsRouter.get("/:id", async (req, res, next) => {
  try {
    const visit = await prisma.visit.findUnique({
      where: { id: req.params.id },
      include: { animals: true },
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });
    res.json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

visitsRouter.post("/", validateBody(visitCreateSchema), async (req, res, next) => {
  try {
    const { animalIds, ...rest } = req.body;
    const visit = await prisma.visit.create({
      data: {
        ...rest,
        animals: { connect: (animalIds ?? []).map((id: string) => ({ id })) },
      },
      include: { animals: true },
    });
    res.status(201).json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

visitsRouter.put("/:id", validateBody(visitUpdateSchema), async (req, res, next) => {
  try {
    const { animalIds, ...rest } = req.body;
    const visit = await prisma.visit.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(animalIds ? { animals: { set: animalIds.map((id: string) => ({ id })) } } : {}),
      },
      include: { animals: true },
    });
    res.json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

// So ADMIN exclui - VETERINARIO continua criando/editando visita normalmente.
visitsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.visit.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ---- PDF do atendimento (todos os animais da visita, com secoes separadas) ----

visitsRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const visitId = req.params.id;

    const visit = await prisma.visit.findUnique({
      where: { id: visitId },
      include: { animals: true },
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

    // As quatro consultas abaixo nao dependem uma da outra (so precisam do
    // visitId/clientId que ja temos) - antes rodavam uma de cada vez, com
    // cada ida ao banco pagando a latencia de rede inteira; disparadas juntas
    // com Promise.all, o tempo total passa a ser o da mais lenta delas, nao a
    // soma de todas.
    const [client, attendances, prescriptions, clinicSettings] = await Promise.all([
      prisma.client.findUnique({ where: { id: visit.clientId } }),
      prisma.visitAttendance.findMany({
        where: { visitId },
        include: {
          services: { include: { installments: true } },
          supplies: { include: { inventoryItem: true } },
        },
      }),
      prisma.prescription.findMany({
        where: { visitId },
        include: { medications: true },
        orderBy: { date: "asc" },
      }),
      // Leitura de verdade (findUnique), nao mais um upsert a cada PDF - ver
      // src/lib/clinicSettings.ts.
      getClinicSettings(),
    ]);
    if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

    const attendanceByAnimalId = new Map(attendances.map((attendance) => [attendance.animalId, attendance]));

    const prescriptionsByAnimalId = new Map<string, typeof prescriptions>();
    for (const prescription of prescriptions) {
      const list = prescriptionsByAnimalId.get(prescription.animalId) ?? [];
      list.push(prescription);
      prescriptionsByAnimalId.set(prescription.animalId, list);
    }

    const safeName = (client.name || "cliente").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const filename = `atendimento-${safeName}-${visit.date}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const doc = generateVisitPdf({
      visit,
      client,
      animals: visit.animals,
      attendanceByAnimalId,
      prescriptionsByAnimalId,
      clinicSettings,
    });

    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

// ---- Atendimento por animal (dentro da visita) ----
// Regra de cobranca: todo servico de atendimento com valor preenchido gera
// (ou atualiza) uma receita "ATENDIMENTO" no Financeiro, independente do
// status (Ativo/Inativo) do cliente. O custo dos insumos usados gera despesa
// sempre, tambem independente do tipo de cliente.
//
// Regra de permissao: so ADMIN pode definir o valor de um servico. Quando
// quem grava e um VETERINARIO, o valor de todo servico fica sempre nulo
// (pendente) - mesmo que o corpo da requisicao mande um valor, ele e
// ignorado. O ADMIN preenche depois pelo fechamento (rota PATCH abaixo).

visitsRouter.get("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const attendance = await prisma.visitAttendance.findUnique({
      where: {
        visitId_animalId: { visitId: req.params.id, animalId: req.params.animalId },
      },
      include: { supplies: true, services: { include: { installments: true } } },
    });
    res.json(attendance);
  } catch (err) {
    next(err);
  }
});

interface SupplyInput {
  inventoryItemId: string;
  quantity: number;
}

interface ServiceInput {
  description: string;
  value?: string | null;
  // Parcelamento (mesmo padrao de Charge): quando installmentsCount > 1, o
  // valor e dividido em N parcelas mensais a partir de firstDueDate.
  installmentsCount?: number;
  firstDueDate?: string | null;
}

/**
 * Remove as Transactions que as parcelas dos servicos informados geraram no
 * Financeiro. Usado antes de apagar/recriar os servicos de uma attendance
 * (o cascade do schema apaga os AttendanceServiceInstallment junto, mas nao
 * as Transaction que eles apontavam - por isso precisam ser removidas aqui,
 * igual ao padrao ja usado em routes/charges.ts na exclusao de uma cobranca).
 */
async function deleteServiceTransactions(tx: Prisma.TransactionClient, serviceIds: string[]) {
  if (serviceIds.length === 0) return;

  const installments = await tx.attendanceServiceInstallment.findMany({
    where: { serviceId: { in: serviceIds } },
  });
  const transactionIds = installments
    .map((installment) => installment.transactionId)
    .filter((id): id is string => Boolean(id));

  if (transactionIds.length > 0) {
    await tx.transaction.deleteMany({ where: { id: { in: transactionIds } } });
  }
}

/**
 * Cria as parcelas (AttendanceServiceInstallment) e as Transactions
 * correspondentes para um servico de atendimento recem-criado - mesmo
 * padrao de routes/charges.ts: o valor total do servico e dividido em
 * `installmentsCount` parcelas mensais a partir de `firstDueDate`, cada uma
 * virando sua propria Transaction (RECEITA, origin ATENDIMENTO) no
 * Financeiro. Um servico parcelado aparece assim como varias linhas no
 * Financeiro (uma por parcela) e no PDF do atendimento, igual ao modelo de
 * fatura antigo da clinica (ex: "2x250,00 - 2ª parcela").
 *
 * So roda para servicos com valor preenchido - servicos pendentes (lancados
 * por um VETERINARIO, value === null) ainda nao geram nada; o ADMIN
 * preenche o valor depois (rota PATCH .../services/:serviceId), que chama
 * essa mesma funcao.
 *
 * Gera a cobranca pra qualquer cliente (o status do cliente nao interfere).
 */
async function createServiceInstallments(
  tx: Prisma.TransactionClient,
  attendanceId: string,
  service: {
    id: string;
    description: string;
    value: string | null;
    installmentsCount: number;
    firstDueDate: string | null;
  },
  visit: { id: string; type: string; date: string; clientId: string },
) {
  if (service.value === null) return;

  const totalCents = Math.round(Number(service.value) * 100);
  if (totalCents <= 0) return;

  const installmentsCount = Math.max(1, service.installmentsCount || 1);
  const firstDueDate = service.firstDueDate || visit.date;
  const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

  for (let index = 0; index < installmentCentsList.length; index += 1) {
    const number = index + 1;
    const amount = (installmentCentsList[index] / 100).toFixed(2);
    const dueDate = addMonths(firstDueDate, index);
    const description =
      installmentsCount > 1
        ? `${service.description} - Parcela ${number}/${installmentsCount}`
        : service.description || `Atendimento - visita ${visit.type || ""}`.trim();

    const transaction = await tx.transaction.create({
      data: {
        type: "RECEITA",
        description,
        amount,
        dueDate,
        clientId: visit.clientId,
        notes: "Gerado automaticamente a partir do atendimento.",
        visitAttendanceId: attendanceId,
        origin: "ATENDIMENTO",
      },
    });

    await tx.attendanceServiceInstallment.create({
      data: {
        serviceId: service.id,
        number,
        dueDate,
        amount,
        transactionId: transaction.id,
      },
    });
  }
}

visitsRouter.put("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const visitId = req.params.id;
    const { animalId } = req.params;
    const isAdmin = req.user?.role === "ADMIN";

    const {
      complaint,
      observations,
      diagnosis,
      procedures,
      recommendations,
      dente,
      troteFrio,
      troteCirculo,
      palpacoes,
      flexoes,
      trabalhoMontado,
      services,
      supplies,
    } = req.body as {
      complaint?: string;
      observations?: string;
      diagnosis?: string;
      procedures?: string;
      recommendations?: string;
      dente?: string;
      troteFrio?: string;
      troteCirculo?: string;
      palpacoes?: string;
      flexoes?: string;
      trabalhoMontado?: string;
      services?: ServiceInput[];
      supplies?: SupplyInput[];
    };

    const visit = await prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

    const client = await prisma.client.findUnique({ where: { id: visit.clientId } });
    if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

    // Junta quantidades repetidas do mesmo item numa unica linha.
    const requestedSupplies = new Map<string, number>();
    for (const supply of supplies ?? []) {
      if (!supply.inventoryItemId || !supply.quantity || supply.quantity <= 0) continue;
      requestedSupplies.set(
        supply.inventoryItemId,
        (requestedSupplies.get(supply.inventoryItemId) ?? 0) + supply.quantity,
      );
    }

    const requestedServices = (services ?? []).filter(
      (service) => service.description && service.description.trim() !== "",
    );

    const data = {
      complaint: complaint ?? "",
      observations: observations ?? "",
      diagnosis: diagnosis ?? "",
      procedures: procedures ?? "",
      recommendations: recommendations ?? "",
      dente: dente ?? "",
      troteFrio: troteFrio ?? "",
      troteCirculo: troteCirculo ?? "",
      palpacoes: palpacoes ?? "",
      flexoes: flexoes ?? "",
      trabalhoMontado: trabalhoMontado ?? "",
    };

    const result = await prisma.$transaction(async (tx) => {
      const attendance = await tx.visitAttendance.upsert({
        where: { visitId_animalId: { visitId, animalId } },
        create: { visitId, animalId, ...data },
        update: data,
      });

      // ---- Servicos/procedimentos (itens com valor individual) ----
      // Antes de apagar os servicos antigos, remove as transacoes que as
      // parcelas deles geraram no Financeiro (o cascade do schema apaga os
      // AttendanceServiceInstallment junto com o AttendanceService, mas nao
      // as Transaction que eles apontavam).
      const previousServiceIds = (
        await tx.attendanceService.findMany({
          where: { attendanceId: attendance.id },
          select: { id: true },
        })
      ).map((service) => service.id);
      await deleteServiceTransactions(tx, previousServiceIds);

      await tx.attendanceService.deleteMany({ where: { attendanceId: attendance.id } });

      for (const service of requestedServices) {
        // So ADMIN pode definir o valor (e o parcelamento). Um VETERINARIO
        // pode lancar a descricao do servico, mas o valor sempre fica
        // pendente (null) ate um ADMIN preenche-lo no fechamento do mes.
        const rawValue = isAdmin ? service.value : null;
        const value =
          rawValue !== null && rawValue !== undefined && rawValue !== "" && Number(rawValue) >= 0
            ? Number(rawValue).toFixed(2)
            : null;

        const installmentsCount =
          isAdmin && value !== null ? Math.max(1, Number(service.installmentsCount) || 1) : 1;
        const firstDueDate = isAdmin && service.firstDueDate ? service.firstDueDate : null;

        const created = await tx.attendanceService.create({
          data: {
            attendanceId: attendance.id,
            description: service.description.trim(),
            value,
            installmentsCount,
            firstDueDate,
          },
        });

        await createServiceInstallments(tx, attendance.id, created, visit);
      }

      // Devolve ao estoque os insumos que estavam registrados antes desta gravacao.
      const previousSupplies = await tx.attendanceSupply.findMany({
        where: { attendanceId: attendance.id },
      });

      for (const previous of previousSupplies) {
        await tx.inventoryItem.update({
          where: { id: previous.inventoryItemId },
          data: { quantity: { increment: previous.quantity } },
        });
      }

      await tx.attendanceSupply.deleteMany({ where: { attendanceId: attendance.id } });

      // Aplica os insumos informados agora, validando estoque disponivel e
      // registrando o custo (valor de compra) no momento do uso.
      let totalSupplyCost = 0;

      for (const [inventoryItemId, quantity] of requestedSupplies) {
        const item = await tx.inventoryItem.findUnique({ where: { id: inventoryItemId } });
        if (!item) {
          throw Object.assign(new Error(`Item de estoque nao encontrado: ${inventoryItemId}`), {
            statusCode: 400,
          });
        }

        if (item.quantity < quantity) {
          throw Object.assign(
            new Error(
              `Estoque insuficiente de "${item.name}": disponivel ${item.quantity}, solicitado ${quantity}`,
            ),
            { statusCode: 400 },
          );
        }

        await tx.inventoryItem.update({
          where: { id: inventoryItemId },
          data: { quantity: { decrement: quantity } },
        });

        await tx.attendanceSupply.create({
          data: {
            attendanceId: attendance.id,
            inventoryItemId,
            quantity,
            unitCost: item.purchasePrice,
          },
        });

        totalSupplyCost += quantity * Number(item.purchasePrice || 0);
      }

      // Despesa dos insumos usados: sempre, independente do tipo de cliente.
      //
      // Antes isso era um `upsert` usando visitAttendanceId+origin como chave
      // unica composta - deixou de funcionar quando esse par virou um indice
      // normal em vez de @@unique (mudanca feita pro parcelamento, que agora
      // permite varias transacoes ATENDIMENTO por atendimento). Como so pode
      // existir no maximo uma transacao INSUMOS por atendimento (ela sempre
      // representa o total corrente, nao uma parcela), o upsert vira um
      // busca-e-decide manual dentro da mesma transacao do banco.
      if (totalSupplyCost > 0) {
        const existingSupplyTransaction = await tx.transaction.findFirst({
          where: { visitAttendanceId: attendance.id, origin: "INSUMOS" },
        });

        if (existingSupplyTransaction) {
          await tx.transaction.update({
            where: { id: existingSupplyTransaction.id },
            data: {
              amount: totalSupplyCost.toFixed(2),
              dueDate: visit.date,
              clientId: visit.clientId,
            },
          });
        } else {
          await tx.transaction.create({
            data: {
              type: "DESPESA",
              description: `Insumos usados - visita ${visit.type || ""}`.trim(),
              amount: totalSupplyCost.toFixed(2),
              dueDate: visit.date,
              clientId: visit.clientId,
              notes: "Gerado automaticamente a partir dos insumos do atendimento.",
              visitAttendanceId: attendance.id,
              origin: "INSUMOS",
            },
          });
        }
      } else {
        await tx.transaction.deleteMany({
          where: { visitAttendanceId: attendance.id, origin: "INSUMOS" },
        });
      }

      return tx.visitAttendance.findUnique({
        where: { id: attendance.id },
        include: { supplies: true, services: { include: { installments: true } } },
      });
    });

    res.json(result);
  } catch (err) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    if (statusCode) {
      return res.status(statusCode).json({ error: (err as Error).message });
    }
    next(err);
  }
});

// ---- Preencher o valor de um servico deixado pendente (so ADMIN) ----
// Pode ja vir com o parcelamento (installmentsCount/firstDueDate) - se nao
// vier, fica em parcela unica com vencimento na data da visita.
visitsRouter.patch(
  "/:id/attendance/:animalId/services/:serviceId",
  requireRole("ADMIN"),
  validateBody(attendanceServiceValueSchema),
  async (req, res, next) => {
    try {
      const { id: visitId, animalId, serviceId } = req.params;
      const { value, installmentsCount, firstDueDate } = req.body as {
        value: string;
        installmentsCount?: number;
        firstDueDate?: string;
      };

      const service = await prisma.attendanceService.findUnique({
        where: { id: serviceId },
        include: { attendance: true },
      });

      if (
        !service ||
        service.attendance.visitId !== visitId ||
        service.attendance.animalId !== animalId
      ) {
        return res.status(404).json({ error: "Servico nao encontrado" });
      }

      const visit = await prisma.visit.findUnique({ where: { id: visitId } });
      if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

      const client = await prisma.client.findUnique({ where: { id: visit.clientId } });
      if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

      const result = await prisma.$transaction(async (tx) => {
        // Um servico pendente ainda nao tem parcela/transacao gerada, mas
        // remove qualquer uma existente por seguranca antes de recriar.
        await deleteServiceTransactions(tx, [serviceId]);
        await tx.attendanceServiceInstallment.deleteMany({ where: { serviceId } });

        const updated = await tx.attendanceService.update({
          where: { id: serviceId },
          data: {
            value: Number(value).toFixed(2),
            installmentsCount: Math.max(1, Number(installmentsCount) || 1),
            firstDueDate: firstDueDate || null,
          },
        });

        await createServiceInstallments(tx, service.attendanceId, updated, visit);

        return tx.visitAttendance.findUnique({
          where: { id: service.attendanceId },
          include: { supplies: true, services: { include: { installments: true } } },
        });
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
