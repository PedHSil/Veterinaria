import { Router } from "express";
import { prisma } from "../db";
import {
  inventoryItemCreateSchema,
  inventoryItemUpdateSchema,
  inventoryPurchaseCreateSchema,
} from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { canSeeValues, hideInventoryPrices } from "../lib/hideValues";

export const inventoryRouter = Router();

// Leitura (lista e detalhe de item) liberada pra ADMIN e VETERINARIO: a tela
// de atendimento precisa da lista pra lancar insumos do estoque - antes a
// rota inteira era so ADMIN e o veterinario recebia 403, ficando so com a
// opcao de insumo "avulso". Escrita e historico de compras continuam so ADMIN.
const adminOnly = requireRole("ADMIN");

inventoryRouter.get("/", async (req, res, next) => {
  try {
    const items = await prisma.inventoryItem.findMany({ orderBy: { name: "asc" } });
    res.json(canSeeValues(req) ? items : items.map(hideInventoryPrices));
  } catch (err) {
    next(err);
  }
});

inventoryRouter.get("/:id", async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: "Item nao encontrado" });
    res.json(canSeeValues(req) ? item : hideInventoryPrices(item));
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post("/", adminOnly, validateBody(inventoryItemCreateSchema), async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.create({ data: req.body });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.put("/:id", adminOnly, validateBody(inventoryItemUpdateSchema), async (req, res, next) => {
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

inventoryRouter.delete("/:id", adminOnly, async (req, res, next) => {
  try {
    await prisma.inventoryItem.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ---- Compras deste item (Estoque + Compras fundidos - "compra vira uma
// acao dentro do item", ver navItems.tsx). Cada compra continua gravada nos
// mesmos models Purchase/PurchaseItem (historico), mas sem a tela/pedido
// separado de antes: aqui e sempre 1 fornecedor + 1 item + status RECEBIDA,
// que ja entra direto no estoque - ver POST abaixo. ----

inventoryRouter.get("/:id/purchases", adminOnly, async (req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({
      where: { items: { some: { inventoryItemId: req.params.id } } },
      include: { items: { where: { inventoryItemId: req.params.id } } },
      orderBy: { date: "desc" },
    });
    res.json(purchases);
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post(
  "/:id/purchases",
  adminOnly,
  validateBody(inventoryPurchaseCreateSchema),
  async (req, res, next) => {
    try {
      const { supplier, date, quantity, unitPrice, notes } = req.body as {
        supplier: string;
        date: string;
        quantity: number;
        unitPrice: string;
        notes: string;
      };

      const item = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
      if (!item) return res.status(404).json({ error: "Item nao encontrado" });

      const result = await prisma.$transaction(async (tx) => {
        const purchase = await tx.purchase.create({
          data: {
            supplier,
            date,
            notes: notes ?? "",
            status: "RECEBIDA",
            items: { create: [{ inventoryItemId: req.params.id, quantity, unitPrice }] },
          },
          include: { items: true },
        });

        // Entra direto no estoque - sem status pendente (ver comentario
        // acima) - e atualiza o custo do item pro valor pago agora, mesmo
        // criterio ja usado no ajuste manual de quantidade desta tela.
        const updatedItem = await tx.inventoryItem.update({
          where: { id: req.params.id },
          data: {
            quantity: { increment: quantity },
            purchasePrice: unitPrice,
          },
        });

        return { purchase, item: updatedItem };
      });

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);
