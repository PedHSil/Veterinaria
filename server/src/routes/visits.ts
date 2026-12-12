import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { generateVisitPdf } from "../pdf/visitPdf";
import {
  visitCreateSchema,
  visitUpdateSchema,
  attendanceServiceValueSchema,
  attendanceKmValueSchema,
  attendanceUpsertSchema,
} from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { addMonths, splitIntoInstallments } from "../utils/installments";
import { CLINIC_SETTINGS_ID, getClinicSettings } from "../lib/clinicSettings";
import { HttpError } from "../lib/httpError";
import { contentDisposition, slugify } from "../lib/filename";
import { restoreStock } from "../lib/stock";
import { applyClosing, getBillingStart, joinNotes } from "../lib/billing";
import { canSeeValues, hideAttendanceValues } from "../lib/hideValues";

export const visitsRouter = Router();

/**
 * Transacoes interativas desta rota fazem varias idas ao banco em sequencia
 * (atras do pooler do Supabase, cada uma paga a latencia de rede inteira).
 * O padrao do Prisma e 5s - pouco pra um atendimento com varios servicos
 * parcelados, que estourava com erro P2028 ("Transaction already closed").
 */
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

/**
 * OTIMIZACAO: antes era `include: { animals: true }`, que trazia o cadastro
 * inteiro de cada animal de cada visita so pra extrair o id - mesmo ajuste
 * que ja tinha sido feito em routes/animals.ts com os donos.
 */
const ANIMAL_IDS_SELECT = { animals: { select: { id: true } } } as const;

function toVisitResponse<T extends { animals: { id: string }[] }>(visit: T) {
  const { animals, ...rest } = visit;
  return { ...rest, animalIds: animals.map((animal) => animal.id) };
}

visitsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId, animalId } = req.query;
    // `animalId` permite a tela de detalhe do animal buscar so as visitas
    // dele - antes ela baixava TODAS as visitas da clinica e filtrava no
    // navegador.
    const where: Prisma.VisitWhereInput = {
      ...(clientId ? { clientId: String(clientId) } : {}),
      ...(animalId ? { animals: { some: { id: String(animalId) } } } : {}),
    };
    const visits = await prisma.visit.findMany({
      where,
      include: ANIMAL_IDS_SELECT,
      orderBy: { date: "desc" },
    });
    res.json(visits.map(toVisitResponse));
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
        attendance: {
          select: {
            id: true,
            animalId: true,
            visit: { select: { id: true, date: true, clientId: true, client: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    // VisitAttendance.animalId nao tem @relation de verdade (de proposito, ver
    // comentario no schema), entao os nomes dos animais sao buscados a parte.
    // As duas consultas abaixo nao dependem uma da outra - rodam juntas.
    const animalIds = [...new Set(pendingServices.map((service) => service.attendance.animalId))];

    // Pra cada atendimento que tem quilometragem pendente, busca os servicos
    // desse MESMO atendimento que ja tem valor - sao os unicos elegiveis pra
    // "absorver" o valor do km (ver rota PATCH .../km/:serviceId). O km
    // nunca vira Transaction propria, entao so pode ser resolvido somando
    // no valor de um servico que ja foi precificado.
    const attendanceIdsWithKm = [
      ...new Set(pendingServices.filter((service) => service.isKm).map((service) => service.attendanceId)),
    ];

    const [animals, valuedSiblings] = await Promise.all([
      animalIds.length > 0
        ? prisma.animal.findMany({ where: { id: { in: animalIds } }, select: { id: true, name: true } })
        : Promise.resolve([]),
      attendanceIdsWithKm.length > 0
        ? prisma.attendanceService.findMany({
            where: { attendanceId: { in: attendanceIdsWithKm }, isKm: false, value: { not: null } },
            select: { id: true, attendanceId: true, description: true, value: true },
          })
        : Promise.resolve([]),
    ]);
    const animalById = new Map(animals.map((animal) => [animal.id, animal]));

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
      include: ANIMAL_IDS_SELECT,
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });
    res.json(toVisitResponse(visit));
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
      include: ANIMAL_IDS_SELECT,
    });
    res.status(201).json(toVisitResponse(visit));
  } catch (err) {
    next(err);
  }
});

