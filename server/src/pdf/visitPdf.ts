import PDFDocument from "pdfkit";
import { getLogoPath } from "./logo";
import type {
  Animal,
  AttendanceService,
  AttendanceServiceInstallment,
  AttendanceSupply,
  Client,
  ClinicSettings,
  InventoryItem,
  Medication,
  Prescription,
  Visit,
  VisitAttendance,
} from "@prisma/client";

type AttendanceWithItems = VisitAttendance & {
  services: (AttendanceService & { installments: AttendanceServiceInstallment[] })[];
  // inventoryItem e null em insumo avulso (digitado na hora, sem cadastro no estoque).
  supplies: (AttendanceSupply & { inventoryItem: InventoryItem | null })[];
};

type PrescriptionWithMedications = Prescription & { medications: Medication[] };

export interface VisitPdfData {
  visit: Visit;
  client: Client;
  animals: Animal[];
  attendanceByAnimalId: Map<string, AttendanceWithItems>;
  prescriptionsByAnimalId: Map<string, PrescriptionWithMedications[]>;
  clinicSettings: ClinicSettings;
}

const PAGE_MARGIN = 40;
const GREEN_BG = "#c8e6c9";
const GREEN_TEXT = "#1b5e20";
const GRAY_TEXT = "#555555";

/** "25.5" -> "25,5" (distancia de km no formato brasileiro). */
function formatKm(distance: string): string {
  const value = Number(String(distance).replace(",", "."));
  return Number.isFinite(value) ? value.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : distance;
}

