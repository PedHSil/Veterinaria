import { Router } from "express";
import { prisma } from "../db";
import { prescriptionCreateSchema, prescriptionUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";

export const prescriptionsRouter = Router();

const MEDICATION_SELECT = {
  name: true,
  dosage: true,
  frequency: true,
  duration: true,
  instructions: true,
} as const;

prescriptionsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId, animalId, visitId } = req.query;
    const prescriptions = await prisma.prescription.findMany({
      where: {
        ...(clientId ? { clientId: String(clientId) } : {}),
        ...(animalId ? { animalId: String(animalId) } : {}),
        ...(visitId ? { visitId: String(visitId) } : {}),
      },
      include: { medications: { select: MEDICATION_SELECT } },
      orderBy: { date: "desc" },
    });
    res.json(prescriptions);
  } catch (err) {
    next(err);
  }
});

prescriptionsRouter.get("/:id", async (req, res, next) => {
  try {
    const prescription = await prisma.prescription.findUnique({
      where: { id: req.params.id },
      include: { medications: { select: MEDICATION_SELECT } },
    });
    if (!prescription) return res.status(404).json({ error: "Receita nao encontrada" });
    res.json(prescription);
  } catch (err) {
    next(err);
  }
});

prescriptionsRouter.post("/", validateBody(prescriptionCreateSchema), async (req, res, next) => {
  try {
    const { medications, visitId, ...rest } = req.body;
    const prescription = await prisma.prescription.create({
      data: {
        ...rest,
        visitId: visitId || null,
        medications: { create: medications ?? [] },
      },
      include: { medications: { select: MEDICATION_SELECT } },
    });
    res.status(201).json(prescription);
  } catch (err) {
    next(err);
  }
});

prescriptionsRouter.put("/:id", validateBody(prescriptionUpdateSchema), async (req, res, next) => {
  try {
    const { medications, visitId, ...rest } = req.body;

    await prisma.$transaction(async (tx) => {
      if (medications) {
        await tx.medication.deleteMany({ where: { prescriptionId: req.params.id } });
      }

      await tx.prescription.update({
        where: { id: req.params.id },
        data: {
          ...rest,
          ...(visitId !== undefined ? { visitId: visitId || null } : {}),
          ...(medications ? { medications: { create: medications } } : {}),
        },
      });
    });

    const prescription = await prisma.prescription.findUnique({
      where: { id: req.params.id },
      include: { medications: { select: MEDICATION_SELECT } },
    });
    res.json(prescription);
  } catch (err) {
    next(err);
  }
});

// So ADMIN exclui - VETERINARIO continua criando/editando receita normalmente.
prescriptionsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.prescription.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
