import { Router } from "express";
import { prisma } from "../db";
import { transactionCreateSchema, transactionUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

export const transactionsRouter = Router();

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

transactionsRouter.get("/:id", async (req, res, next) => {
  try {
    const transaction = await prisma.transaction.findUnique({ where: { id: req.params.id } });
    if (!transaction) return res.status(404).json({ error: "Lancamento nao encontrado" });
    res.json(transaction);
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