visitsRouter.put("/:id", validateBody(visitUpdateSchema), async (req, res, next) => {
  try {
    const { animalIds, ...rest } = req.body as {
      animalIds?: string[];
      clientId?: string;
      date?: string;
      [key: string]: unknown;
    };

    const current = await prisma.visit.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ error: "Visita nao encontrada" });

    const clientChanged = rest.clientId !== undefined && rest.clientId !== current.clientId;
    const dateChanged = rest.date !== undefined && rest.date !== current.date;

    // Tirar um animal da visita nao apagava o atendimento dele (que nao tem
    // FK pro animal): servicos, insumos e lancamentos no Financeiro ficavam
    // orfaos - cobrados do cliente, mas invisiveis na tela da visita (que so
    // mostra os animais vinculados) e sem como corrigir. Agora a remocao e
    // barrada enquanto o atendimento desse animal tiver servico ou insumo.
    if (animalIds) {
      const keep = new Set(animalIds);
      const blocking = await prisma.visitAttendance.findMany({
        where: {
          visitId: req.params.id,
          animalId: { notIn: [...keep] },
          OR: [{ services: { some: {} } }, { supplies: { some: {} } }],
        },
        select: { animalId: true },
      });
      if (blocking.length > 0) {
        const names = await prisma.animal.findMany({
          where: { id: { in: blocking.map((attendance) => attendance.animalId) } },
          select: { name: true },
        });
        const label = names.map((animal) => animal.name).join(", ") || "removido";
        return res.status(409).json({
          error: `Nao e possivel tirar da visita o animal ${label}: o atendimento dele tem servicos ou insumos lancados. Remova-os do atendimento antes.`,
        });
      }
    }

    const visit = await prisma.$transaction(async (tx) => {
      const updated = await tx.visit.update({
        where: { id: req.params.id },
        data: {
          ...rest,
          ...(animalIds ? { animals: { set: animalIds.map((id: string) => ({ id })) } } : {}),
        },
        include: ANIMAL_IDS_SELECT,
      });

      // Os lancamentos gerados pelos atendimentos desta visita copiam o
      // cliente e a data da visita. Antes, trocar o cliente ou a data de uma
      // visita deixava o Financeiro apontando pro cliente/data antigos.
      if (clientChanged || dateChanged) {
        await syncAttendanceTransactionsWithVisit(tx, updated, dateChanged);
      }

      return updated;
    }, TX_OPTIONS);

    res.json(toVisitResponse(visit));
  } catch (err) {
    next(err);
  }
});

async function syncAttendanceTransactionsWithVisit(
  tx: Prisma.TransactionClient,
  visit: { id: string; clientId: string; date: string },
  dateChanged: boolean,
) {
  const attendances = await tx.visitAttendance.findMany({
    where: { visitId: visit.id },
    select: {
      id: true,
      services: {
        where: { firstDueDate: null },
        select: { installments: { select: { id: true, number: true, transactionId: true } } },
      },
    },
  });
  const attendanceIds = attendances.map((attendance) => attendance.id);
  if (attendanceIds.length === 0) return;

  await tx.transaction.updateMany({
    where: { visitAttendanceId: { in: attendanceIds } },
    data: { clientId: visit.clientId },
  });

  if (!dateChanged) return;

  // Insumos vencem na data da visita; parcelas de servico sem "primeiro
  // vencimento" proprio tambem contam a partir dela.
  // Nova data num mes ja fechado vai pro primeiro mes aberto (ver lib/billing.ts).
  const billingStart = await getBillingStart(tx, visit.clientId);
  await tx.transaction.updateMany({
    where: { visitAttendanceId: { in: attendanceIds }, origin: "INSUMOS" },
    data: { dueDate: applyClosing(visit.date, billingStart).dueDate },
  });

  for (const attendance of attendances) {
    for (const service of attendance.services) {
      for (const installment of service.installments) {
        const dueDate = applyClosing(addMonths(visit.date, installment.number - 1), billingStart).dueDate;
        await tx.attendanceServiceInstallment.update({ where: { id: installment.id }, data: { dueDate } });
        if (installment.transactionId) {
          await tx.transaction.update({ where: { id: installment.transactionId }, data: { dueDate } });
        }
      }
    }
  }
}

