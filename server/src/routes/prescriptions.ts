import { Router } from "express";
import { prisma } from "../db";
import { prescriptionCreateSchema, prescriptionUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { generatePrescriptionPdf } from "../pdf/prescriptionPdf";
import { getClinicSettings } from "../lib/clinicSettings";
import { contentDisposition, slugify } from "../lib/filename";

export const prescriptionsRouter = Router();

const MEDICATION_SELECT = {
  name: true,
  dosage: true,
  frequency: true,
  duration: true,
  instructions: true,
} as const;

/**
 * Prescription.clientId nao tem FK no schema - qualquer texto era aceito, e
 * a receita podia apontar pra um cliente inexistente ou pra um animal de
 * outro cliente. Confere aqui que o animal e do cliente e que a visita (se
 * houver) e desse cliente.
 */
async function validateLinks(clientId: string, animalId: string, visitId: string | null): Promise<string | null> {
  const [animal, visit] = await Promise.all([
    prisma.animal.findFirst({ where: { id: animalId, owners: { some: { id: clientId } } }, select: { id: true } }),
    visitId ? prisma.visit.findUnique({ where: { id: visitId }, select: { clientId: true } }) : Promise.resolve(null),
  ]);
  if (!animal) return "O animal informado nao pertence ao cliente informado";
  if (visitId && (!visit || visit.clientId !== clientId)) return "A visita informada nao e deste cliente";
  return null;
}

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

// PDF da receita (baixar/imprimir) - antes nao existia, a receita so saia
// dentro do PDF do atendimento.
prescriptionsRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const prescription = await prisma.prescription.findUnique({
      where: { id: req.params.id },
      include: { medications: true, animal: true },
    });
    if (!prescription) return res.status(404).json({ error: "Receita nao encontrada" });

    const [client, clinicSettings] = await Promise.all([
      prisma.client.findUnique({ where: { id: prescription.clientId } }),
      getClinicSettings(),
    ]);

    const { animal, ...rest } = prescription;
    const filename = `receita-${slugify(animal?.name || "animal")}-${slugify(prescription.date)}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", contentDisposition(filename));

    const doc = generatePrescriptionPdf({ prescription: rest, animal, client, clinicSettings });
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

prescriptionsRouter.post("/", validateBody(prescriptionCreateSchema), async (req, res, next) => {
  try {
    const { medications, visitId, ...rest } = req.body;
    const linkError = await validateLinks(rest.clientId, rest.animalId, visitId || null);
    if (linkError) return res.status(400).json({ error: linkError });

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

    if (rest.clientId !== undefined || rest.animalId !== undefined || visitId !== undefined) {
      const current = await prisma.prescription.findUnique({ where: { id: req.params.id } });
      if (!current) return res.status(404).json({ error: "Receita nao encontrada" });
      const linkError = await validateLinks(
        rest.clientId ?? current.clientId,
        rest.animalId ?? current.animalId,
        visitId !== undefined ? visitId || null : current.visitId,
      );
      if (linkError) return res.status(400).json({ error: linkError });
    }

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
