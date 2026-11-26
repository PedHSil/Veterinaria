import { Router } from "express";
import { prisma } from "../db";
import { clientCreateSchema, clientUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { HttpError } from "../lib/httpError";
import { restoreStock } from "../lib/stock";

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
//
// Antes era so `client.delete`: o cascade apagava visitas, atendimentos e
// cobrancas, mas os lancamentos do Financeiro ficavam la sem cliente
// (clientId vira null) - receitas "de ninguem" somando no extrato - e os
// insumos usados nos atendimentos nao voltavam pro estoque. Agora um cliente
// com historico financeiro nao pode ser excluido (a saida certa e inativar,
// que preserva o historico); sem historico, a exclusao devolve o estoque.
clientsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.$transaction(async (tx) => {
      const transactionCount = await tx.transaction.count({ where: { clientId: req.params.id } });
      if (transactionCount > 0) {
        throw new HttpError(
          409,
          "Este cliente tem lancamentos no Financeiro e nao pode ser excluido. Inative o cliente para preservar o historico.",
        );
      }

      const supplies = await tx.attendanceSupply.findMany({
        where: { attendance: { visit: { clientId: req.params.id } } },
        select: { inventoryItemId: true, quantity: true },
      });
      await restoreStock(tx, supplies);

      await tx.client.delete({ where: { id: req.params.id } });
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
