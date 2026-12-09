import { randomUUID } from "node:crypto";
import { Router } from "express";
import { prisma } from "../db";
import { chargeCreateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { addMonths, splitIntoInstallments } from "../utils/installments";
import { applyClosing, getBillingStart, joinNotes } from "../lib/billing";

export const chargesRouter = Router();

// Cobranca avulsa (ex: "Acompanhamento no Campeonato Paulista"): tem um
// valor por animal (ChargeItem) e pode ser parcelada - o valor total (soma
// dos itens) e dividido em N parcelas mensais, cada uma virando uma
// Transaction normal no Financeiro (origin COBRANCA_AVULSA).

chargesRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const charges = await prisma.charge.findMany({
      where: clientId ? { clientId: String(clientId) } : undefined,
      include: { items: true, installments: { include: { transaction: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(charges);
  } catch (err) {
    next(err);
  }
});

chargesRouter.get("/:id", async (req, res, next) => {
  try {
    const charge = await prisma.charge.findUnique({
      where: { id: req.params.id },
      include: { items: true, installments: { include: { transaction: true } } },
    });
    if (!charge) return res.status(404).json({ error: "Cobranca nao encontrada" });
    res.json(charge);
  } catch (err) {
    next(err);
  }
});

chargesRouter.post("/", validateBody(chargeCreateSchema), async (req, res, next) => {
  try {
    const { title, clientId, notes, installmentsCount, firstDueDate, items } = req.body as {
      title: string;
      clientId: string;
      notes: string;
      installmentsCount: number;
      firstDueDate: string;
      items: { animalId: string; value: string }[];
    };

    // Cada animal da cobranca precisa ser do cliente cobrado - antes qualquer
    // animalId era aceito, entao uma cobranca podia listar o cavalo de outro
    // cliente na fatura. Ids repetidos tambem sao barrados aqui (antes viravam
    // um erro de chave duplicada no banco).
    const animalIds = items.map((item) => item.animalId);
    if (new Set(animalIds).size !== animalIds.length) {
      return res.status(400).json({ error: "O mesmo animal aparece mais de uma vez na cobranca" });
    }
    const ownedCount = await prisma.animal.count({
      where: { id: { in: animalIds }, owners: { some: { id: clientId } } },
    });
    if (ownedCount !== animalIds.length) {
      return res.status(400).json({ error: "Todos os animais da cobranca precisam pertencer ao cliente selecionado" });
    }

    // Trabalha em centavos pra evitar erro de arredondamento de ponto flutuante.
    const totalCents = items.reduce((total, item) => total + Math.round(Number(item.value) * 100), 0);
    const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

    // Parcela com vencimento em mes ja fechado vai pra proxima cobranca.
    const billingStart = await getBillingStart(prisma, clientId);

    const charge = await prisma.$transaction(async (tx) => {
      const created = await tx.charge.create({
        data: {
          title,
          clientId,
          notes,
          installmentsCount,
          firstDueDate,
          items: {
            create: items.map((item) => ({
              animalId: item.animalId,
              value: Number(item.value).toFixed(2),
            })),
          },
        },
      });

      // OTIMIZACAO: antes esse trecho era um laco com dois `await` por
      // parcela - uma cobranca em 12x custava 24 idas sequenciais ao banco,
      // todas dentro de uma transacao aberta. Gerando o id da transaction
      // antes, conseguimos ligar parcela <-> transacao sem esperar o retorno
      // de cada insert, e os dois `createMany` fecham tudo em 2 idas.
      const rows = installmentCentsList.map((cents, index) => {
        const closing = applyClosing(addMonths(firstDueDate, index), billingStart);
        return {
          transactionId: randomUUID(),
          number: index + 1,
          amount: (cents / 100).toFixed(2),
          dueDate: closing.dueDate,
          closingNote: closing.note,
        };
      });

      await tx.transaction.createMany({
        data: rows.map((row) => ({
          id: row.transactionId,
          type: "RECEITA" as const,
          description: `${title} - Parcela ${row.number}/${installmentsCount}`,
          amount: row.amount,
          dueDate: row.dueDate,
          clientId,
          notes: joinNotes("Gerado automaticamente a partir de uma cobranca avulsa.", row.closingNote),
          origin: "COBRANCA_AVULSA" as const,
        })),
      });

      await tx.chargeInstallment.createMany({
        data: rows.map((row) => ({
          chargeId: created.id,
          number: row.number,
          dueDate: row.dueDate,
          amount: row.amount,
          transactionId: row.transactionId,
        })),
      });

      return tx.charge.findUniqueOrThrow({
        where: { id: created.id },
        include: { items: true, installments: { include: { transaction: true } } },
      });
    });

    res.status(201).json(charge);
  } catch (err) {
    next(err);
  }
});

chargesRouter.delete("/:id", async (req, res, next) => {
  try {
    const charge = await prisma.charge.findUnique({
      where: { id: req.params.id },
      include: { installments: { include: { transaction: { select: { status: true } } } } },
    });
    if (!charge) return res.status(404).json({ error: "Cobranca nao encontrada" });

    // Excluir a cobranca apaga os lancamentos dela - inclusive o registro de
    // uma parcela que o cliente ja pagou. Isso nao pode acontecer sem querer.
    if (charge.installments.some((installment) => installment.transaction?.status === "PAGO")) {
      return res.status(409).json({
        error: "Esta cobranca tem parcela ja paga e nao pode ser excluida.",
      });
    }

    await prisma.$transaction(async (tx) => {
      const transactionIds = charge.installments
        .map((installment) => installment.transactionId)
        .filter((id): id is string => Boolean(id));

      if (transactionIds.length > 0) {
        await tx.transaction.deleteMany({ where: { id: { in: transactionIds } } });
      }

      // Cascata do schema remove ChargeItem e ChargeInstallment junto.
      await tx.charge.delete({ where: { id: charge.id } });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
