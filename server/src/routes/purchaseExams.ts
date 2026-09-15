import { Router } from "express";
import { prisma } from "../db";
import { generatePurchaseExamPdf } from "../pdf/purchaseExamPdf";
import { purchaseExamCreateSchema, purchaseExamUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";
import { requireRole } from "../middleware/auth";
import { getClinicSettings } from "../lib/clinicSettings";

export const purchaseExamsRouter = Router();

/**
 * SELECT DA LISTAGEM - a maior economia de payload desta rota.
 *
 * Um PurchaseExam completo carrega o protocolo inteiro (varios blocos de
 * texto longo e Json - checklist, sinais vitais, achados radiograficos...).
 * A tela de listagem mostra so: solicitante, data, tipos de exame e
 * resultado. Antes, `findMany` sem `select` trazia o documento inteiro de
 * TODOS os exames so pra listar 4 campos de cada um - o documento completo
 * continua disponivel em GET /purchase-exams/:id, que e quando ele e
 * realmente usado.
 */
const PURCHASE_EXAM_LIST_SELECT = {
  id: true,
  animalId: true,
  // Nome digitado manualmente quando o animal nao esta cadastrado
  // (animalId nulo) - a listagem usa isso como fallback do nome do animal.
  animalName: true,
  requesterName: true,
  requesterPhone: true,
  date: true,
  veterinarian: true,
  examTypes: true,
  price: true,
  result: true,
  createdAt: true,
  updatedAt: true,
} as const;

purchaseExamsRouter.get("/", async (req, res, next) => {
  try {
    const { animalId } = req.query;
    const exams = await prisma.purchaseExam.findMany({
      where: animalId ? { animalId: String(animalId) } : undefined,
      select: PURCHASE_EXAM_LIST_SELECT,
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

    // As duas consultas seguintes nao dependem uma da outra: rodam em
    // paralelo, uma latencia de rede em vez de duas. E `getClinicSettings`
    // deixou de ser um upsert (uma escrita transacionada) a cada PDF - ver
    // src/lib/clinicSettings.ts.
    //
    // `animal` so e buscado quando o exame tem um animalId (animal
    // cadastrado na plataforma) - quando o animal foi so digitado
    // (animalName), nao ha nada pra buscar e o PDF usa animalName direto.
    const [animal, clinicSettings] = await Promise.all([
      exam.animalId ? prisma.animal.findUnique({ where: { id: exam.animalId } }) : Promise.resolve(null),
      getClinicSettings(),
    ]);
    // So e 404 se o exame APONTA pra um animalId que nao existe mais (caso
    // raro de dado inconsistente) - um exame sem animalId nenhum e valido.
    if (exam.animalId && !animal) return res.status(404).json({ error: "Animal nao encontrado" });

    const displayName = animal?.name || exam.animalName || "animal";
    const safeName = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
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
