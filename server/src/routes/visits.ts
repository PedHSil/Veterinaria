import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { generateVisitPdf } from "../pdf/visitPdf";
import {
  visitCreateSchema,
  visitUpdateSchema,
  attendanceServiceValueSchema,
  attendanceKmValueSchema,
} from "../validation/schemas";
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

    // Pra cada atendimento que tem quilometragem pendente, busca os servicos
    // desse MESMO atendimento que ja tem valor - sao os unicos elegiveis pra
    // "absorver" o valor do km (ver rota PATCH .../km/:serviceId). O km
    // nunca vira Transaction propria, entao so pode ser resolvido somando
    // no valor de um servico que ja foi precificado.
    const attendanceIdsWithKm = [
      ...new Set(pendingServices.filter((service) => service.isKm).map((service) => service.attendanceId)),
    ];
    const valuedSiblings =
      attendanceIdsWithKm.length > 0
        ? await prisma.attendanceService.findMany({
            where: { attendanceId: { in: attendanceIdsWithKm }, isKm: false, value: { not: null } },
          })
        : [];
    const siblingsByAttendance = new Map<
      string,
      { id: string; description: string; value: string | null }[]
    >();
    for (const sibling of valuedSiblings) {
      const list = siblingsByAttendance.get(sibling.attendanceId) ?? [];
      list.push({ id: sibling.id, description: sibling.description, value: sibling.value });
      siblingsByAttendance.set(sibling.attendanceId, list);
    }

    res.json(
      pendingServices.map((service) => {
        const { attendance } = service;
        const { visit } = attendance;
        const animal = animalById.get(attendance.animalId);

        return {
          id: service.id,
          description: service.description,
          isKm: service.isKm,
          kmDistance: service.kmDistance,
          eligibleTargets: service.isKm ? siblingsByAttendance.get(attendance.id) ?? [] : undefined,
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
  // Ausente/null quando o insumo nao esta cadastrado no estoque - nesse
  // caso customName precisa vir preenchido (ver customName/customUnit).
  inventoryItemId?: string | null;
  customName?: string | null;
  customUnit?: string | null;
  // Custo unitario digitado na hora - so usado quando inventoryItemId nao
  // vem (senao o custo e sempre o "valor de compra" do item, ver abaixo).
  unitCost?: string | null;
  quantity: number;
}

interface ServiceInput {
  description: string;
  value?: string | null;
  // Parcelamento (mesmo padrao de Charge): quando installmentsCount > 1, o
  // valor e dividido em N parcelas mensais a partir de firstDueDate.
  installmentsCount?: number;
  firstDueDate?: string | null;
  // Presente quando o servico foi escolhido do catalogo de valores fixos -
  // o valor real vem sempre do catalogo (ver ServiceCatalog), ignorando o
  // que vier em `value` aqui.
  catalogId?: string | null;
  // Quilometragem rodada (ver comentario em AttendanceService no schema) -
  // isKm=true marca o registro como km (nunca gera Transaction propria);
  // kmDistance e a distancia digitada pelo vet; value/kmMergedNote so
  // existem depois que o admin resolve via rota PATCH .../km/:serviceId -
  // o front reenvia os dois pra nao perder essa informacao num resave.
  isKm?: boolean;
  kmDistance?: string | null;
  kmMergedNote?: string | null;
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

    // Junta quantidades repetidas do mesmo item de estoque numa unica linha.
    // Insumos digitados na hora (sem inventoryItemId - nao cadastrados no
    // estoque) vao numa lista separada, sem merge por nome.
    const requestedSupplies = new Map<string, number>();
    const requestedCustomSupplies: { customName: string; customUnit: string; unitCost: number; quantity: number }[] =
      [];
    for (const supply of supplies ?? []) {
      if (!supply.quantity || supply.quantity <= 0) continue;
      if (supply.inventoryItemId) {
        requestedSupplies.set(
          supply.inventoryItemId,
          (requestedSupplies.get(supply.inventoryItemId) ?? 0) + supply.quantity,
        );
      } else if (supply.customName && supply.customName.trim() !== "") {
        requestedCustomSupplies.push({
          customName: supply.customName.trim(),
          customUnit: (supply.customUnit ?? "").trim(),
          unitCost: Number(supply.unitCost) >= 0 ? Number(supply.unitCost) : 0,
          quantity: supply.quantity,
        });
      }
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
        const isKm = Boolean(service.isKm);
        let value: string | null;
        let installmentsCount: number;
        let firstDueDate: string | null;

        if (isKm) {
          // Km rodado: o valor (quando ja resolvido pelo admin - ver rota
          // PATCH .../km/:serviceId) fica so pra auditoria/exibicao, nunca
          // gera parcela/transacao propria (ver abaixo, fora deste bloco).
          value = service.value ?? null;
          installmentsCount = 1;
          firstDueDate = null;
        } else if (service.catalogId) {
          // Servico do catalogo de valores fixos: o valor vem sempre do
          // catalogo (ignora o que o front mandar em `value`), disponivel
          // pra ADMIN e VETERINARIO - nao e "pendente de admin" porque ja
          // tem um preco padrao definido.
          const catalogItem = await tx.serviceCatalog.findUnique({ where: { id: service.catalogId } });
          value = catalogItem ? Number(catalogItem.price).toFixed(2) : null;
          installmentsCount = 1;
          firstDueDate = null;
        } else {
          // So ADMIN pode definir o valor (e o parcelamento) de um servico
          // avulso. Um VETERINARIO pode lancar a descricao, mas o valor
          // sempre fica pendente (null) ate um ADMIN preenche-lo depois.
          const rawValue = isAdmin ? service.value : null;
          value =
            rawValue !== null && rawValue !== undefined && rawValue !== "" && Number(rawValue) >= 0
              ? Number(rawValue).toFixed(2)
              : null;
          installmentsCount = isAdmin && value !== null ? Math.max(1, Number(service.installmentsCount) || 1) : 1;
          firstDueDate = isAdmin && service.firstDueDate ? service.firstDueDate : null;
        }

        const created = await tx.attendanceService.create({
          data: {
            attendanceId: attendance.id,
            description: service.description.trim(),
            value,
            installmentsCount,
            firstDueDate,
            isKm,
            kmDistance: isKm ? service.kmDistance ?? null : null,
            kmMergedNote: isKm ? service.kmMergedNote ?? null : null,
            catalogId: !isKm && service.catalogId ? service.catalogId : null,
          },
        });

        // Km nunca gera parcela/transacao propria (o valor, quando
        // resolvido, e somado a OUTRO servico do mesmo atendimento - ver
        // rota PATCH .../km/:serviceId - nunca aparecendo como linha
        // separada pro cliente).
        if (!isKm) {
          await createServiceInstallments(tx, attendance.id, created, visit);
        }
      }

      // Devolve ao estoque os insumos que estavam registrados antes desta gravacao.
      const previousSupplies = await tx.attendanceSupply.findMany({
        where: { attendanceId: attendance.id },
      });

      for (const previous of previousSupplies) {
        // Insumo digitado na hora (nao cadastrado no estoque) nao tem
        // estoque pra devolver.
        if (!previous.inventoryItemId) continue;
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

        // Estoque pode ficar negativo: a cobranca sempre reflete a
        // quantidade pedida no atendimento, mesmo quando maior do que o
        // disponivel - o estoque so registra o deficit (nada trava a
        // gravacao do atendimento por falta de insumo).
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

      // Insumos digitados na hora, sem cadastro no estoque - sem decremento
      // de estoque (nao existe item pra decrementar), custo o que foi
      // informado manualmente.
      for (const custom of requestedCustomSupplies) {
        await tx.attendanceSupply.create({
          data: {
            attendanceId: attendance.id,
            inventoryItemId: null,
            customName: custom.customName,
            customUnit: custom.customUnit,
            quantity: custom.quantity,
            unitCost: custom.unitCost.toFixed(2),
          },
        });

        totalSupplyCost += custom.quantity * custom.unitCost;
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

      if (service.isKm) {
        return res.status(400).json({
          error: "Quilometragem se resolve pela rota de km, somando o valor a outro servico do atendimento",
        });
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

// ---- Preencher o valor (R$) de uma quilometragem pendente, somando ao
// valor de outro servico do MESMO atendimento (so ADMIN) ----
// O km nunca vira uma Transaction/parcela propria (o cliente nao pode ver
// km como linha separada na fatura - ver comentario em AttendanceService no
// schema) - o valor informado aqui e somado ao `value` do servico de
// destino, que precisa ja ter um valor preenchido (o parcelamento que ele
// ja tinha e preservado, so o total muda).
visitsRouter.patch(
  "/:id/attendance/:animalId/km/:serviceId",
  requireRole("ADMIN"),
  validateBody(attendanceKmValueSchema),
  async (req, res, next) => {
    try {
      const { id: visitId, animalId, serviceId } = req.params;
      const { value, targetServiceId } = req.body as { value: string; targetServiceId: string };

      const kmService = await prisma.attendanceService.findUnique({
        where: { id: serviceId },
        include: { attendance: true },
      });

      if (
        !kmService ||
        !kmService.isKm ||
        kmService.attendance.visitId !== visitId ||
        kmService.attendance.animalId !== animalId
      ) {
        return res.status(404).json({ error: "Quilometragem nao encontrada" });
      }
      if (kmService.value !== null) {
        return res.status(400).json({ error: "Essa quilometragem ja teve o valor preenchido" });
      }

      const targetService = await prisma.attendanceService.findUnique({ where: { id: targetServiceId } });
      if (
        !targetService ||
        targetService.attendanceId !== kmService.attendanceId ||
        targetService.isKm ||
        targetService.value === null
      ) {
        return res.status(400).json({
          error: "Escolha um servico deste mesmo atendimento que ja tenha um valor preenchido",
        });
      }

      const visit = await prisma.visit.findUnique({ where: { id: visitId } });
      if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

      const client = await prisma.client.findUnique({ where: { id: visit.clientId } });
      if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

      const kmValue = Number(value);
      const newTargetValue = (Number(targetService.value) + kmValue).toFixed(2);

      const result = await prisma.$transaction(async (tx) => {
        // Recria a parcela/transacao do servico de destino com o novo total
        // (mesmo parcelamento que ele ja tinha).
        await deleteServiceTransactions(tx, [targetServiceId]);
        await tx.attendanceServiceInstallment.deleteMany({ where: { serviceId: targetServiceId } });

        const updatedTarget = await tx.attendanceService.update({
          where: { id: targetServiceId },
          data: { value: newTargetValue },
        });
        await createServiceInstallments(tx, kmService.attendanceId, updatedTarget, visit);

        await tx.attendanceService.update({
          where: { id: serviceId },
          data: {
            value: kmValue.toFixed(2),
            kmMergedNote: `Somado a "${targetService.description}" (R$ ${kmValue.toFixed(2).replace(".", ",")})`,
          },
        });

        return tx.visitAttendance.findUnique({
          where: { id: kmService.attendanceId },
          include: { supplies: true, services: { include: { installments: true } } },
        });
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
