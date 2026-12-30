import { Router } from "express";
import { prisma } from "../db";
import { generateClinicalEvaluationPdf } from "../pdf/clinicalEvaluationPdf";
import { clinicalEvaluationCreateSchema, clinicalEvaluationUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { getClinicSettings } from "../lib/clinicSettings";
import { contentDisposition, slugify } from "../lib/filename";

export const clinicalEvaluationsRouter = Router();

/**
 * Avaliacao clinica - exame independente (menu proprio), mesmo padrao do
 * PurchaseExam. A listagem nao traz o corpo do exame (`sections`, um Json
 * grande): so os campos do cabecalho que a lista mostra. O documento
 * completo vem em GET /clinical-evaluations/:id.
 */
const LIST_SELECT = {
  id: true,
  animalId: true,
  animalName: true,
  date: true,
  veterinarian: true,
  ownerName: true,
  createdAt: true,
  updatedAt: true,
} as const;

clinicalEvaluationsRouter.get("/", async (req, res, next) => {
  try {
    const { animalId } = req.query;
    const evaluations = await prisma.clinicalEvaluation.findMany({
      where: animalId ? { animalId: String(animalId) } : undefined,
      select: LIST_SELECT,
      orderBy: { date: "desc" },
    });
    res.json(evaluations);
  } catch (err) {
    next(err);
  }
});

clinicalEvaluationsRouter.get("/:id", async (req, res, next) => {
  try {
    const evaluation = await prisma.clinicalEvaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Avaliacao nao encontrada" });
    res.json(evaluation);
  } catch (err) {
    next(err);
  }
});

clinicalEvaluationsRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const evaluation = await prisma.clinicalEvaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Avaliacao nao encontrada" });

    const [animal, clinicSettings] = await Promise.all([
      evaluation.animalId ? prisma.animal.findUnique({ where: { id: evaluation.animalId } }) : Promise.resolve(null),
      getClinicSettings(),
    ]);
    if (evaluation.animalId && !animal) return res.status(404).json({ error: "Animal nao encontrado" });

    const displayName = animal?.name || evaluation.animalName || "animal";
    const filename = `avaliacao-clinica-${slugify(displayName)}-${slugify(evaluation.date)}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", contentDisposition(filename));

    const doc = generateClinicalEvaluationPdf({ evaluation, animal, clinicSettings });
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

clinicalEvaluationsRouter.post("/", validateBody(clinicalEvaluationCreateSchema), async (req, res, next) => {
  try {
    const evaluation = await prisma.clinicalEvaluation.create({ data: req.body });
    res.status(201).json(evaluation);
  } catch (err) {
    next(err);
  }
});

clinicalEvaluationsRouter.put("/:id", validateBody(clinicalEvaluationUpdateSchema), async (req, res, next) => {
  try {
    const evaluation = await prisma.clinicalEvaluation.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(evaluation);
  } catch (err) {
    next(err);
  }
});

// So ADMIN exclui - VETERINARIO continua criando/editando normalmente.
clinicalEvaluationsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.clinicalEvaluation.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
