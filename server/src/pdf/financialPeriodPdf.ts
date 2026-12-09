import PDFDocument from "pdfkit";
import { getLogoPath } from "./logo";
import type {
  AttendanceService,
  AttendanceServiceInstallment,
  Charge,
  ChargeInstallment,
  Client,
  ClinicSettings,
  Transaction,
  TransactionOrigin,
} from "@prisma/client";

// PDF novo, pedido pelo cliente pra substituir os valores que saiam do PDF
// de atendimento (ver src/pdf/visitPdf.ts): o admin escolhe um periodo
// (data inicial/final) e recebe aqui TUDO que entrou no Financeiro nesse
// intervalo - atendimentos, insumos, cobrancas avulsas, mensalidades e
// lancamentos manuais - agrupado por origem, com subtotais e saldo geral.
// Ver rota GET /transactions/report/pdf em src/routes/transactions.ts.

type TransactionWithClient = Transaction & {
  client: Client | null;
  // Presentes quando a transacao e parcela de uma cobranca avulsa ou de um
  // servico de atendimento parcelado (ver Transaction.chargeInstallment /
  // attendanceServiceInstallment no schema) - usado pra mostrar "Parcela X/Y"
  // na fatura (ver getParcelaLabel).
  chargeInstallment?: (ChargeInstallment & { charge: Charge }) | null;
  attendanceServiceInstallment?: (AttendanceServiceInstallment & { service: AttendanceService }) | null;
  // Cavalo(s) a que o lancamento se refere (atendimento/insumo = o animal do
  // atendimento; mensalidade por animal = o animal; cobranca avulsa = os
  // animais dos itens) e, pros insumos, a lista de itens usados.
  animalNames?: string[];
  supplyItems?: string[];
};

export interface FinancialPeriodPdfData {
  from: string;
  to: string;
  transactions: TransactionWithClient[];
  clinicSettings: ClinicSettings;
  // Presente quando o extrato foi filtrado para um unico cliente (ver
  // GET /transactions/report/pdf) - ausente/null = extrato geral, com todos
  // os clientes.
  client?: Client | null;
}

const PAGE_MARGIN = 40;
const GREEN_BG = "#c8e6c9";
const GREEN_TEXT = "#1b5e20";
const RED_TEXT = "#b71c1c";
const GRAY_TEXT = "#555555";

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

const ORIGIN_ORDER: (TransactionOrigin | null)[] = [
  "ATENDIMENTO",
  "INSUMOS",
  "COBRANCA_AVULSA",
  "MENSALIDADE",
  null,
];

function originLabel(origin: TransactionOrigin | null): string {
  switch (origin) {
    case "ATENDIMENTO":
      return "Atendimentos";
    case "INSUMOS":
      return "Insumos";
    case "COBRANCA_AVULSA":
      return "Cobranças avulsas";
    case "MENSALIDADE":
      return "Mensalidades";
    default:
      return "Lançamentos únicos";
  }
}

const STATUS_LABELS: Record<string, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  ATRASADO: "Atrasado",
};

// "Parcela X/Y" pra transacoes que sao parcela de uma cobranca avulsa ou de
// um servico de atendimento parcelado. So mostra quando o lancamento
// realmente tem mais de 1 parcela (installmentsCount > 1) - parcela unica
// (1/1) nao agrega informacao.
function getParcelaLabel(transaction: TransactionWithClient): string | null {
  const chargeInstallment = transaction.chargeInstallment;
  if (chargeInstallment && chargeInstallment.charge.installmentsCount > 1) {
    return `Parcela ${chargeInstallment.number}/${chargeInstallment.charge.installmentsCount}`;
  }
  const serviceInstallment = transaction.attendanceServiceInstallment;
  if (serviceInstallment && serviceInstallment.service.installmentsCount > 1) {
    return `Parcela ${serviceInstallment.number}/${serviceInstallment.service.installmentsCount}`;
  }
  return null;
}

// `invoiceMode` = true quando o extrato e de UM cliente so (vai ser mandado
// pra ele pagar - ver rota) - nesse caso todo lancamento do periodo e um
// valor que o cliente deve, MESMO os que sao internamente DESPESA (o custo
// dos insumos usados, por exemplo): quem paga o insumo e o cliente, entao
// aqui ele entra somando, sem sinal de "-" nem cor de despesa. Fora do modo
// fatura (extrato geral, todos os clientes), continua mostrando receita (+,
// verde) e despesa (-, vermelho) separadas, pra bater com a contabilidade
// interna da clinica.
function transactionRow(doc: PDFKit.PDFDocument, transaction: TransactionWithClient, invoiceMode: boolean) {
  ensureSpace(doc, 22);
  const width = contentWidth(doc);
  const valueWidth = 100;
  const descWidth = width - valueWidth - 10;
  const y = doc.y;

  const isReceita = transaction.type === "RECEITA";
  const displayValue = invoiceMode
    ? formatCurrencyBRL(transaction.amount)
    : `${isReceita ? "+" : "-"} ${formatCurrencyBRL(transaction.amount)}`;
  const valueColor = invoiceMode ? "black" : isReceita ? GREEN_TEXT : RED_TEXT;

  // Data de vencimento sai do subtitulo na fatura (modo cliente) - o cliente
  // que vai pagar nao precisa dela, so status. No extrato geral (interno,
  // todos os clientes) continua aparecendo - util pra saber o que ja venceu.
  const animalLabel = transaction.animalNames?.length ? `Cavalo: ${transaction.animalNames.join(", ")}` : null;
  const subtitleParts = [
    animalLabel,
    invoiceMode ? null : transaction.client?.name,
    invoiceMode ? null : `venc. ${formatDateBR(transaction.dueDate)}`,
    STATUS_LABELS[transaction.status] ?? transaction.status,
  ].filter(Boolean);
  const parcelaLabel = getParcelaLabel(transaction);

  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("black");
  const descHeight = doc.heightOfString(transaction.description || "Lançamento", { width: descWidth });
  doc.text(transaction.description || "Lançamento", doc.page.margins.left, y, { width: descWidth });

  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor(valueColor)
    .text(displayValue, doc.page.margins.left + descWidth + 10, y, { width: valueWidth, align: "right" });

  doc.y = y + Math.max(descHeight, 12) + 2;
  doc.x = doc.page.margins.left;

  if (subtitleParts.length > 0 || parcelaLabel) {
    ensureSpace(doc, 12);
    doc.font("Helvetica").fontSize(8).fillColor(GRAY_TEXT);
    if (subtitleParts.length > 0 && parcelaLabel) {
      doc.text(`${subtitleParts.join(" • ")}   `, doc.page.margins.left, doc.y, { continued: true, width: descWidth });
      doc.font("Helvetica-Bold").text(parcelaLabel, { underline: true });
    } else if (subtitleParts.length > 0) {
      doc.text(subtitleParts.join(" • "), doc.page.margins.left, doc.y, { width: descWidth });
    } else if (parcelaLabel) {
      doc.font("Helvetica-Bold").text(parcelaLabel, doc.page.margins.left, doc.y, { underline: true });
    }
  }

  if (transaction.supplyItems?.length) {
    ensureSpace(doc, 12);
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(GRAY_TEXT)
      .text(`Itens: ${transaction.supplyItems.join(", ")}`, doc.page.margins.left, doc.y, { width: descWidth });
  }

  doc.fillColor("black").font("Helvetica").fontSize(9.5);
  doc.moveDown(0.35);
  doc.x = doc.page.margins.left;
}

