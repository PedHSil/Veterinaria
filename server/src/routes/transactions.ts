import { Router } from "express";
import { prisma } from "../db";
import { transactionCreateSchema, transactionPaySchema, transactionUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { generateFinancialPeriodPdf } from "../pdf/financialPeriodPdf";
import { getClinicSettings } from "../lib/clinicSettings";
import { contentDisposition, slugify } from "../lib/filename";
import { applyClosing, getBillingStart, joinNotes } from "../lib/billing";
import { HttpError } from "../lib/httpError";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const transactionsRouter = Router();

// ---- Extrato financeiro em PDF, por periodo e (opcionalmente) por cliente
// (so ADMIN - toda essa rota ja exige ADMIN via app.ts) ----
// Fica antes de "/:id" pra "/report/pdf" nao ser confundido com um id.
// Traz tudo que entrou no Financeiro no intervalo (atendimentos, insumos,
// cobrancas avulsas, mensalidades e lancamentos manuais) - decisao do
// cliente de trazer o extrato completo, nao so atendimentos/insumos, ja que
// os valores saíram do PDF de atendimento (ver src/pdf/visitPdf.ts).
//
// clientId e opcional: sem ele, traz todos os clientes (visao geral da
// clinica no periodo); com ele, filtra so os lancamentos daquele cliente -
// o pedido original era justamente poder fechar o financeiro de um cliente
// especifico num periodo, nao so um extrato geral.
transactionsRouter.get("/report/pdf", async (req, res, next) => {
  try {
    const { from, to, clientId } = req.query;

    if (typeof from !== "string" || typeof to !== "string" || !ISO_DATE.test(from) || !ISO_DATE.test(to)) {
      return res.status(400).json({ error: "Informe o período (from e to, no formato AAAA-MM-DD)" });
    }
    if (from > to) {
      return res.status(400).json({ error: "A data inicial do período é depois da final" });
    }
    if (clientId !== undefined && typeof clientId !== "string") {
      return res.status(400).json({ error: "clientId invalido" });
    }

    const [rawTransactions, clinicSettings, client] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          dueDate: { gte: from, lte: to },
          ...(clientId ? { clientId } : {}),
        },
        include: {
          client: true,
          // Pra poder mostrar "Parcela X/Y" na fatura (ver getParcelaLabel
          // em src/pdf/financialPeriodPdf.ts) quando o lancamento e parcela
          // de uma cobranca avulsa ou de um servico de atendimento parcelado.
          chargeInstallment: { include: { charge: { include: { items: { include: { animal: true } } } } } },
          attendanceServiceInstallment: { include: { service: true } },
          // Nome do cavalo em cada linha da fatura (pedido da clinica): o
          // atendimento e de um animal so, e os insumos listados por item.
          visitAttendance: {
            select: {
              animalId: true,
              supplies: { include: { inventoryItem: { select: { name: true, unit: true } } } },
            },
          },
          animal: { select: { name: true } },
        },
        orderBy: { dueDate: "asc" },
      }),
      getClinicSettings(),
      clientId ? prisma.client.findUnique({ where: { id: clientId } }) : Promise.resolve(null),
    ]);

    if (clientId && !client) return res.status(404).json({ error: "Cliente nao encontrado" });

    // Fatura de um cliente: o custo interno dos insumos (DESPESA/INSUMOS) nao
    // e cobrado do cliente - quem cobra e o lancamento RECEITA/INSUMOS (valor
    // de venda) do mesmo atendimento. Atendimentos antigos (antes da
    // cobranca a preco de venda) so tem a DESPESA - essa continua entrando,
    // senao o insumo deixaria de ser cobrado.
    const attendancesWithSupplyCharge = new Set(
      rawTransactions
        .filter((t) => t.origin === "INSUMOS" && t.type === "RECEITA" && t.visitAttendanceId)
        .map((t) => t.visitAttendanceId as string),
    );
    const transactions = client
      ? rawTransactions.filter(
          (t) =>
            !(
              t.origin === "INSUMOS" &&
              t.type === "DESPESA" &&
              t.visitAttendanceId &&
              attendancesWithSupplyCharge.has(t.visitAttendanceId)
            ),
        )
      : rawTransactions;

    const attendanceAnimalIds = [
      ...new Set(transactions.map((t) => t.visitAttendance?.animalId).filter((id): id is string => Boolean(id))),
    ];
    const attendanceAnimals = attendanceAnimalIds.length
      ? await prisma.animal.findMany({ where: { id: { in: attendanceAnimalIds } }, select: { id: true, name: true } })
      : [];
    const animalNameById = new Map(attendanceAnimals.map((animal) => [animal.id, animal.name]));

    const rows = transactions.map((t) => {
      const chargeAnimals = t.chargeInstallment?.charge.items.map((item) => item.animal.name) ?? [];
      const animalNames = t.visitAttendance?.animalId
        ? [animalNameById.get(t.visitAttendance.animalId) ?? ""]
        : t.animal
          ? [t.animal.name]
          : chargeAnimals;
      const supplyItems =
        t.origin === "INSUMOS"
          ? (t.visitAttendance?.supplies ?? []).map((supply) => {
              const name = supply.inventoryItem?.name ?? supply.customName ?? "Insumo";
              const unit = supply.inventoryItem?.unit ?? (supply.customUnit || "un");
              return `${name} (${Number(supply.quantity).toLocaleString("pt-BR")} ${unit})`;
            })
          : [];
      return { ...t, animalNames: animalNames.filter(Boolean), supplyItems };
    });

    // Fechamento por cliente: ao gerar a fatura de um cliente com close=1, o
    // periodo ate `to` fica fechado - lancamento retroativo criado depois com
    // vencimento ate essa data vai pra proxima fatura (ver lib/billing.ts).
    if (client && req.query.close === "1" && (!client.closedThrough || client.closedThrough < to)) {
      await prisma.client.update({ where: { id: client.id }, data: { closedThrough: to } });
    }

    const safeName = client ? slugify(client.name) : null;
    const filename = safeName
      ? `extrato-financeiro-${safeName}-${from}-a-${to}.pdf`
      : `extrato-financeiro-${from}-a-${to}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", contentDisposition(filename));

    const doc = generateFinancialPeriodPdf({ from, to, transactions: rows, clinicSettings, client });
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

transactionsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const transactions = await prisma.transaction.findMany({
      where: clientId ? { clientId: String(clientId) } : undefined,
      orderBy: { dueDate: "desc" },
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
});

// Busca o detalhe de uma transacao. Quando ela foi gerada automaticamente a
// partir de um atendimento (origin ATENDIMENTO/INSUMOS) ou de uma cobranca
// avulsa (origin COBRANCA_AVULSA), a resposta vem com o contexto completo
// (visita/animal/servicos/insumos, ou cobranca/parcela/itens) pra tela de
// detalhe mostrar mais do que so descricao + valor.
transactionsRouter.get("/:id", async (req, res, next) => {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: req.params.id },
      include: {
        chargeInstallment: { include: { charge: { include: { items: { include: { animal: true } } } } } },
      },
    });
    if (!transaction) return res.status(404).json({ error: "Lancamento nao encontrado" });

    let attendanceContext = null;

    if (transaction.visitAttendanceId) {
      const attendance = await prisma.visitAttendance.findUnique({
        where: { id: transaction.visitAttendanceId },
        include: {
          services: { include: { installments: true } },
          supplies: { include: { inventoryItem: true } },
          visit: true,
        },
      });

      if (attendance) {
        // VisitAttendance.animalId nao tem @relation de verdade (ver
        // comentario no schema), entao o animal e buscado a parte.
        const animal = await prisma.animal.findUnique({ where: { id: attendance.animalId } });

        // Se essa transacao e a parcela de um servico parcelado, acha o
        // numero dela pra mostrar "Parcela X de Y" igual ao card de
        // cobranca avulsa (chargeContext abaixo).
        let installmentNumber: number | null = null;
        let installmentsCount: number | null = null;
        for (const service of attendance.services) {
          const installment = service.installments.find(
            (item) => item.transactionId === transaction.id,
          );
          if (installment) {
            installmentNumber = installment.number;
            installmentsCount = service.installmentsCount;
            break;
          }
        }

        attendanceContext = {
          visitId: attendance.visit.id,
          visitDate: attendance.visit.date,
          visitTime: attendance.visit.time,
          visitType: attendance.visit.type,
          animalId: attendance.animalId,
          animalName: animal?.name ?? "Animal removido",
          complaint: attendance.complaint,
          diagnosis: attendance.diagnosis,
          procedures: attendance.procedures,
          recommendations: attendance.recommendations,
          observations: attendance.observations,
          services: attendance.services.map((service) => ({
            id: service.id,
            description: service.description,
            value: service.value,
            installmentsCount: service.installmentsCount,
          })),
          supplies: attendance.supplies.map((supply) => ({
            id: supply.id,
            name: supply.inventoryItem?.name ?? supply.customName ?? "Insumo",
            unit: supply.inventoryItem?.unit ?? (supply.customUnit || "un"),
            quantity: supply.quantity,
            unitCost: supply.unitCost,
          })),
          installmentNumber,
          installmentsCount,
        };
      }
    }

    let chargeContext = null;

    if (transaction.chargeInstallment) {
      const { charge, number } = transaction.chargeInstallment;

      chargeContext = {
        chargeId: charge.id,
        title: charge.title,
        notes: charge.notes,
        installmentNumber: number,
        installmentsCount: charge.installmentsCount,
        items: charge.items.map((item) => ({
          animalId: item.animalId,
          animalName: item.animal?.name ?? "Animal removido",
          value: item.value,
        })),
      };
    }

    res.json({ ...transaction, chargeInstallment: undefined, attendanceContext, chargeContext });
  } catch (err) {
    next(err);
  }
});

transactionsRouter.post("/", validateBody(transactionCreateSchema), async (req, res, next) => {
  try {
    const { clientId, ...rest } = req.body;
    // Lancamento retroativo (vencimento num mes ja fechado) vai pro primeiro
    // mes aberto, com a data original anotada - ver lib/billing.ts.
    const closing = applyClosing(rest.dueDate, await getBillingStart(prisma, clientId));
    const transaction = await prisma.transaction.create({
      data: { ...rest, dueDate: closing.dueDate, notes: joinNotes(rest.notes ?? "", closing.note), clientId: clientId || null },
    });
    res.status(201).json(transaction);
  } catch (err) {
    next(err);
  }
});

/**
 * Lancamentos gerados automaticamente (parcela de cobranca avulsa, parcela de
 * servico de atendimento, despesa de insumos) tem um "espelho" em outra
 * tabela - ChargeInstallment/AttendanceServiceInstallment guardam o mesmo
 * valor e vencimento, e o PDF/fatura usa os dois. Antes, editar o valor ou
 * excluir um desses lancamentos direto no Financeiro deixava o espelho
 * dessincronizado (parcela apontando pra transacao que nao existe mais, ou
 * com valor diferente do lancamento). Agora:
 *   - status, descricao, observacoes e vencimento continuam editaveis (o
 *     vencimento e copiado pra parcela junto);
 *   - valor, tipo e cliente so mudam pela origem (a cobranca ou o atendimento);
 *   - excluir so pela origem.
 */
async function loadLinkedInfo(id: string) {
  return prisma.transaction.findUnique({
    where: { id },
    select: {
      id: true,
      origin: true,
      amount: true,
      type: true,
      clientId: true,
      chargeInstallment: { select: { id: true } },
      attendanceServiceInstallment: { select: { id: true } },
    },
  });
}

function isLinked(transaction: NonNullable<Awaited<ReturnType<typeof loadLinkedInfo>>>) {
  return Boolean(
    transaction.chargeInstallment || transaction.attendanceServiceInstallment || transaction.origin === "INSUMOS",
  );
}

transactionsRouter.put("/:id", validateBody(transactionUpdateSchema), async (req, res, next) => {
  try {
    const { clientId, ...rest } = req.body as {
      clientId?: string | null;
      amount?: string;
      type?: "RECEITA" | "DESPESA";
      dueDate?: string;
      description?: string;
      notes?: string;
      status?: "PENDENTE" | "PAGO" | "ATRASADO";
    };

    const current = await loadLinkedInfo(req.params.id);
    if (!current) return res.status(404).json({ error: "Lancamento nao encontrado" });

    if (isLinked(current)) {
      const amountChanged = rest.amount !== undefined && Number(rest.amount) !== Number(current.amount);
      const typeChanged = rest.type !== undefined && rest.type !== current.type;
      const clientChanged = clientId !== undefined && (clientId || null) !== current.clientId;
      if (amountChanged || typeChanged || clientChanged) {
        return res.status(409).json({
          error:
            "Este lancamento foi gerado automaticamente (atendimento ou cobranca). Altere o valor, o tipo ou o cliente pela origem dele.",
        });
      }
    }

    const transaction = await prisma.$transaction(async (tx) => {
      const updated = await tx.transaction.update({
        where: { id: req.params.id },
        data: { ...rest, ...(clientId !== undefined ? { clientId: clientId || null } : {}) },
      });

      if (rest.dueDate !== undefined) {
        if (current.chargeInstallment) {
          await tx.chargeInstallment.update({
            where: { id: current.chargeInstallment.id },
            data: { dueDate: rest.dueDate },
          });
        }
        if (current.attendanceServiceInstallment) {
          await tx.attendanceServiceInstallment.update({
            where: { id: current.attendanceServiceInstallment.id },
            data: { dueDate: rest.dueDate },
          });
        }
      }

      return updated;
    });
    res.json(transaction);
  } catch (err) {
    next(err);
  }
});

/**
 * Baixa de pagamento: data, forma e valor recebido.
 *
 * - Valor recebido >= valor do lancamento: vira PAGO com data e forma.
 * - Valor menor (pagamento parcial): este lancamento passa a valer o que foi
 *   pago (PAGO) e um NOVO lancamento PENDENTE e criado com o saldo restante,
 *   pro mesmo cliente - assim o extrato mostra o que entrou e o que falta.
 *   Quando o lancamento e parcela de cobranca/atendimento, o valor da parcela
 *   espelhada acompanha.
 */
transactionsRouter.post("/:id/pay", validateBody(transactionPaySchema), async (req, res, next) => {
  try {
    const { paidAt, paymentMethod, amount } = req.body as { paidAt: string; paymentMethod: string; amount?: string };

    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.transaction.findUnique({
        where: { id: req.params.id },
        include: { chargeInstallment: { select: { id: true } }, attendanceServiceInstallment: { select: { id: true } } },
      });
      if (!current) throw new HttpError(404, "Lancamento nao encontrado");
      if (current.status === "PAGO") throw new HttpError(409, "Este lancamento ja esta pago");

      const totalCents = Math.round(Number(current.amount) * 100);
      const paidCents = Math.min(amount !== undefined ? Math.round(Number(amount) * 100) : totalCents, totalCents);
      if (!(paidCents > 0)) throw new HttpError(400, "Informe o valor recebido");

      const remainderCents = totalCents - paidCents;
      const paidAmount = (paidCents / 100).toFixed(2);
      const brl = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

      const updated = await tx.transaction.update({
        where: { id: current.id },
        data: {
          status: "PAGO",
          paidAt,
          paymentMethod,
          amount: paidAmount,
          ...(remainderCents > 0
            ? { notes: joinNotes(current.notes, `Pagamento parcial: R$ ${brl(paidCents)} de R$ ${brl(totalCents)}.`) }
            : {}),
        },
      });

      let remainder = null;
      if (remainderCents > 0) {
        if (current.chargeInstallment) {
          await tx.chargeInstallment.update({ where: { id: current.chargeInstallment.id }, data: { amount: paidAmount } });
        }
        if (current.attendanceServiceInstallment) {
          await tx.attendanceServiceInstallment.update({
            where: { id: current.attendanceServiceInstallment.id },
            data: { amount: paidAmount },
          });
        }

        // Saldo vence na data original (ou no primeiro mes aberto, se o mes
        // ja foi fechado) - entra na proxima cobranca.
        const closing = applyClosing(current.dueDate, await getBillingStart(tx, current.clientId));
        remainder = await tx.transaction.create({
          data: {
            type: current.type,
            description: `Saldo restante - ${current.description}`.slice(0, 500),
            amount: (remainderCents / 100).toFixed(2),
            dueDate: closing.dueDate,
            clientId: current.clientId,
            animalId: current.animalId,
            notes: joinNotes(`Saldo de pagamento parcial (total original R$ ${brl(totalCents)}).`, closing.note),
            // Mantem a origem pra agrupar no extrato - menos INSUMOS, que o
            // atendimento recalcula sozinho (um segundo lancamento INSUMOS
            // seria confundido com o principal).
            origin: current.origin === "INSUMOS" ? null : current.origin,
            visitAttendanceId: current.origin === "INSUMOS" ? null : current.visitAttendanceId,
          },
        });
      }

      return { transaction: updated, remainder };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

transactionsRouter.delete("/:id", async (req, res, next) => {
  try {
    const current = await loadLinkedInfo(req.params.id);
    if (!current) return res.status(404).json({ error: "Lancamento nao encontrado" });

    if (isLinked(current)) {
      return res.status(409).json({
        error:
          "Este lancamento foi gerado automaticamente (atendimento ou cobranca). Exclua ou altere pela origem dele.",
      });
    }

    await prisma.transaction.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
