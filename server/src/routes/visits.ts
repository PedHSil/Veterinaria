import { Router } from "express";
import { prisma } from "../db";
import { generateVisitPdf } from "../pdf/visitPdf";
import { visitCreateSchema, visitUpdateSchema } from "../validation/schemas";
import { validateBody } from "../middleware/validate";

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

visitsRouter.post("/", validateBody(visitCreateSchema), async (req, res, next) => {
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

visitsRouter.put("/:id", validateBody(visitUpdateSchema), async (req, res, next) => {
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

// ---- PDF do atendimento (todos os animais da visita, com secoes separadas) ----

visitsRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const visitId = req.params.id;

    const visit = await prisma.visit.findUnique({
      where: { id: visitId },
      include: { animals: true },
    });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

    const client = await prisma.client.findUnique({ where: { id: visit.clientId } });
    if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

    const attendances = await prisma.visitAttendance.findMany({
      where: { visitId },
      include: { services: true, supplies: { include: { inventoryItem: true } } },
    });
    const attendanceByAnimalId = new Map(attendances.map((attendance) => [attendance.animalId, attendance]));

    const prescriptions = await prisma.prescription.findMany({
      where: { visitId },
      include: { medications: true },
      orderBy: { date: "asc" },
    });
    const prescriptionsByAnimalId = new Map<string, typeof prescriptions>();
    for (const prescription of prescriptions) {
      const list = prescriptionsByAnimalId.get(prescription.animalId) ?? [];
      list.push(prescription);
      prescriptionsByAnimalId.set(prescription.animalId, list);
    }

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

    const safeName = (client.name || "cliente").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const filename = `atendimento-${safeName}-${visit.date}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const doc = generateVisitPdf({
      visit,
      client,
      animals: visit.animals,
      attendanceByAnimalId,
      prescriptionsByAnimalId,
      clinicSettings,
    });

    doc.pipe(res);
  } catch (err) {
    next(err);
  }
});

// ---- Atendimento por animal (dentro da visita) ----
// Regra de cobranca: cliente ATIVO = mensalista (nao gera cobranca avulsa por
// visita), cliente INATIVO = avulso (cada atendimento gera uma receita). O
// custo dos insumos usados gera despesa sempre, independente do tipo de cliente.

visitsRouter.get("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const attendance = await prisma.visitAttendance.findUnique({
      where: {
        visitId_animalId: { visitId: req.params.id, animalId: req.params.animalId },
      },
      include: { supplies: true, services: true },
    });
    res.json(attendance);
  } catch (err) {
    next(err);
  }
});

interface SupplyInput {
  inventoryItemId: string;
  quantity: number;
}

interface ServiceInput {
  description: string;
  value: string;
}

visitsRouter.put("/:id/attendance/:animalId", async (req, res, next) => {
  try {
    const visitId = req.params.id;
    const { animalId } = req.params;

    const {
      complaint,
      observations,
      diagnosis,
      procedures,
      recommendations,
      services,
      supplies,
    } = req.body as {
      complaint?: string;
      observations?: string;
      diagnosis?: string;
      procedures?: string;
      recommendations?: string;
      services?: ServiceInput[];
      supplies?: SupplyInput[];
    };

    const visit = await prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit) return res.status(404).json({ error: "Visita nao encontrada" });

    const client = await prisma.client.findUnique({ where: { id: visit.clientId } });
    if (!client) return res.status(404).json({ error: "Cliente nao encontrado" });

    // Junta quantidades repetidas do mesmo item numa unica linha.
    const requestedSupplies = new Map<string, number>();
    for (const supply of supplies ?? []) {
      if (!supply.inventoryItemId || !supply.quantity || supply.quantity <= 0) continue;
      requestedSupplies.set(
        supply.inventoryItemId,
        (requestedSupplies.get(supply.inventoryItemId) ?? 0) + supply.quantity,
      );
    }

    const requestedServices = (services ?? []).filter(
      (service) => service.description && service.description.trim() !== "",
    );

    const data = {
      complaint: complaint ?? "",
      observations: observations ?? "",
      diagnosis: diagnosis ?? "",
      procedures: procedures ?? "",
      recommendations: recommendations ?? "",
    };

    const result = await prisma.$transaction(async (tx) => {
      const attendance = await tx.visitAttendance.upsert({
        where: { visitId_animalId: { visitId, animalId } },
        create: { visitId, animalId, ...data },
        update: data,
      });

      // ---- Servicos/procedimentos (itens com valor individual) ----
      await tx.attendanceService.deleteMany({ where: { attendanceId: attendance.id } });

      let totalServiceValue = 0;
      for (const service of requestedServices) {
        const value = Number(service.value || 0);
        totalServiceValue += value;
        await tx.attendanceService.create({
          data: {
            attendanceId: attendance.id,
            description: service.description.trim(),
            value: value.toFixed(2),
          },
        });
      }

      // Devolve ao estoque os insumos que estavam registrados antes desta gravacao.
      const previousSupplies = await tx.attendanceSupply.findMany({
        where: { attendanceId: attendance.id },
      });

      for (const previous of previousSupplies) {
        await tx.inventoryItem.update({
          where: { id: previous.inventoryItemId },
          data: { quantity: { increment: previous.quantity } },
        });
      }

      await tx.attendanceSupply.deleteMany({ where: { attendanceId: attendance.id } });

      // Aplica os insumos informados agora, validando estoque disponivel e
      // registrando o custo (valor de compra) no momento do uso.
      let totalSupplyCost = 0;

      for (const [inventoryItemId, quantity] of requestedSupplies) {
        const item = await tx.inventoryItem.findUnique({ where: { id: inventoryItemId } });
        if (!item) {
          throw Object.assign(new Error(`Item de estoque nao encontrado: ${inventoryItemId}`), {
            statusCode: 400,
          });
        }

        if (item.quantity < quantity) {
          throw Object.assign(
            new Error(
              `Estoque insuficiente de "${item.name}": disponivel ${item.quantity}, solicitado ${quantity}`,
            ),
            { statusCode: 400 },
          );
        }

        await tx.inventoryItem.update({
          where: { id: inventoryItemId },
          data: { quantity: { decrement: quantity } },
        });

        await tx.attendanceSupply.create({
          data: {
            attendanceId: attendance.id,
            inventoryItemId,
            quantity,
            unitCost: item.purchasePrice,
          },
        });

        totalSupplyCost += quantity * Number(item.purchasePrice || 0);
      }

      // Receita do atendimento: so gera cobranca automatica pra cliente avulso (INATIVO).
      const shouldChargeService = client.status === "INATIVO" && totalServiceValue > 0;

      if (shouldChargeService) {
        await tx.transaction.upsert({
          where: {
            visitAttendanceId_origin: { visitAttendanceId: attendance.id, origin: "ATENDIMENTO" },
          },
          create: {
            type: "RECEITA",
            description: `Atendimento avulso - visita ${visit.type || ""}`.trim(),
            amount: totalServiceValue.toFixed(2),
            dueDate: visit.date,
            clientId: visit.clientId,
            notes: "Gerado automaticamente a partir do atendimento.",
            visitAttendanceId: attendance.id,
            origin: "ATENDIMENTO",
          },
          update: {
            amount: totalServiceValue.toFixed(2),
            dueDate: visit.date,
            clientId: visit.clientId,
          },
        });
      } else {
        await tx.transaction.deleteMany({
          where: { visitAttendanceId: attendance.id, origin: "ATENDIMENTO" },
        });
      }

      // Despesa dos insumos usados: sempre, independente do tipo de cliente.
      if (totalSupplyCost > 0) {
        await tx.transaction.upsert({
          where: {
            visitAttendanceId_origin: { visitAttendanceId: attendance.id, origin: "INSUMOS" },
          },
          create: {
            type: "DESPESA",
            description: `Insumos usados - visita ${visit.type || ""}`.trim(),
            amount: totalSupplyCost.toFixed(2),
            dueDate: visit.date,
            clientId: visit.clientId,
            notes: "Gerado automaticamente a partir dos insumos do atendimento.",
            visitAttendanceId: attendance.id,
            origin: "INSUMOS",
          },
          update: {
            amount: totalSupplyCost.toFixed(2),
            dueDate: visit.date,
            clientId: visit.clientId,
          },
        });
      } else {
        await tx.transaction.deleteMany({
          where: { visitAttendanceId: attendance.id, origin: "INSUMOS" },
        });
      }

      return tx.visitAttendance.findUnique({
        where: { id: attendance.id },
        include: { supplies: true, services: true },
      });
    });

    res.json(result);
  } catch (err) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    if (statusCode) {
      return res.status(statusCode).json({ error: (err as Error).message });
    }
    next(err);
  }
});
