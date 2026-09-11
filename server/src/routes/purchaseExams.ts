import { Router } from "express";
import { prisma } from "../db";
import { generatePurchaseExamPdf } from "../pdf/purchaseExamPdf";
import { purchaseExamCreateSchema, purchaseExamUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";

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

purchaseExamsRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const exam = await prisma.purchaseExam.findUnique({ where: { id: req.params.id } });
    if (!exam) return res.status(404).json({ error: "Exame nao encontrado" });

    const animal = await prisma.animal.findUnique({ where: { id: exam.animalId } });
    if (!animal) return res.status(404).json({ error: "Animal nao encontrado" });

    const clinicSettings = await prisma.clinicSettings.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        name: "",
        document: "",
        phone: "",
        email: "",
        address: "",
        bankName: "",
        pixKey: "",
        accountHolder: "",
      },
    });

    const safeName = (animal.name || "animal").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const filename = `exame-compra-${safeName}-${exam.date}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const doc = generatePurchaseExamPdf({ exam, animal, clinicSettings });
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.post("/", validateBody(purchaseExamCreateSchema), async (req, res, next) => {
  try {
    const exam = await prisma.purchaseExam.create({ data: req.body });
    res.status(201).json(exam);
  } catch (err) {
    next(err);
  }
});

purchaseExamsRouter.put("/:id", validateBody(purchaseExamUpdateSchema), async (req, res, next) => {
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

// So ADMIN exclui - VETERINARIO continua criando/editando exame normalmente.
purchaseExamsRouter.delete("/:id", requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.purchaseExam.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