export function generateFinancialPeriodPdf(data: FinancialPeriodPdfData): PDFKit.PDFDocument {
  const { from, to, transactions, clinicSettings, client } = data;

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

  // Extrato de UM cliente = fatura, vai ser mandada pra ele pagar (ver
  // comentario em transactionRow). Extrato geral (todos os clientes) =
  // relatorio interno da clinica, mantem receita/despesa/saldo.
  const invoiceMode = Boolean(client);

  // ---------- Cabecalho do relatorio ----------
  titleBanner(doc, invoiceMode ? "Fatura da assistência veterinária" : "EXTRATO FINANCEIRO POR PERÍODO");
  if (client) labeledLine(doc, "Cliente", client.name);
  labeledLine(doc, "Período", `${formatDateBR(from)} até ${formatDateBR(to)}`);
  labeledLine(doc, "Lançamentos", String(transactions.length));
  doc.moveDown(0.6);

  let totalReceitas = 0;
  let totalDespesas = 0;
  let totalAPagar = 0;
  let totalJaPago = 0;

  if (transactions.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(10).fillColor(GRAY_TEXT).text("Nenhum lançamento encontrado neste período.");
    doc.fillColor("black");
  } else {
    for (const origin of ORIGIN_ORDER) {
      const group = transactions.filter((t) => (t.origin ?? null) === origin);
      if (group.length === 0) continue;

      sectionBar(doc, originLabel(origin));

      let groupTotal = 0;
      for (const transaction of group) {
        transactionRow(doc, transaction, invoiceMode);
        const amount = Number(transaction.amount || 0);

        if (invoiceMode) {
          // Fatura: todo lancamento do periodo entra na lista (o cliente ve o
          // historico completo, com o status de cada um), mas o TOTAL A
          // PAGAR so soma o que ainda esta em aberto - antes somava tudo,
          // inclusive o que ja tinha sido pago, cobrando o cliente de novo.
          groupTotal += amount;
          if (transaction.status === "PAGO") {
            totalJaPago += amount;
          } else {
            totalAPagar += amount;
          }
        } else if (transaction.type === "RECEITA") {
          totalReceitas += amount;
          groupTotal += amount;
        } else {
          totalDespesas += amount;
          groupTotal -= amount;
        }
      }

      ensureSpace(doc, 16);
      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor("black")
        .text(`Subtotal — ${originLabel(origin)}: ${formatCurrencyBRL(groupTotal)}`, { align: "right" });
      doc.moveDown(0.6);
    }
  }

  // ---------- Totais gerais ----------
  ensureSpace(doc, 40);
  doc
    .strokeColor("#cccccc")
    .lineWidth(1)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.4);

  if (invoiceMode) {
    if (totalJaPago > 0) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY_TEXT)
        .text(`Total do período: ${formatCurrencyBRL(totalAPagar + totalJaPago)}`, { align: "right" })
        .text(`Já pago: ${formatCurrencyBRL(totalJaPago)}`, { align: "right" });
      doc.moveDown(0.2);
    }
    doc
      .font("Helvetica-Bold")
      .fontSize(14)
      .fillColor("black")
      .text(`TOTAL A PAGAR: ${formatCurrencyBRL(totalAPagar)}`, { align: "right" });
  } else {
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(GREEN_TEXT)
      .text(`Total de receitas: ${formatCurrencyBRL(totalReceitas)}`, { align: "right" });
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(RED_TEXT)
      .text(`Total de despesas: ${formatCurrencyBRL(totalDespesas)}`, { align: "right" });
    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("black")
      .text(`SALDO: ${formatCurrencyBRL(totalReceitas - totalDespesas)}`, { align: "right" });
  }

  // ---------- Dados para deposito (so na fatura de um cliente - e o que vai
  // permitir ele efetivamente pagar o valor acima) ----------
  if (invoiceMode) {
    doc.moveDown(1);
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
  }

  doc.end();
  return doc;
}
