import PDFDocument from "pdfkit";
import { getLogoPath } from "./logo";
import type { Animal, Client, ClinicSettings, Medication, Prescription } from "@prisma/client";

// PDF de uma receita avulsa (GET /prescriptions/:id/pdf). Antes nao existia:
// a receita so saia dentro do PDF do atendimento, entao uma receita sem
// visita (ou com a visita ainda aberta) nao tinha como ser baixada/impressa.
// Mesmo cabecalho e estilo do PDF de atendimento (ver visitPdf.ts).

export interface PrescriptionPdfData {
  prescription: Prescription & { medications: Medication[] };
  animal: Animal | null;
  client: Client | null;
  clinicSettings: ClinicSettings;
}

const PAGE_MARGIN = 40;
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
    .fontSize(10)
    .fillColor("black")
    .text(`${label}: `, doc.page.margins.left, doc.y, { continued: true, width: contentWidth(doc) });
  doc.font("Helvetica").text(value);
  doc.moveDown(0.2);
}

export function generatePrescriptionPdf(data: PrescriptionPdfData): PDFKit.PDFDocument {
  const { prescription, animal, client, clinicSettings } = data;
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
    .text("RECEITUÁRIO VETERINÁRIO", doc.page.margins.left + 10, bannerY + 7, { width: width - 20 });
  doc.fillColor("black").font("Helvetica").fontSize(10);
  doc.y = bannerY + 34;
  doc.x = doc.page.margins.left;

  labeledLine(doc, "Data", formatDateBR(prescription.date));
  labeledLine(doc, "Proprietário", client?.name ?? "");
  labeledLine(doc, "Animal", animal?.name ?? "");
  if (animal) {
    labeledLine(doc, "Identificação", animal.identification);
    labeledLine(doc, "Raça", animal.breed);
  }
  doc.moveDown(0.8);

  // ---------- Medicamentos ----------
  doc.font("Helvetica-Bold").fontSize(11).fillColor(GREEN_TEXT).text("Prescrição", doc.page.margins.left, doc.y, { width });
  doc.fillColor("black");
  doc.moveDown(0.5);

  prescription.medications.forEach((medication, index) => {
    ensureSpace(doc, 40);
    doc
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .fillColor("black")
      .text(`${index + 1}. ${medication.name || "Medicamento"}`, doc.page.margins.left, doc.y, { width });
    const details = [
      medication.dosage && `Dose: ${medication.dosage}`,
      medication.frequency && `Frequência: ${medication.frequency}`,
      medication.duration && `Duração: ${medication.duration}`,
    ]
      .filter(Boolean)
      .join("   •   ");
    if (details) {
      doc.font("Helvetica").fontSize(9.5).text(details, doc.page.margins.left + 16, doc.y, { width: width - 16 });
    }
    if (medication.instructions) {
      doc
        .font("Helvetica-Oblique")
        .fontSize(9)
        .fillColor(GRAY_TEXT)
        .text(medication.instructions, doc.page.margins.left + 16, doc.y, { width: width - 16 });
      doc.fillColor("black");
    }
    doc.moveDown(0.7);
  });

  if (prescription.medications.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(9.5).fillColor(GRAY_TEXT).text("Nenhum medicamento informado.");
    doc.fillColor("black");
  }

  if (prescription.notes) {
    doc.moveDown(0.5);
    ensureSpace(doc, 30);
    doc.font("Helvetica-Bold").fontSize(10).text("Observações", doc.page.margins.left, doc.y, { width });
    doc.font("Helvetica").fontSize(9.5).text(prescription.notes, { width });
  }

  // ---------- Assinatura ----------
  doc.moveDown(3);
  ensureSpace(doc, 60);
  const lineWidth = 240;
  const lineX = doc.page.margins.left + (width - lineWidth) / 2;
  doc.strokeColor("black").lineWidth(0.8).moveTo(lineX, doc.y).lineTo(lineX + lineWidth, doc.y).stroke();
  doc.moveDown(0.3);
  doc
    .font("Helvetica")
    .fontSize(10)
    .text(prescription.veterinarian ? `Dr(a). ${prescription.veterinarian}` : "Médico(a) veterinário(a)", doc.page.margins.left, doc.y, {
      width,
      align: "center",
    });

  doc.end();
  return doc;
}
