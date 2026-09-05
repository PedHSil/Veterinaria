import { Router } from "express";
import { prisma } from "../db";

export const visitsRouter = Router();

visitsRouter.get("/", async (req, res, next) => {
  try {
    const { clientId } = req.query;
    const visits = await prisma.visit.findMany({
      where: clientId ? { clientId: String(clientId) } : undefined,
      include: { animals: true },
      orderBy: { date: "desc" },
    });
    res.json(
      visits.map((v) => ({ ...v, animalIds: v.animals.map((a) => a.id), animals: undefined })),
    );
  } catch (err) {
    next(err);
  }
});

visitsRouter.get("/:id", async (req, res, next) => {
  try {
    const visit = await prisma.visit.findUnique({
      where: { id: req.params.id },
      include: { animals: true },
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });
    res.json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

visitsRouter.post("/", async (req, res, next) => {
  try {
    const { animalIds, ...rest } = req.body;
    const visit = await prisma.visit.create({
      data: {
        ...rest,
        animals: { connect: (animalIds ?? []).map((id: string) => ({ id })) },
      },
      include: { animals: true },
    });
    res.status(201).json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

visitsRouter.put("/:id", async (req, res, next) => {
  try {
    const { animalIds, ...rest } = req.body;
    const visit = await prisma.visit.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(animalIds ? { animals: { set: animalIds.map((id: string) => ({ id })) } } : {}),
      },
      include: { animals: true },
    });
    res.json({ ...visit, animalIds: visit.animals.map((a) => a.id), animals: undefined });
  } catch (err) {
    next(err);
  }
});

visitsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.visit.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ---- Atendimento por animal (dentro da visita) ----

visitsRouter.get("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const attendance = await prisma.visitAttendance.findUnique({
      where: {
        visitId_animalId: { visitId: req.params.id, animalId: req.params.animalId },
      },
    });
    res.json(attendance);
  } catch (err) {
    next(err);
  }
});

visitsRouter.put("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const { complaint, observations, diagnosis, procedures, recommendations } = req.body as {
      complaint?: string;
      observations?: string;
      diagnosis?: string;
      procedures?: string;
      recommendations?: string;
    };

    const data = {
      complaint: complaint ?? "",
      observations: observations ?? "",
      diagnosis: diagnosis ?? "",
      procedures: procedures ?? "",
      recommendations: recommendations ?? "",
    };

    const attendance = await prisma.visitAttendance.upsert({
      where: {
        visitId_animalId: { visitId: req.params.id, animalId: req.params.animalId },
      },
      create: { visitId: req.params.id, animalId: req.params.animalId, ...data },
      update: data,
    });

    res.json(attendance);
  } catch (err) {
    next(err);
  }
});
