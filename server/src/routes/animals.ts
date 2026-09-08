import { Router } from "express";
import { prisma } from "../db";
import { animalCreateSchema, animalUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

export const animalsRouter = Router();

animalsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const animals = await prisma.animal.findMany({
      where: clientId ? { clientId: String(clientId) } : undefined,
      orderBy: { name: "asc" },
    });
    res.json(animals);
  } catch (err) {
    next(err);
  }
});

animalsRouter.get("/:id", async (req, res, next) => {
  try {
    const animal = await prisma.animal.findUnique({ where: { id: req.params.id } });
    if (!animal) return res.status(404).json({ error: "Animal nao encontrado" });
    res.json(animal);
  } catch (err) {
    next(err);
  }
});

animalsRouter.post("/", validateBody(animalCreateSchema), async (req, res, next) => {
  try {
    const animal = await prisma.animal.create({ data: req.body });
    res.status(201).json(animal);
  } catch (err) {
    next(err);
  }
});

animalsRouter.put("/:id", validateBody(animalUpdateSchema), async (req, res, next) => {
  try {
    const animal = await prisma.animal.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(animal);
  } catch (err) {
    next(err);
  }
});

animalsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.animal.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
