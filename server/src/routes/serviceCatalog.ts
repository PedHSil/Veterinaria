import { Router } from "express";
import { prisma } from "../db";
import { serviceCatalogCreateSchema, serviceCatalogUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { canSeeValues, hideCatalogPrice } from "../lib/hideValues";

export const serviceCatalogRouter = Router();

// Leitura liberada pra ADMIN e VETERINARIO (usada em VisitDetails.tsx na
// hora de adicionar um servico de atendimento - ver GET abaixo). Escrita
// (criar/editar/excluir) so ADMIN - ver app.ts.
serviceCatalogRouter.get("/", async (req, res, next) => {
  try {
    const { onlyActive } = req.query;
    const items = await prisma.serviceCatalog.findMany({
      where: onlyActive === "true" ? { active: true } : undefined,
      orderBy: { name: "asc" },
    });
    res.json(canSeeValues(req) ? items : items.map(hideCatalogPrice));
  } catch (err) {
    next(err);
  }
});

serviceCatalogRouter.get("/:id", async (req, res, next) => {
  try {
    const item = await prisma.serviceCatalog.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: "Servico nao encontrado no catalogo" });
    res.json(canSeeValues(req) ? item : hideCatalogPrice(item));
  } catch (err) {
    next(err);
  }
});

serviceCatalogRouter.post(
  "/",
  requireRole("ADMIN"),
  validateBody(serviceCatalogCreateSchema),
  async (req, res, next) => {
    try {
      const item = await prisma.serviceCatalog.create({ data: req.body });
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  },
);

serviceCatalogRouter.put(
  "/:id",
  requireRole("ADMIN"),
  validateBody(serviceCatalogUpdateSchema),
  async (req, res, next) => {
    try {
      const item = await prisma.serviceCatalog.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json(item);
    } catch (err) {
      next(err);
    }
  },
);

serviceCatalogRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    // Nao apaga de verdade se ja tiver sido usado em algum atendimento
    // (catalogId com onDelete SetNull no schema) - so desativa, pra sumir
    // das opcoes novas sem perder o historico do que ja foi usado.
    const usedCount = await prisma.attendanceService.count({ where: { catalogId: req.params.id } });
    if (usedCount > 0) {
      const item = await prisma.serviceCatalog.update({
        where: { id: req.params.id },
        data: { active: false },
      });
      return res.json(item);
    }

    await prisma.serviceCatalog.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