// So ADMIN exclui - VETERINARIO continua criando/editando visita normalmente.
//
// Antes era so `visit.delete`: o cascade apagava atendimentos e insumos, mas
// (1) os insumos usados NAO voltavam pro estoque e (2) os lancamentos do
// Financeiro ficavam la, soltos (visitAttendanceId vira null). Agora tudo
// acontece numa transacao so - e uma visita com lancamento ja PAGO nao pode
// ser excluida (apagaria o registro de um pagamento recebido).
visitsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.$transaction(async (tx) => {
      const attendances = await tx.visitAttendance.findMany({
        where: { visitId: req.params.id },
        select: { id: true, supplies: { select: { inventoryItemId: true, quantity: true } } },
      });
      const attendanceIds = attendances.map((attendance) => attendance.id);

      if (attendanceIds.length > 0) {
        const paidCount = await tx.transaction.count({
          where: { visitAttendanceId: { in: attendanceIds }, status: "PAGO" },
        });
        if (paidCount > 0) {
          throw new HttpError(
            409,
            "Esta visita tem lancamentos ja pagos no Financeiro e nao pode ser excluida. Cancele a visita em vez de excluir.",
          );
        }

        await restoreStock(
          tx,
          attendances.flatMap((attendance) => attendance.supplies),
        );
        await tx.transaction.deleteMany({ where: { visitAttendanceId: { in: attendanceIds } } });
      }

      await tx.visit.delete({ where: { id: req.params.id } });
    }, TX_OPTIONS);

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
      include: { animals: true, client: true },
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });
    const { client, ...visitData } = visit;

    // As tres consultas abaixo nao dependem uma da outra (so precisam do
    // visitId que ja temos) - disparadas juntas com Promise.all, o tempo
    // total passa a ser o da mais lenta delas, nao a soma de todas.
    const [attendances, prescriptions, clinicSettings] = await Promise.all([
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

    const attendanceByAnimalId = new Map(attendances.map((attendance) => [attendance.animalId, attendance]));

    const prescriptionsByAnimalId = new Map<string, typeof prescriptions>();
    for (const prescription of prescriptions) {
      const list = prescriptionsByAnimalId.get(prescription.animalId) ?? [];
      list.push(prescription);
      prescriptionsByAnimalId.set(prescription.animalId, list);
    }

    const filename = `atendimento-${slugify(client.name || "cliente")}-${slugify(visit.date)}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", contentDisposition(filename));

    const doc = generateVisitPdf({
      visit: visitData,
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
// quem grava e um VETERINARIO, o valor de um servico avulso NOVO fica nulo
// (pendente), e o valor de um servico que JA EXISTE e mantido exatamente
// como estava - o VETERINARIO nao consegue mudar nem apagar um preco que o
// ADMIN definiu.

visitsRouter.get("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const attendance = await prisma.visitAttendance.findUnique({
      where: {
        visitId_animalId: { visitId: req.params.id, animalId: req.params.animalId },
      },
      include: { supplies: true, services: { include: { installments: true } } },
    });
    res.json(attendance && !canSeeValues(req) ? hideAttendanceValues(attendance) : attendance);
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
  // Id do servico ja gravado (ausente num servico novo) - ver o comentario
  // da rota PUT abaixo.
  id?: string | null;
  description: string;
  value?: string | null;
  // Parcelamento (mesmo padrao de Charge): quando installmentsCount > 1, o
  // valor e dividido em N parcelas mensais a partir de firstDueDate.
  installmentsCount?: number | null;
  firstDueDate?: string | null;
  // Presente quando o servico foi escolhido do catalogo de valores fixos -
  // o valor real vem sempre do catalogo (ver ServiceCatalog), ignorando o
  // que vier em `value` aqui.
  catalogId?: string | null;
  // Quilometragem rodada (ver comentario em AttendanceService no schema) -
  // isKm=true marca o registro como km (nunca gera Transaction propria);
  // kmDistance e a distancia digitada pelo vet. O valor e a nota de
  // "somado a..." de um km so sao definidos pela rota PATCH .../km/:serviceId
  // - aqui sao sempre ignorados (antes um VETERINARIO conseguia gravar um km
  // com qualquer valor direto por esta rota).
  isKm?: boolean | null;
  kmDistance?: string | null;
}

type ExistingService = Prisma.AttendanceServiceGetPayload<{
  include: { installments: { include: { transaction: { select: { status: true } } } } };
}>;

function hasPaidInstallment(service: ExistingService): boolean {
  return service.installments.some((installment) => installment.transaction?.status === "PAGO");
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
    select: { transactionId: true },
  });
  const transactionIds = installments
    .map((installment) => installment.transactionId)
    .filter((id): id is string => Boolean(id));

  if (transactionIds.length > 0) {
    await tx.transaction.deleteMany({ where: { id: { in: transactionIds } } });
  }
}

/** Distancia digitada ("25", "25,5") em numero; NaN se invalida. */
function parseKm(distance: string | null | undefined): number {
  if (!distance) return NaN;
  return Number(String(distance).trim().replace(",", "."));
}

/**
 * Valor do km rodado = distancia x "Valor por km" das Configuracoes
 * (ClinicSettings.kmRate). Pedido da clinica: o km entra na fatura sozinho,
 * como linha propria ("Km rodado (25 km)"), sem o admin precisar resolver
 * em Pendencias. Sem valor por km configurado (0), o km continua pendente
 * e o admin resolve manualmente (rota PATCH .../km/:serviceId), como antes.
 */
function kmValue(distance: string | null | undefined, kmRate: number): string | null {
  const km = parseKm(distance);
  if (!(km > 0) || !(kmRate > 0)) return null;
  return (Math.round(km * kmRate * 100) / 100).toFixed(2);
}

function kmLabel(distance: string | null | undefined): string {
  const km = parseKm(distance);
  return Number.isFinite(km) ? `Km rodado (${km.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} km)` : "Km rodado";
}

/**
 * Cria as parcelas (AttendanceServiceInstallment) e as Transactions
 * correspondentes para um servico de atendimento - mesmo padrao de
 * routes/charges.ts: o valor total do servico e dividido em
 * `installmentsCount` parcelas mensais a partir de `firstDueDate`, cada uma
 * virando sua propria Transaction (RECEITA, origin ATENDIMENTO) no
 * Financeiro.
 *
 * OTIMIZACAO: antes era um laco com dois `await` por parcela (um servico em
 * 12x custava 24 idas sequenciais ao banco dentro da transacao). Com o id da
 * Transaction gerado aqui, os dois `createMany` resolvem tudo em 2 idas.
 *
 * So roda para servicos com valor preenchido - servicos pendentes (lancados
 * por um VETERINARIO, value === null) ainda nao geram nada; o ADMIN
 * preenche o valor depois (rota PATCH .../services/:serviceId), que chama
 * essa mesma funcao.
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
  visit: { type: string; date: string; clientId: string },
) {
  if (service.value === null) return;

  const totalCents = Math.round(Number(service.value) * 100);
  if (!(totalCents > 0)) return;

  const installmentsCount = Math.max(1, service.installmentsCount || 1);
  const firstDueDate = service.firstDueDate || visit.date;

  const billingStart = await getBillingStart(tx, visit.clientId);
  const rows = splitIntoInstallments(totalCents, installmentsCount).map((cents, index) => {
    const number = index + 1;
    // Parcela com vencimento em mes ja fechado (retroativa) vai pra proxima
    // cobranca - ver lib/billing.ts.
    const closing = applyClosing(addMonths(firstDueDate, index), billingStart);
    return {
      transactionId: randomUUID(),
      number,
      amount: (cents / 100).toFixed(2),
      dueDate: closing.dueDate,
      closingNote: closing.note,
      description:
        installmentsCount > 1
          ? `${service.description} - Parcela ${number}/${installmentsCount}`
          : service.description || `Atendimento - visita ${visit.type || ""}`.trim(),
    };
  });

  await tx.transaction.createMany({
    data: rows.map((row) => ({
      id: row.transactionId,
      type: "RECEITA" as const,
      description: row.description,
      amount: row.amount,
      dueDate: row.dueDate,
      clientId: visit.clientId,
      notes: joinNotes("Gerado automaticamente a partir do atendimento.", row.closingNote),
      visitAttendanceId: attendanceId,
      origin: "ATENDIMENTO" as const,
    })),
  });

  await tx.attendanceServiceInstallment.createMany({
    data: rows.map((row) => ({
      serviceId: service.id,
      number: row.number,
      dueDate: row.dueDate,
      amount: row.amount,
      transactionId: row.transactionId,
    })),
  });
}

/** Valor normalizado ("150.00") ou null quando vazio/invalido. */
function normalizeValue(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined || raw.trim() === "") return null;
  const numeric = Number(raw);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric.toFixed(2) : null;
}

/**
 * Grava o atendimento de um animal.
 *
 * POR QUE NAO APAGA E RECRIA MAIS TUDO
 *
 * Antes, toda gravacao apagava todos os servicos e todas as transacoes do
 * atendimento e criava tudo de novo. Dois efeitos graves:
 *   - um VETERINARIO salvando (ex: so corrigindo a queixa) zerava o valor de
 *     todo servico que um ADMIN ja tinha precificado - e os lancamentos
 *     sumiam do Financeiro;
 *   - mesmo um ADMIN salvando recriava as transacoes como PENDENTE: uma
 *     parcela ja PAGA voltava a aparecer como em aberto.
 *
 * Agora cada servico enviado com `id` (o front reenvia o id dos servicos que
 * ja existiam) e comparado com o que esta gravado:
 *   - sem mudanca de preco/parcelamento -> so a descricao e atualizada; as
 *     transacoes (e o status de pagamento delas) ficam intactas;
 *   - VETERINARIO nunca altera preco de servico existente - o que esta
 *     gravado e mantido;
 *   - ADMIN alterando preco/parcelamento -> parcelas recriadas, mas so se
 *     nenhuma delas ja estiver PAGA (senao 409, pra nao apagar o registro
 *     de um pagamento recebido);
 *   - servico removido da lista -> excluido junto com seus lancamentos,
 *     com a mesma trava de "ja pago".
 */
visitsRouter.put("/:id/attendance/:animalId", validateBody(attendanceUpsertSchema), async (req, res, next) => {
  try {
    const visitId = req.params.id;
    const { animalId } = req.params;
    const isAdmin = req.user?.role === "ADMIN";

    const { services, supplies, ...textFields } = req.body as {
      services?: ServiceInput[];
      supplies?: SupplyInput[];
      [key: string]: unknown;
    };

    // Junta quantidades repetidas do mesmo item de estoque numa unica linha.
    // Insumos digitados na hora (sem inventoryItemId - nao cadastrados no
    // estoque) vao numa lista separada, sem merge por nome.
    const requestedSupplies = new Map<string, number>();
    const requestedCustomSupplies: { customName: string; customUnit: string; unitCost: number; quantity: number }[] =
      [];
    for (const supply of supplies ?? []) {
      if (!(supply.quantity > 0)) continue;
      if (supply.inventoryItemId) {
        requestedSupplies.set(
          supply.inventoryItemId,
          (requestedSupplies.get(supply.inventoryItemId) ?? 0) + supply.quantity,
        );
      } else if (supply.customName && supply.customName.trim() !== "") {
        const unitCost = Number(supply.unitCost);
        requestedCustomSupplies.push({
          customName: supply.customName.trim(),
          customUnit: (supply.customUnit ?? "").trim(),
          unitCost: Number.isFinite(unitCost) && unitCost >= 0 ? unitCost : 0,
          quantity: supply.quantity,
        });
      }
    }

    const requestedServices = (services ?? []).filter(
      (service) => service.description && service.description.trim() !== "",
    );
    const catalogIds = [
      ...new Set(requestedServices.map((service) => service.catalogId).filter((id): id is string => Boolean(id))),
    ];

    // Tudo que nao depende da transacao e buscado de uma vez, em paralelo.
    const [visit, catalogItems, inventoryItems] = await Promise.all([
      prisma.visit.findUnique({ where: { id: visitId }, include: ANIMAL_IDS_SELECT }),
      catalogIds.length > 0
        ? prisma.serviceCatalog.findMany({ where: { id: { in: catalogIds } } })
        : Promise.resolve([]),
      requestedSupplies.size > 0
        ? prisma.inventoryItem.findMany({
            where: { id: { in: [...requestedSupplies.keys()] } },
            select: { id: true, purchasePrice: true, salePrice: true },
          })
        : Promise.resolve([]),
    ]);

    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });
    // Antes qualquer animalId era aceito na URL (o atendimento nao tem FK pro
    // animal) - dava pra gravar atendimento de um animal que nem esta na visita.
    if (!visit.animals.some((animal) => animal.id === animalId)) {
      return res.status(400).json({ error: "Este animal nao faz parte da visita" });
    }

    const catalogById = new Map(catalogItems.map((item) => [item.id, item]));
    const inventoryById = new Map(inventoryItems.map((item) => [item.id, item]));
    for (const inventoryItemId of requestedSupplies.keys()) {
      if (!inventoryById.has(inventoryItemId)) {
        return res.status(400).json({ error: `Item de estoque nao encontrado: ${inventoryItemId}` });
      }
    }

    const data = {
      complaint: "",
      observations: "",
      diagnosis: "",
      procedures: "",
      recommendations: "",
      dente: "",
      troteFrio: "",
      troteCirculo: "",
      palpacoes: "",
      flexoes: "",
      trabalhoMontado: "",
      ...(textFields as Record<string, string | undefined>),
    };
    for (const key of Object.keys(data) as (keyof typeof data)[]) {
      data[key] = data[key] ?? "";
    }

    const result = await prisma.$transaction(async (tx) => {
      const attendance = await tx.visitAttendance.upsert({
        where: { visitId_animalId: { visitId, animalId } },
        create: { visitId, animalId, ...data },
        update: data,
      });

      // ---- Servicos/procedimentos ----
      const settings = await tx.clinicSettings.findUnique({
        where: { id: CLINIC_SETTINGS_ID },
        select: { kmRate: true },
      });
      const kmRate = Number(settings?.kmRate || 0);

      const existingServices: ExistingService[] = await tx.attendanceService.findMany({
        where: { attendanceId: attendance.id },
        include: { installments: { include: { transaction: { select: { status: true } } } } },
        orderBy: { createdAt: "asc" },
      });
      const unmatched = new Map(existingServices.map((service) => [service.id, service]));

      const findExisting = (service: ServiceInput): ExistingService | undefined => {
        if (service.id && unmatched.has(service.id)) return unmatched.get(service.id);
        // Front antigo (cache do navegador) nao manda `id`: casa pelo
        // primeiro servico ainda nao usado com a mesma descricao e tipo, pra
        // nao cair no comportamento antigo de recriar tudo.
        if (service.id) return undefined;
        const description = service.description.trim();
        for (const candidate of unmatched.values()) {
          if (candidate.description === description && candidate.isKm === Boolean(service.isKm)) return candidate;
        }
        return undefined;
      };

      for (const service of requestedServices) {
        const isKm = Boolean(service.isKm);
        const description = service.description.trim();
        const existing = findExisting(service);

        if (existing) {
          unmatched.delete(existing.id);

          if (existing.isKm) {
            // Km que o admin ja somou a outro servico (fluxo antigo, manual):
            // nao mexe mais.
            if (existing.kmMergedNote) continue;

            const kmDistance = service.kmDistance ?? existing.kmDistance;
            const autoValue = kmValue(kmDistance, kmRate);

            // Sem valor por km configurado: continua pendente, a distancia
            // pode ser corrigida enquanto o valor nao foi resolvido.
            if (autoValue === null) {
              const nextDistance = existing.value === null ? kmDistance : existing.kmDistance;
              if (description !== existing.description || nextDistance !== existing.kmDistance) {
                await tx.attendanceService.update({ where: { id: existing.id }, data: { description, kmDistance: nextDistance } });
              }
              continue;
            }

            if (autoValue === existing.value && kmDistance === existing.kmDistance) {
              if (description !== existing.description) {
                await tx.attendanceService.update({ where: { id: existing.id }, data: { description } });
              }
              continue;
            }

            // Ja pago: nao recalcula (o cliente ja pagou aquele valor).
            if (hasPaidInstallment(existing)) continue;

            await deleteServiceTransactions(tx, [existing.id]);
            await tx.attendanceServiceInstallment.deleteMany({ where: { serviceId: existing.id } });
            const updatedKm = await tx.attendanceService.update({
              where: { id: existing.id },
              data: { description, kmDistance, value: autoValue, installmentsCount: 1, firstDueDate: null },
            });
            await createServiceInstallments(tx, attendance.id, { ...updatedKm, description: kmLabel(kmDistance) }, visit);
            continue;
          }

          let value = existing.value;
          let installmentsCount = existing.installmentsCount;
          let firstDueDate = existing.firstDueDate;
          let catalogId = existing.catalogId;

          if (isAdmin) {
            if (service.catalogId) {
              catalogId = service.catalogId;
              // Mesmo item do catalogo de antes: mantem o valor gravado (o
              // preco do catalogo pode ter mudado depois, mas o servico ja
              // foi cobrado com o valor da epoca).
              if (catalogId !== existing.catalogId) {
                const catalogItem = catalogById.get(catalogId);
                value = catalogItem ? Number(catalogItem.price).toFixed(2) : null;
              }
              installmentsCount = 1;
              firstDueDate = null;
            } else {
              catalogId = null;
              value = normalizeValue(service.value);
              installmentsCount = value !== null ? Math.max(1, Number(service.installmentsCount) || 1) : 1;
              firstDueDate = service.firstDueDate || null;
            }
          }

          const pricingChanged =
            value !== existing.value ||
            installmentsCount !== existing.installmentsCount ||
            firstDueDate !== existing.firstDueDate ||
            catalogId !== existing.catalogId;

          if (!pricingChanged) {
            if (description !== existing.description) {
              await tx.attendanceService.update({ where: { id: existing.id }, data: { description } });
            }
            continue;
          }

          if (hasPaidInstallment(existing)) {
            throw new HttpError(
              409,
              `O servico "${existing.description}" ja tem parcela paga no Financeiro - o valor e o parcelamento nao podem mais ser alterados.`,
            );
          }

          await deleteServiceTransactions(tx, [existing.id]);
          await tx.attendanceServiceInstallment.deleteMany({ where: { serviceId: existing.id } });
          const updated = await tx.attendanceService.update({
            where: { id: existing.id },
            data: { description, value, installmentsCount, firstDueDate, catalogId },
          });
          await createServiceInstallments(tx, attendance.id, updated, visit);
          continue;
        }

        // ---- Servico novo ----
        let value: string | null = null;
        let installmentsCount = 1;
        let firstDueDate: string | null = null;
        let catalogId: string | null = null;

        if (isKm) {
          // Km novo: valor automatico (distancia x valor por km); sem valor
          // por km configurado, entra pendente e o ADMIN resolve pela rota
          // PATCH .../km.
          value = kmValue(service.kmDistance, kmRate);
        } else if (service.catalogId) {
          // Servico do catalogo de valores fixos: o valor vem sempre do
          // catalogo (ignora o que o front mandar em `value`), disponivel
          // pra ADMIN e VETERINARIO.
          const catalogItem = catalogById.get(service.catalogId);
          if (catalogItem) {
            catalogId = catalogItem.id;
            value = Number(catalogItem.price).toFixed(2);
          }
        } else if (isAdmin) {
          // So ADMIN pode definir o valor (e o parcelamento) de um servico
          // avulso. Um VETERINARIO lanca a descricao e o valor fica pendente.
          value = normalizeValue(service.value);
          installmentsCount = value !== null ? Math.max(1, Number(service.installmentsCount) || 1) : 1;
          firstDueDate = service.firstDueDate || null;
        }

        const created = await tx.attendanceService.create({
          data: {
            attendanceId: attendance.id,
            description,
            value,
            installmentsCount,
            firstDueDate,
            isKm,
            kmDistance: isKm ? service.kmDistance ?? null : null,
            kmMergedNote: null,
            catalogId,
          },
        });

        // Km com valor automatico vira lancamento proprio na fatura
        // ("Km rodado (25 km)"). Km pendente (sem valor por km configurado)
        // nao gera nada ate o admin resolver.
        await createServiceInstallments(
          tx,
          attendance.id,
          isKm ? { ...created, description: kmLabel(created.kmDistance) } : created,
          visit,
        );
      }

      // Servicos que existiam e nao vieram mais na lista: removidos.
      const removed = [...unmatched.values()];
      const paidRemoved = removed.find(hasPaidInstallment);
      if (paidRemoved) {
        throw new HttpError(
          409,
          `O servico "${paidRemoved.description}" ja tem parcela paga no Financeiro e nao pode ser removido.`,
        );
      }
      if (removed.length > 0) {
        const removedIds = removed.map((service) => service.id);
        await deleteServiceTransactions(tx, removedIds);
        await tx.attendanceService.deleteMany({ where: { id: { in: removedIds } } });
      }

      // ---- Insumos ----
      const previousSupplies = await tx.attendanceSupply.findMany({
        where: { attendanceId: attendance.id },
      });

      // Custo ja registrado de cada item: um insumo que continua no
      // atendimento mantem o custo da epoca do uso, em vez de ser
      // recalculado pelo preco de compra atual a cada nova gravacao.
      const previousUnitCost = new Map<string, string>();
      const previousClientPrice = new Map<string, string>();
      const stockDelta = new Map<string, number>();
      for (const previous of previousSupplies) {
        // Insumo digitado na hora (nao cadastrado no estoque) nao tem estoque.
        if (!previous.inventoryItemId) continue;
        previousUnitCost.set(previous.inventoryItemId, previous.unitCost);
        // "0" = insumo gravado antes da coluna clientPrice existir (default da
        // migration) - nesse caso recalcula pelo preco atual em vez de
        // congelar o zero.
        if (Number(previous.clientPrice) > 0) previousClientPrice.set(previous.inventoryItemId, previous.clientPrice);
        stockDelta.set(previous.inventoryItemId, (stockDelta.get(previous.inventoryItemId) ?? 0) + previous.quantity);
      }
      for (const [inventoryItemId, quantity] of requestedSupplies) {
        stockDelta.set(inventoryItemId, (stockDelta.get(inventoryItemId) ?? 0) - quantity);
      }

      // Uma unica atualizacao por item com a diferenca liquida (antes:
      // devolvia tudo e debitava tudo de novo, duas idas por item).
      // Estoque pode ficar negativo: a cobranca sempre reflete a quantidade
      // pedida no atendimento, o estoque so registra o deficit.
      for (const [inventoryItemId, delta] of stockDelta) {
        if (Math.abs(delta) < 1e-9) continue;
        await tx.inventoryItem.update({
          where: { id: inventoryItemId },
          data: { quantity: { increment: delta } },
        });
      }

      await tx.attendanceSupply.deleteMany({ where: { attendanceId: attendance.id } });

      let totalSupplyCost = 0;
      let totalSupplyCharge = 0;
      const supplyRows: Prisma.AttendanceSupplyCreateManyInput[] = [];

      for (const [inventoryItemId, quantity] of requestedSupplies) {
        const unitCost = previousUnitCost.get(inventoryItemId) ?? inventoryById.get(inventoryItemId)!.purchasePrice;
        // Preco cobrado do cliente: preco de venda da tabela (congelado na
        // primeira vez que o insumo entra no atendimento, igual o unitCost).
        // Sem preco de venda cadastrado ("0", o padrao), cobra pelo preco de
        // compra - antes o insumo entrava com valor zero pro cliente.
        const item = inventoryById.get(inventoryItemId)!;
        const clientPrice =
          previousClientPrice.get(inventoryItemId) ?? (Number(item.salePrice) > 0 ? item.salePrice : item.purchasePrice);
        supplyRows.push({ attendanceId: attendance.id, inventoryItemId, quantity, unitCost, clientPrice });
        totalSupplyCost += quantity * (Number(unitCost) || 0);
        totalSupplyCharge += quantity * (Number(clientPrice) || 0);
      }
      for (const custom of requestedCustomSupplies) {
        // Insumo avulso: so existe um valor digitado (sem preco de
        // compra/venda separados na tabela) - vira custo interno E cobranca
        // do cliente ao mesmo tempo.
        supplyRows.push({
          attendanceId: attendance.id,
          inventoryItemId: null,
          customName: custom.customName,
          customUnit: custom.customUnit,
          quantity: custom.quantity,
          unitCost: custom.unitCost.toFixed(2),
          clientPrice: custom.unitCost.toFixed(2),
        });
        totalSupplyCost += custom.quantity * custom.unitCost;
        totalSupplyCharge += custom.quantity * custom.unitCost;
      }
      if (supplyRows.length > 0) {
        await tx.attendanceSupply.createMany({ data: supplyRows });
      }

      // Insumos usados geram DUAS transacoes, no maximo uma de cada por
      // atendimento (cada uma sempre representa o total corrente, nao uma
      // parcela): uma DESPESA com o custo interno (preco de compra - so pra
      // controle de margem) e uma RECEITA com o que e cobrado do cliente
      // (preco de venda) - ver comentario no schema (AttendanceSupply.clientPrice).
      const existingSupplyTransactions = await tx.transaction.findMany({
        where: { visitAttendanceId: attendance.id, origin: "INSUMOS" },
      });
      // Vencimento dos lancamentos de insumos: a data da visita, empurrada
      // pro primeiro mes aberto se cair num mes ja fechado. Um lancamento que
      // ja existia num mes fechado (ja cobrado) nao e movido.
      const billingStart = await getBillingStart(tx, visit.clientId);
      const supplyClosing = applyClosing(visit.date, billingStart);
      const keepOrMoveDue = (current: string) =>
        billingStart && current < billingStart ? current : supplyClosing.dueDate;
      const existingSupplyCost = existingSupplyTransactions.find((t) => t.type === "DESPESA");
      const existingSupplyCharge = existingSupplyTransactions.find((t) => t.type === "RECEITA");

      if (totalSupplyCost > 0) {
        if (existingSupplyCost) {
          await tx.transaction.update({
            where: { id: existingSupplyCost.id },
            data: { amount: totalSupplyCost.toFixed(2), dueDate: keepOrMoveDue(existingSupplyCost.dueDate), clientId: visit.clientId },
          });
        } else {
          await tx.transaction.create({
            data: {
              type: "DESPESA",
              description: `Insumos usados - visita ${visit.type || ""}`.trim(),
              amount: totalSupplyCost.toFixed(2),
              dueDate: supplyClosing.dueDate,
              clientId: visit.clientId,
              notes: joinNotes("Gerado automaticamente a partir dos insumos do atendimento (custo interno).", supplyClosing.note),
              visitAttendanceId: attendance.id,
              origin: "INSUMOS",
            },
          });
        }
      } else if (existingSupplyCost) {
        await tx.transaction.delete({ where: { id: existingSupplyCost.id } });
      }

      if (totalSupplyCharge > 0) {
        if (existingSupplyCharge) {
          await tx.transaction.update({
            where: { id: existingSupplyCharge.id },
            data: { amount: totalSupplyCharge.toFixed(2), dueDate: keepOrMoveDue(existingSupplyCharge.dueDate), clientId: visit.clientId },
          });
        } else {
          await tx.transaction.create({
            data: {
              type: "RECEITA",
              description: `Insumos usados - visita ${visit.type || ""}`.trim(),
              amount: totalSupplyCharge.toFixed(2),
              dueDate: supplyClosing.dueDate,
              clientId: visit.clientId,
              notes: joinNotes("Gerado automaticamente a partir dos insumos do atendimento (cobranca ao cliente).", supplyClosing.note),
              visitAttendanceId: attendance.id,
              origin: "INSUMOS",
            },
          });
        }
      } else if (existingSupplyCharge) {
        await tx.transaction.delete({ where: { id: existingSupplyCharge.id } });
      }

      return tx.visitAttendance.findUnique({
        where: { id: attendance.id },
        include: { supplies: true, services: { include: { installments: true } } },
      });
    }, TX_OPTIONS);

    res.json(result && !canSeeValues(req) ? hideAttendanceValues(result) : result);
  } catch (err) {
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

      // O cliente nao precisa ser buscado: a FK com cascade garante que a
      // visita sempre tem um cliente valido (antes era uma ida a mais ao
      // banco so pra conferir isso, em sequencia).
      const [service, visit] = await Promise.all([
        prisma.attendanceService.findUnique({
          where: { id: serviceId },
          include: {
            attendance: true,
            installments: { include: { transaction: { select: { status: true } } } },
          },
        }),
        prisma.visit.findUnique({ where: { id: visitId } }),
      ]);

      if (
        !service ||
        !visit ||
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

      if (hasPaidInstallment(service)) {
        return res.status(409).json({ error: "Este servico ja tem parcela paga e nao pode ser reprecificado" });
      }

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
      }, TX_OPTIONS);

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

      const [kmService, targetService, visit] = await Promise.all([
        prisma.attendanceService.findUnique({
          where: { id: serviceId },
          include: { attendance: true },
        }),
        prisma.attendanceService.findUnique({
          where: { id: targetServiceId },
          include: { installments: { include: { transaction: { select: { status: true } } } } },
        }),
        prisma.visit.findUnique({ where: { id: visitId } }),
      ]);

      if (
        !kmService ||
        !visit ||
        !kmService.isKm ||
        kmService.attendance.visitId !== visitId ||
        kmService.attendance.animalId !== animalId
      ) {
        return res.status(404).json({ error: "Quilometragem nao encontrada" });
      }
      if (kmService.value !== null) {
        return res.status(400).json({ error: "Essa quilometragem ja teve o valor preenchido" });
      }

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
      if (hasPaidInstallment(targetService)) {
        return res.status(409).json({
          error: "O servico escolhido ja tem parcela paga - escolha outro servico para somar a quilometragem",
        });
      }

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
      }, TX_OPTIONS);

      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
