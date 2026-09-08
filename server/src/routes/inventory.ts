import { Router } from "express";
import { prisma } from "../db";
import { inventoryItemCreateSchema, inventoryItemUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

export const inventoryRouter = Router();

inventoryRouter.get("/", async (_req, res, next) => {
  try {
    const items = await prisma.inventoryItem.findMany({ orderBy: { name: "asc" } });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.get("/:id", async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: "Item nao encontrado" });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post("/", validateBody(inventoryItemCreateSchema), async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.create({ data: req.body });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.put("/:id", validateBody(inventoryItemUpdateSchema), async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.inventoryItem.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
