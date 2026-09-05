import { Router } from "express";
import { prisma } from "../db";

export const purchaseExamsRouter = Router();

purchaseExamsRouter.get("/", async (req, res, next) => {
  try {
    const { animalId } = req.query;
    const exams = await prisma.purchaseExam.findMany({
      where: animalId ? { animalId: String(animalId) } : undefined,
      orderBy: { date: "desc" },
    });
    res.json(exams);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.get("/:id", async (req, res, next) => {
  try {
    const exam = await prisma.purchaseExam.findUnique({ where: { id: req.params.id } });
    if (!exam) return res.status(404).json({ error: "Exame nao encontrado" });
    res.json(exam);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.post("/", async (req, res, next) => {
  try {
    const exam = await prisma.purchaseExam.create({ data: req.body });
    res.status(201).json(exam);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.put("/:id", async (req, res, next) => {
  try {
    const exam = await prisma.purchaseExam.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(exam);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.purchaseExam.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
