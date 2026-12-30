import PDFDocument from "pdfkit";
import { getLogoPath } from "./logo";
import type { Animal, ClinicalEvaluation, ClinicSettings } from "@prisma/client";

// PDF do laudo de Avaliacao Clinica (GET /clinical-evaluations/:id/pdf).
// Mesmo cabecalho/estilo dos outros PDFs da clinica (ver prescriptionPdf.ts e
// purchaseExamPdf.ts). O corpo vem de `evaluation.sections` (Json montado a
// partir de constants/clinicalEvaluationTemplate.ts no front).

interface EvalField {
  label: string;
  value: string;
}
interface EvalGroup {
  group?: string;
  fields: EvalField[];
}
interface EvalSection {
  title: string;
  groups: EvalGroup[];
}

export interface ClinicalEvaluationPdfData {
  evaluation: ClinicalEvaluation;
  animal: Animal | null;
  clinicSettings: ClinicSettings;
}

const PAGE_MARGIN = 40;
const GREEN_BG = "#c8e6c9";
const GREEN_TEXT = "#1b5e20";
const GRAY_TEXT = "#555555";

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
  if (doc.y + needed > bottom) doc.addPage();
}

function labeledLine(doc: PDFKit.PDFDocument, label: string, value: string) {
  if (!value) return;
  ensureSpace(doc, 14);
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor("black")
    .text(`${label}: `, doc.page.margins.left, doc.y, { continued: true, width: contentWidth(doc) });
  doc.font("Helvetica").text(value);
  doc.moveDown(0.2);
}

function sectionBar(doc: PDFKit.PDFDocument, text: string) {
  ensureSpace(doc, 30);
  const startY = doc.y;
  const width = contentWidth(doc);
  doc.rect(doc.page.margins.left, startY, width, 20).fill(GREEN_BG);
  doc
    .fillColor(GREEN_TEXT)
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .text(text, doc.page.margins.left + 8, startY + 5, { width: width - 16 });
  doc.fillColor("black").font("Helvetica").fontSize(10);
  doc.y = startY + 20 + 6;
}

function fieldLine(doc: PDFKit.PDFDocument, label: string, value: string, indent: number) {
  ensureSpace(doc, 14);
  const x = doc.page.margins.left + indent;
  const width = contentWidth(doc) - indent;
  if (label) {
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("black")
      .text(`${label}: `, x, doc.y, { continued: true, width });
    doc.font("Helvetica").fillColor(value ? "black" : GRAY_TEXT).text(value || "—");
  } else {
    doc.font("Helvetica").fontSize(9).fillColor(value ? "black" : GRAY_TEXT).text(value || "—", x, doc.y, { width });
  }
  doc.fillColor("black");
  doc.moveDown(0.15);
}

export function generateClinicalEvaluationPdf(data: ClinicalEvaluationPdfData): PDFKit.PDFDocument {
  const { evaluation, animal, clinicSettings } = data;
  const doc = new PDFDocument({ margin: PAGE_MARGIN, size: "A4" });

  // ---------- Cabecalho da clinica ----------
  const headerTop = doc.y;
  const logoWidth = 130;
  try {
    const logoPath = getLogoPath();
    if (logoPath) doc.image(logoPath, doc.page.margins.left, headerTop, { width: logoWidth });
  } catch {
    // logo indisponivel - segue sem imagem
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
  if (clinicSettings.address) doc.text(clinicSettings.address, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  if (clinicSettings.email) doc.text(`E-mail: ${clinicSettings.email}`, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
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

  // ---------- Titulo ----------
  const width = contentWidth(doc);
  const bannerY = doc.y;
  doc.rect(doc.page.margins.left, bannerY, width, 24).fill(GREEN_TEXT);
  doc
    .fillColor("white")
    .font("Helvetica-Bold")
    .fontSize(12)
    .text("AVALIAÇÃO CLÍNICA", doc.page.margins.left + 10, bannerY + 7, { width: width - 20 });
  doc.fillColor("black").font("Helvetica").fontSize(10);
  doc.y = bannerY + 34;
  doc.x = doc.page.margins.left;

  // ---------- Cabecalho do laudo ----------
  labeledLine(doc, "Data", formatDateBR(evaluation.date));
  labeledLine(doc, "Proprietário", evaluation.ownerName);
  labeledLine(doc, "Animal", animal?.name || evaluation.animalName);
  labeledLine(doc, "Idade", evaluation.age);
  labeledLine(doc, "Raça", evaluation.breed || animal?.breed || "");
  labeledLine(doc, "Pelagem", evaluation.coat || animal?.color || "");
  labeledLine(doc, "Registro", evaluation.registration || animal?.identification || "");
  labeledLine(doc, "Peso", evaluation.weight || (animal?.weight ? `${animal.weight} kg` : ""));
  doc.moveDown(0.6);

  // ---------- Corpo do exame ----------
  const sections = Array.isArray(evaluation.sections) ? (evaluation.sections as unknown as EvalSection[]) : [];
  for (const section of sections) {
    sectionBar(doc, section.title);
    for (const group of section.groups) {
      if (group.group) {
        ensureSpace(doc, 16);
        doc.font("Helvetica-Bold").fontSize(9.5).fillColor(GREEN_TEXT).text(group.group, doc.page.margins.left + 6, doc.y, { width: width - 6 });
        doc.fillColor("black");
        doc.moveDown(0.1);
      }
      for (const field of group.fields) {
        fieldLine(doc, field.label, field.value, group.group ? 16 : 6);
      }
    }
    doc.moveDown(0.5);
  }

  // ---------- Observacoes ----------
  if (evaluation.notes) {
    ensureSpace(doc, 30);
    doc.font("Helvetica-Bold").fontSize(10).fillColor("black").text("Observações", doc.page.margins.left, doc.y, { width });
    doc.font("Helvetica").fontSize(9.5).text(evaluation.notes, { width });
    doc.moveDown(0.5);
  }

  // ---------- Assinatura do vet (centralizada no rodape) ----------
  doc.moveDown(3);
  ensureSpace(doc, 60);
  const lineWidth = 240;
  const lineX = doc.page.margins.left + (width - lineWidth) / 2;
  doc.strokeColor("black").lineWidth(0.8).moveTo(lineX, doc.y).lineTo(lineX + lineWidth, doc.y).stroke();
  doc.moveDown(0.3);
  doc
    .font("Helvetica")
    .fontSize(10)
    .text(evaluation.veterinarian ? `Dr(a). ${evaluation.veterinarian}` : "Médico(a) veterinário(a)", doc.page.margins.left, doc.y, {
      width,
      align: "center",
    });
  if (evaluation.veterinarianCrmv) {
    doc.fontSize(9).fillColor(GRAY_TEXT).text(`CRMV: ${evaluation.veterinarianCrmv}`, doc.page.margins.left, doc.y, { width, align: "center" });
    doc.fillColor("black");
  }

  doc.end();
  return doc;
}