function formatDateBR(isoDate: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

function contentWidth(doc: PDFKit.PDFDocument): number {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function ensureSpace(doc: PDFKit.PDFDocument, needed: number) {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y + needed > bottom) {
    doc.addPage();
  }
}

function sectionBar(doc: PDFKit.PDFDocument, text: string) {
  ensureSpace(doc, 30);
  const startY = doc.y;
  const height = 22;
  const width = contentWidth(doc);

  doc.rect(doc.page.margins.left, startY, width, height).fill(GREEN_BG);
  doc
    .fillColor(GREEN_TEXT)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(text, doc.page.margins.left + 8, startY + 6, { width: width - 16 });

  doc.fillColor("black").font("Helvetica").fontSize(10);
  doc.y = startY + height + 8;
}

function titleBanner(doc: PDFKit.PDFDocument, text: string) {
  ensureSpace(doc, 30);
  const startY = doc.y;
  const height = 24;
  const width = contentWidth(doc);

  doc.rect(doc.page.margins.left, startY, width, height).fill(GREEN_TEXT);
  doc
    .fillColor("white")
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(text, doc.page.margins.left + 10, startY + 7, { width: width - 20 });

  doc.fillColor("black").font("Helvetica").fontSize(10);
  doc.y = startY + height + 10;
}

function labeledLine(doc: PDFKit.PDFDocument, label: string, value: string) {
  if (!value) return;
  ensureSpace(doc, 14);
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("black")
    .text(`${label}: `, doc.page.margins.left, doc.y, { continued: true, width: contentWidth(doc) });
  doc.font("Helvetica").text(value);
  doc.moveDown(0.2);
}

// Linha de item sem valor (o PDF de atendimento nao mostra mais valores
// monetarios) - so a descricao, com um marcador simples na frente.
function listLine(doc: PDFKit.PDFDocument, description: string) {
  ensureSpace(doc, 16);
  const width = contentWidth(doc);
  const indentX = doc.page.margins.left + 10;

  doc.font("Helvetica").fontSize(9.5).fillColor("black");
  doc.text(`•  ${description}`, indentX, doc.y, { width: width - 10 });
  doc.moveDown(0.15);
  doc.x = doc.page.margins.left;
}

export function generateVisitPdf(data: VisitPdfData): PDFKit.PDFDocument {
  const { visit, client, animals, attendanceByAnimalId, prescriptionsByAnimalId, clinicSettings } = data;

  const doc = new PDFDocument({ margin: PAGE_MARGIN, size: "A4" });

  // ---------- Cabecalho da clinica ----------
  const headerTop = doc.y;
  const logoWidth = 130;

  try {
    const logoPath = getLogoPath();
    if (logoPath) doc.image(logoPath, doc.page.margins.left, headerTop, { width: logoWidth });
  } catch {
    // logo indisponível - segue sem imagem
  }

  const headerTextX = doc.page.margins.left + logoWidth + 15;
  const headerTextWidth = contentWidth(doc) - logoWidth - 15;

  doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor("black")
    .text((clinicSettings.name || "Clínica Veterinária de Equinos").toUpperCase(), headerTextX, headerTop + 8, {
      width: headerTextWidth,
      align: "center",
    });

  doc.font("Helvetica").fontSize(8.5).fillColor(GRAY_TEXT);
  if (clinicSettings.address) {
    doc.text(clinicSettings.address, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  }
  if (clinicSettings.email) {
    doc.text(`E-mail: ${clinicSettings.email}`, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  }
  if (clinicSettings.phone) {
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("black")
      .text(`Clínica: ${clinicSettings.phone}`, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  }

  doc.y = Math.max(doc.y, headerTop + 85);
  doc.x = doc.page.margins.left;
  doc.moveDown(0.6);

  doc
    .strokeColor("#cccccc")
    .lineWidth(1)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.8);

  // ---------- Dados da visita ----------
  titleBanner(doc, "Resumo do Atendimento");

  labeledLine(doc, "Cliente", client.name);
  labeledLine(doc, "Responsável", client.responsible);
  labeledLine(doc, "Data", formatDateBR(visit.date));
  labeledLine(doc, "Horário", visit.time);
  if (visit.type) labeledLine(doc, "Tipo de visita", visit.type);
  doc.moveDown(0.6);

  // ---------- Secao por animal ----------
  for (const animal of animals) {
    const attendance = attendanceByAnimalId.get(animal.id);
    const prescriptions = prescriptionsByAnimalId.get(animal.id) ?? [];

    sectionBar(doc, `${animal.name} — ${animal.identification || "sem identificação"}`);

    if (attendance) {
      const notes: [string, string][] = [
        ["Queixa", attendance.complaint],
        ["Diagnóstico", attendance.diagnosis],
        ["Procedimentos", attendance.procedures],
        ["Recomendações", attendance.recommendations],
        ["Observações", attendance.observations],
        ["Dente", attendance.dente],
        ["Trote Frio", attendance.troteFrio],
        ["Trote em Círculo", attendance.troteCirculo],
        ["Palpações (tendões, ligamentos e coluna)", attendance.palpacoes],
        ["Flexões", attendance.flexoes],
        ["Trabalho Montado", attendance.trabalhoMontado],
      ];
      const hasNotes = notes.some(([, value]) => value && value.trim() !== "");

      if (hasNotes) {
        for (const [label, value] of notes) {
          if (value && value.trim() !== "") labeledLine(doc, label, value);
        }
        doc.moveDown(0.4);
      }

      // Sem valores monetarios neste PDF (ver decisao do cliente) - lista so
      // a descricao dos servicos e os insumos usados (nome + quantidade). O
      // extrato financeiro do periodo (ver src/pdf/financialPeriodPdf.ts e
      // GET /transactions/report/pdf) e quem agora mostra os valores.
      if (attendance.services.length === 0 && attendance.supplies.length === 0) {
        doc.font("Helvetica-Oblique").fontSize(9).fillColor(GRAY_TEXT).text("Nenhum item lançado para este animal.");
        doc.fillColor("black");
      } else {
        for (const service of attendance.services) {
          // Km rodado: mostra a distancia (antes saia so "Km rodado", sem a
          // quantidade).
          const description =
            service.isKm && service.kmDistance
              ? `${service.description || "Km rodado"} (${formatKm(service.kmDistance)} km)`
              : service.description || "Serviço";
          listLine(doc, description);
        }

        for (const supply of attendance.supplies) {
          const description = `${supply.inventoryItem?.name ?? supply.customName ?? "Insumo"} (${supply.quantity} ${
            supply.inventoryItem?.unit ?? (supply.customUnit || "un")
          })`;
          listLine(doc, description);
        }
      }
    } else {
      doc.font("Helvetica-Oblique").fontSize(9).fillColor(GRAY_TEXT).text("Atendimento não registrado para este animal.");
      doc.fillColor("black");
    }

    doc.moveDown(0.6);

    if (prescriptions.length > 0) {
      const contentX = doc.page.margins.left;
      const fullWidth = contentWidth(doc);
      const indentX = contentX + 16;
      const indentWidth = fullWidth - 16;

      ensureSpace(doc, 20);
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(GREEN_TEXT)
        .text("Receitas", contentX, doc.y, { width: fullWidth });
      doc.fillColor("black");
      doc.moveDown(0.35);

      for (const prescription of prescriptions) {
        ensureSpace(doc, 16);
        doc
          .font("Helvetica-Bold")
          .fontSize(9)
          .fillColor("black")
          .text(`${formatDateBR(prescription.date)} — Dr(a). ${prescription.veterinarian}`, contentX, doc.y, {
            width: fullWidth,
          });
        doc.moveDown(0.3);

        for (const medication of prescription.medications) {
          const line = [medication.name, medication.dosage, medication.frequency, medication.duration]
            .filter(Boolean)
            .join(" • ");

          ensureSpace(doc, 14);
          doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor("black")
            .text(`•  ${line}`, indentX, doc.y, { width: indentWidth });
          doc.moveDown(0.15);

          if (medication.instructions) {
            ensureSpace(doc, 12);
            doc
              .font("Helvetica-Oblique")
              .fontSize(8.5)
              .fillColor(GRAY_TEXT)
              .text(medication.instructions, indentX + 12, doc.y, { width: indentWidth - 12 });
            doc.fillColor("black");
            doc.moveDown(0.15);
          }

          doc.moveDown(0.15);
        }

        doc.moveDown(0.4);
      }

      doc.x = contentX;
    }

    doc.moveDown(0.8);
  }

  doc.end();
  return doc;
}
