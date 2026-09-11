import { Router } from "express";
import { prisma } from "../db";
import { clientCreateSchema, clientUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";

export const clientsRouter = Router();

clientsRouter.get("/", async (_req, res, next) => {
  try {
    const clients = await prisma.client.findMany({ orderBy: { name: "asc" } });
    res.json(clients);
  } catch (err) {
    next(err);
  }
});

clientsRouter.get("/:id", async (req, res, next) => {
  try {
    const client = await prisma.client.findUnique({ where: { id: req.params.id } });
    if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });
    res.json(client);
  } catch (err) {
    next(err);
  }
});

clientsRouter.post("/", validateBody(clientCreateSchema), async (req, res, next) => {
  try {
    const client = await prisma.client.create({ data: req.body });
    res.status(201).json(client);
  } catch (err) {
    next(err);
  }
});

clientsRouter.put("/:id", validateBody(clientUpdateSchema), async (req, res, next) => {
  try {
    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(client);
  } catch (err) {
    next(err);
  }
});

// So ADMIN exclui - VETERINARIO pode cadastrar/editar cliente no dia a dia,
// mas excluir e irreversivel (perde visitas, animais, financeiro ligados).
clientsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.client.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
