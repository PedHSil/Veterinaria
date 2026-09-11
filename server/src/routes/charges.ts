import { Router } from "express";
import { prisma } from "../db";
import { chargeCreateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

export const chargesRouter = Router();

// Cobranca avulsa (ex: "Acompanhamento no Campeonato Paulista"): tem um
// valor por animal (ChargeItem) e pode ser parcelada - o valor total (soma
// dos itens) e dividido em N parcelas mensais, cada uma virando uma
// Transaction normal no Financeiro (origin COBRANCA_AVULSA).

function addMonths(dateIso: string, months: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month - 1) + months, day));
  return date.toISOString().slice(0, 10);
}

/** Divide um valor total em N parcelas com 2 casas decimais, ajustando a
 * ultima parcela para que a soma bata exatamente com o total (evita perder
 * ou sobrar centavos por causa de arredondamento). */
function splitIntoInstallments(totalCents: number, count: number): number[] {
  const base = Math.floor(totalCents / count);
  const amounts = new Array(count).fill(base);
  amounts[count - 1] += totalCents - base * count;
  return amounts;
}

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

    // Trabalha em centavos pra evitar erro de arredondamento de ponto flutuante.
    const totalCents = items.reduce((total, item) => total + Math.round(Number(item.value) * 100), 0);
    const installmentCentsList = splitIntoInstallments(totalCents, installmentsCount);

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

      for (let index = 0; index < installmentCentsList.length; index += 1) {
        const number = index + 1;
        const amount = (installmentCentsList[index] / 100).toFixed(2);
        const dueDate = addMonths(firstDueDate, index);

        const transaction = await tx.transaction.create({
          data: {
            type: "RECEITA",
            description: `${title} - Parcela ${number}/${installmentsCount}`,
            amount,
            dueDate,
            clientId,
            notes: "Gerado automaticamente a partir de uma cobranca avulsa.",
            origin: "COBRANCA_AVULSA",
          },
        });

        await tx.chargeInstallment.create({
          data: {
            chargeId: created.id,
            number,
            dueDate,
            amount,
            transactionId: transaction.id,
          },
        });
      }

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
      include: { installments: true },
    });
    if (!charge) return res.status(404).json({ error: "Cobranca nao encontrada" });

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
