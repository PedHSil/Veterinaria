import PDFDocument from "pdfkit";
import path from "path";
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
  supplies: (AttendanceSupply & { inventoryItem: InventoryItem })[];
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
const LOGO_PATH = path.join(__dirname, "../assets/giardellivet-logo.png");

function formatCurrencyBRL(value: string | number): string {
  const numeric = typeof value === "number" ? value : Number(value || 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return safe.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDateBR(isoDate: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

// Antes esse texto era sempre fixo ("A vista"), mesmo quando o atendimento
// tinha servico parcelado com vencimentos reais diferentes - essa funcao
// decide o texto certo a partir das datas de vencimento de verdade,
// coletadas de cada parcela lancada no atendimento (todas as datas iguais e
// batendo com o dia da visita = pagamento a vista de fato; uma unica data
// diferente = vencimento unico nessa data; mais de uma data = parcelado,
// mostra a mais proxima e aponta pro detalhamento acima).
function dueDateSummary(dueDates: string[], visitDate: string): string {
  if (dueDates.length === 0) return "A combinar";

  const uniqueDates = [...new Set(dueDates)].sort();

  if (uniqueDates.length === 1) {
    return uniqueDates[0] === visitDate ? "A vista" : formatDateBR(uniqueDates[0]);
  }

  return `${formatDateBR(uniqueDates[0])} (parcelado - ver datas de cada parcela acima)`;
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

function itemRow(doc: PDFKit.PDFDocument, description: string, value: string, opts?: { bold?: boolean }) {
  ensureSpace(doc, 18);
  const width = contentWidth(doc);
  const valueWidth = 90;
  const descWidth = width - valueWidth - 10;
  const y = doc.y;

  doc.font(opts?.bold ? "Helvetica-Bold" : "Helvetica").fontSize(9.5).fillColor("black");
  const descHeight = doc.heightOfString(description, { width: descWidth });
  doc.text(description, doc.page.margins.left, y, { width: descWidth });
  doc.text(value, doc.page.margins.left + descWidth + 10, y, { width: valueWidth, align: "right" });

  doc.y = y + Math.max(descHeight, 12) + 4;
  // O .text() acima com x explícito deixa doc.x apontando pra coluna do
  // valor (bem à direita) - sem isso, qualquer texto desenhado depois sem x
  // explícito (ex: a seção de receitas) nascia espremido naquele cantinho.
  doc.x = doc.page.margins.left;
}

export function generateVisitPdf(data: VisitPdfData): PDFKit.PDFDocument {
  const { visit, client, animals, attendanceByAnimalId, prescriptionsByAnimalId, clinicSettings } = data;

  const doc = new PDFDocument({ margin: PAGE_MARGIN, size: "A4" });

  // ---------- Cabecalho da clinica ----------
  const headerTop = doc.y;
  const logoWidth = 130;

  try {
    doc.image(LOGO_PATH, doc.page.margins.left, headerTop, { width: logoWidth });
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
  titleBanner(doc, "ATENDIMENTO VETERINÁRIO");

  labeledLine(doc, "Cliente", client.name);
  labeledLine(doc, "Responsável", client.responsible);
  labeledLine(doc, "Data", formatDateBR(visit.date));
  labeledLine(doc, "Horário", visit.time);
  if (visit.type) labeledLine(doc, "Tipo de visita", visit.type);
  doc.moveDown(0.6);

  let grandTotal = 0;
  // Datas de vencimento reais de cada parcela lancada (de todos os animais),
  // usadas no final pra substituir o "A vista" fixo por informacao de
  // verdade - ver bloco "Dados para deposito".
  const allDueDates: string[] = [];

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
      ];
      const hasNotes = notes.some(([, value]) => value && value.trim() !== "");

      if (hasNotes) {
        for (const [label, value] of notes) {
          if (value && value.trim() !== "") labeledLine(doc, label, value);
        }
        doc.moveDown(0.4);
      }

      let animalTotal = 0;

      if (attendance.services.length === 0 && attendance.supplies.length === 0) {
        doc.font("Helvetica-Oblique").fontSize(9).fillColor(GRAY_TEXT).text("Nenhum item lançado para este animal.");
        doc.fillColor("black");
      } else {
        for (const service of attendance.services) {
          // Servico parcelado: uma linha por parcela, no formato usado nas
          // faturas antigas da clinica (ex: "2x250,00 - 2ª parcela").
          if (service.installmentsCount > 1 && service.installments.length > 0) {
            const sortedInstallments = [...service.installments].sort((a, b) => a.number - b.number);
            for (const installment of sortedInstallments) {
              const amount = Number(installment.amount || 0);
              animalTotal += amount;
              allDueDates.push(installment.dueDate);
              const label = `${service.installmentsCount}x${formatCurrencyBRL(amount)} - ${installment.number}ª parcela (venc. ${formatDateBR(installment.dueDate)})`;
              itemRow(doc, `${service.description || "Serviço"} — ${label}`, formatCurrencyBRL(amount));
            }
          } else {
            const value = Number(service.value || 0);
            animalTotal += value;
            // Mesmo um servico "a vista" gera uma parcela unica (ver
            // createServiceInstallments em routes/visits.ts) - usa a data
            // dela quando existir; so cai pra data da visita se for um
            // registro antigo, de antes desse parcelamento existir.
            allDueDates.push(service.installments[0]?.dueDate ?? visit.date);
            itemRow(doc, service.description || "Serviço", formatCurrencyBRL(value));
          }
        }

        for (const supply of attendance.supplies) {
          const unitCost = Number(supply.unitCost || 0);
          const subtotal = unitCost * supply.quantity;
          animalTotal += subtotal;
          const description = `${supply.inventoryItem?.name ?? "Insumo"} (${supply.quantity} ${
            supply.inventoryItem?.unit ?? "un"
          } × ${formatCurrencyBRL(unitCost)})`;
          itemRow(doc, description, formatCurrencyBRL(subtotal));
        }
      }

      doc.moveDown(0.2);
      itemRow(doc, `Subtotal — ${animal.name}`, formatCurrencyBRL(animalTotal), { bold: true });
      grandTotal += animalTotal;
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

  // ---------- Total geral ----------
  ensureSpace(doc, 30);
  doc
    .strokeColor("#cccccc")
    .lineWidth(1)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.4);
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .text(`TOTAL: ${formatCurrencyBRL(grandTotal)}`, { align: "right" });
  doc.moveDown(1);

  // ---------- Dados para deposito ----------
  ensureSpace(doc, 90);
  const boxY = doc.y;
  const boxWidth = contentWidth(doc);
  doc.rect(doc.page.margins.left, boxY, boxWidth, 6).fill(GREEN_BG);
  doc.y = boxY + 12;

  doc.font("Helvetica-Bold").fontSize(10).fillColor("black").text("Dados para depósito");
  doc.moveDown(0.3);
  labeledLine(doc, "Banco", clinicSettings.bankName);
  labeledLine(doc, "PIX", clinicSettings.pixKey);
  labeledLine(doc, "Titular", clinicSettings.accountHolder);
  labeledLine(doc, "CNPJ/Documento", clinicSettings.document);
  doc.moveDown(0.3);
  doc.font("Helvetica-Bold").fontSize(9).text(`Data de vencimento: ${dueDateSummary(allDueDates, visit.date)}`);

  doc.end();
  return doc;
}
