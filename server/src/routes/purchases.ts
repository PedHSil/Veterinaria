import { Router } from "express";
import { prisma } from "../db";
import { purchaseCreateSchema, purchaseUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

export const purchasesRouter = Router();

const ITEMS_INCLUDE = {
  items: {
    select: {
      inventoryItemId: true,
      quantity: true,
      unitPrice: true,
    },
  },
} as const;

purchasesRouter.get("/", async (_req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({
      include: ITEMS_INCLUDE,
      orderBy: { date: "desc" },
    });
    res.json(purchases);
  } catch (err) {
    next(err);
  }
});

purchasesRouter.get("/:id", async (req, res, next) => {
  try {
    const purchase = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: ITEMS_INCLUDE,
    });
    if (!purchase) return res.status(404).json({ error: "Compra nao encontrada" });
    res.json(purchase);
  } catch (err) {
    next(err);
  }
});

purchasesRouter.post("/", validateBody(purchaseCreateSchema), async (req, res, next) => {
  try {
    const { items, ...rest } = req.body;
    const purchase = await prisma.purchase.create({
      data: {
        ...rest,
        items: { create: items ?? [] },
      },
      include: ITEMS_INCLUDE,
    });
    res.status(201).json(purchase);
  } catch (err) {
    next(err);
  }
});

purchasesRouter.put("/:id", validateBody(purchaseUpdateSchema), async (req, res, next) => {
  try {
    const { items, ...rest } = req.body;

    await prisma.$transaction(async (tx) => {
      if (items) {
        await tx.purchaseItem.deleteMany({ where: { purchaseId: req.params.id } });
      }

      await tx.purchase.update({
        where: { id: req.params.id },
        data: {
          ...rest,
          ...(items ? { items: { create: items } } : {}),
        },
      });
    });

    const purchase = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: ITEMS_INCLUDE,
    });
    res.json(purchase);
  } catch (err) {
    next(err);
  }
});

purchasesRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.purchase.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
