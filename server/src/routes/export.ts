import { Router } from "express";
import ExcelJS from "exceljs";
import { prisma } from "../db";

export const exportRouter = Router();

/**
 * Dump completo do banco em .xlsx - uma aba por tabela. Usado pelo botao
 * "Exportar dump completo" em Configuracoes/Ajustes (so ADMIN, ver
 * app.ts). Cada aba e um `findMany()` cru (sem `include`/`select`) do model
 * correspondente - os campos batem exatamente com as colunas do banco.
 *
 * Duas excecoes de proposito:
 * - `SystemUser.password` (hash da senha) nunca entra no dump, nem pro
 *   ADMIN - ver o `.map` que remove esse campo antes de montar a aba.
 * - Os relacionamentos muitos-para-muitos sem model proprio no schema
 *   (Animal<->Client via "owners", Animal<->Visit via "animals") vivem em
 *   tabelas internas que o Prisma cria sozinho (convencao:
 *   "_<ModelA>To<ModelB>", em ordem alfabetica) - sem um model Prisma
 *   correspondente, so dá pra ler com SQL bruto. Cada uma fica no seu
 *   proprio try/catch: se a convenção de nome mudar numa versão futura do
 *   Prisma, o resto do dump continua saindo normalmente (só essas duas
 *   abas ficam vazias).
 */
function addSheet(workbook: ExcelJS.Workbook, name: string, rows: Record<string, unknown>[]) {
  // Nomes de aba no Excel tem limite de 31 caracteres.
  const sheet = workbook.addWorksheet(name.slice(0, 31));

  if (rows.length === 0) {
    sheet.addRow(["(sem registros)"]);
    return;
  }

  const columns = Object.keys(rows[0]);
  sheet.columns = columns.map((key) => ({ header: key, key, width: 24 }));

  for (const row of rows) {
    const flat: Record<string, unknown> = {};
    for (const key of columns) {
      const value = row[key];
      if (value === null || value === undefined || value instanceof Date) {
        flat[key] = value;
      } else if (typeof value === "object") {
        // Campos Json (examTypes, checklistSections, vitalSigns etc.) -
        // viram texto, senao o exceljs nao sabe serializar.
        flat[key] = JSON.stringify(value);
      } else {
        flat[key] = value;
      }
    }
    sheet.addRow(flat);
  }

  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

exportRouter.get("/xlsx", async (_req, res, next) => {
  try {
    const [
      clients,
      animals,
      visits,
      visitAttendances,
      attendanceSupplies,
      attendanceServices,
      attendanceServiceInstallments,
      prescriptions,
      medications,
      purchaseExams,
      inventoryItems,
      purchases,
      purchaseItems,
      transactions,
      charges,
      chargeItems,
      chargeInstallments,
      systemUsers,
      clinicSettings,
    ] = await Promise.all([
      prisma.client.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.animal.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.visit.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.visitAttendance.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.attendanceSupply.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.attendanceService.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.attendanceServiceInstallment.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.prescription.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.medication.findMany(),
      prisma.purchaseExam.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.inventoryItem.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.purchase.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.purchaseItem.findMany(),
      prisma.transaction.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.charge.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.chargeItem.findMany(),
      prisma.chargeInstallment.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.systemUser.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.clinicSettings.findMany(),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Giardelli Vet";
    workbook.created = new Date();

    addSheet(workbook, "Clientes", clients);
    addSheet(workbook, "Animais", animals);
    addSheet(workbook, "Visitas", visits);
    addSheet(workbook, "Atendimentos", visitAttendances);
    addSheet(workbook, "Insumos Usados", attendanceSupplies);
    addSheet(workbook, "Servicos do Atendimento", attendanceServices);
    addSheet(workbook, "Parcelas de Servico", attendanceServiceInstallments);
    addSheet(workbook, "Receitas", prescriptions);
    addSheet(workbook, "Medicamentos Prescritos", medications);
    addSheet(workbook, "Exames de Compra", purchaseExams);
    addSheet(workbook, "Estoque", inventoryItems);
    addSheet(workbook, "Compras", purchases);
    addSheet(workbook, "Itens de Compra", purchaseItems);
    addSheet(workbook, "Financeiro", transactions);
    addSheet(workbook, "Cobrancas Avulsas", charges);
    addSheet(workbook, "Itens de Cobranca", chargeItems);
    addSheet(workbook, "Parcelas de Cobranca", chargeInstallments);
    addSheet(
      workbook,
      "Usuarios do Sistema",
      systemUsers.map(({ password: _password, ...rest }) => rest),
    );
    addSheet(workbook, "Config da Clinica", clinicSettings);

    try {
      const animalOwnerRows = await prisma.$queryRawUnsafe<{ animalId: string; clientId: string }[]>(
        "SELECT `A` AS `animalId`, `B` AS `clientId` FROM `_AnimalToClient`",
      );
      addSheet(workbook, "Vinculo Animal-Dono", animalOwnerRows);
    } catch {
      addSheet(workbook, "Vinculo Animal-Dono", []);
    }

    try {
      const animalVisitRows = await prisma.$queryRawUnsafe<{ animalId: string; visitId: string }[]>(
        "SELECT `A` AS `animalId`, `B` AS `visitId` FROM `_AnimalToVisit`",
      );
      addSheet(workbook, "Vinculo Animal-Visita", animalVisitRows);
    } catch {
      addSheet(workbook, "Vinculo Animal-Visita", []);
    }

    const filename = `dump-giardelli-vet-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const buffer = await workbook.xlsx.writeBuffer();
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});
