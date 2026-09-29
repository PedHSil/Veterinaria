import { Router } from "express";
import { prisma } from "../db";
import { transactionCreateSchema, transactionUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { generateFinancialPeriodPdf } from "../pdf/financialPeriodPdf";
import { getClinicSettings } from "../lib/clinicSettings";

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

    if (!from || !to || typeof from !== "string" || typeof to !== "string") {
      return res.status(400).json({ error: "Informe o período (from e to)" });
    }
    if (clientId !== undefined && typeof clientId !== "string") {
      return res.status(400).json({ error: "clientId invalido" });
    }

    const [transactions, clinicSettings, client] = await Promise.all([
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
          chargeInstallment: { include: { charge: true } },
          attendanceServiceInstallment: { include: { service: true } },
        },
        orderBy: { dueDate: "asc" },
      }),
      getClinicSettings(),
      clientId ? prisma.client.findUnique({ where: { id: clientId } }) : Promise.resolve(null),
    ]);

    if (clientId && !client) return res.status(404).json({ error: "Cliente nao encontrado" });

    const safeName = client
      ? client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
      : null;
    const filename = safeName
      ? `extrato-financeiro-${safeName}-${from}-a-${to}.pdf`
      : `extrato-financeiro-${from}-a-${to}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const doc = generateFinancialPeriodPdf({ from, to, transactions, clinicSettings, client });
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
            name: supply.inventoryItem?.name ?? "Insumo",
            unit: supply.inventoryItem?.unit ?? "un",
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
    const transaction = await prisma.transaction.create({
      data: { ...rest, clientId: clientId || null },
    });
    res.status(201).json(transaction);
  } catch (err) {
    next(err);
  }
});

transactionsRouter.put("/:id", validateBody(transactionUpdateSchema), async (req, res, next) => {
  try {
    const { clientId, ...rest } = req.body;
    const transaction = await prisma.transaction.update({
      where: { id: req.params.id },
      data: { ...rest, ...(clientId !== undefined ? { clientId: clientId || null } : {}) },
    });
    res.json(transaction);
  } catch (err) {
    next(err);
  }
});

transactionsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.transaction.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
