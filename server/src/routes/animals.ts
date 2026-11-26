import { Router } from "express";
import { prisma } from "../db";
import { animalCreateSchema, animalUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";

export const animalsRouter = Router();

/**
 * Um animal pode ter mais de um dono (Client) - por isso a relacao e
 * muitos-para-muitos (`owners`). O front-end trabalha com uma lista simples
 * de ids (`ownerIds`), entao toda resposta aqui traduz `owners` para
 * `ownerIds`.
 *
 * OTIMIZACAO: antes o include era `owners: true`, que trazia o objeto Client
 * COMPLETO de cada dono (nome, endereco, documento, notes...) so pra jogar
 * tudo fora e ficar com o id. Numa lista de varios animais com 1-2 donos
 * cada, isso e o cadastro inteiro de clientes trafegando repetido dentro da
 * resposta de animais. Com `select: { id: true }` o banco le so a coluna que
 * importa e a resposta encolhe.
 */
const OWNER_IDS_SELECT = { owners: { select: { id: true } } } as const;

function toAnimalResponse<T extends { owners: { id: string }[] }>(animal: T) {
  const { owners, ...rest } = animal;
  return { ...rest, ownerIds: owners.map((owner) => owner.id) };
}

animalsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const animals = await prisma.animal.findMany({
      where: clientId ? { owners: { some: { id: String(clientId) } } } : undefined,
      include: OWNER_IDS_SELECT,
      orderBy: { name: "asc" },
    });
    res.json(animals.map(toAnimalResponse));
  } catch (err) {
    next(err);
  }
});

animalsRouter.get("/:id", async (req, res, next) => {
  try {
    const animal = await prisma.animal.findUnique({
      where: { id: req.params.id },
      include: OWNER_IDS_SELECT,
    });
    if (!animal) return res.status(404).json({ error: "Animal nao encontrado" });
    res.json(toAnimalResponse(animal));
  } catch (err) {
    next(err);
  }
});

animalsRouter.post("/", validateBody(animalCreateSchema), async (req, res, next) => {
  try {
    const { ownerIds, ...rest } = req.body;
    const animal = await prisma.animal.create({
      data: {
        ...rest,
        owners: { connect: ownerIds.map((id: string) => ({ id })) },
      },
      include: OWNER_IDS_SELECT,
    });
    res.status(201).json(toAnimalResponse(animal));
  } catch (err) {
    next(err);
  }
});

animalsRouter.put("/:id", validateBody(animalUpdateSchema), async (req, res, next) => {
  try {
    const { ownerIds, ...rest } = req.body;
    const animal = await prisma.animal.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(ownerIds ? { owners: { set: ownerIds.map((id: string) => ({ id })) } } : {}),
      },
      include: OWNER_IDS_SELECT,
    });
    res.json(toAnimalResponse(animal));
  } catch (err) {
    next(err);
  }
});

// So ADMIN exclui - VETERINARIO pode cadastrar/editar animal no dia a dia,
// mas excluir e irreversivel (perde visitas, receitas e exames ligados).
//
// Um animal que aparece numa cobranca avulsa nao pode ser excluido: o cascade
// apagaria o item da cobranca, mas as parcelas ja geradas continuariam com o
// valor antigo (a fatura somaria um animal que nao existe mais).
animalsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    const chargeItems = await prisma.chargeItem.count({ where: { animalId: req.params.id } });
    if (chargeItems > 0) {
      return res.status(409).json({
        error: "Este animal faz parte de uma cobranca avulsa e nao pode ser excluido. Inative o animal.",
      });
    }
    await prisma.animal.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
