import PDFDocument from "pdfkit";
import { getLogoPath } from "./logo";
import type { Animal, ClinicSettings, PurchaseExam } from "@prisma/client";

// ---- Formato dos campos Json do PurchaseExam. Mantido em espelho com
// veterinaria-app/src/types/purchaseExam.ts e
// veterinaria-app/src/constants/purchaseExamTemplate.ts (mesma ordem/rotulos) ----

interface ChecklistRow {
  label: string;
  normal: boolean;
  note: string;
}

interface ChecklistGroup {
  group?: string;
  rows: ChecklistRow[];
}

interface ChecklistSection {
  title: string;
  groups: ChecklistGroup[];
}

interface CardiacExam {
  frequencia: string;
  ritmoSinusal: string;
  pulso: string;
  obs: string;
  exameComplementares: string;
  aposExercicio: string;
}

interface RespiratoryExam {
  narinas: string;
  linfonodos: string;
  frequencia: string;
  auscultacao: string;
  tosseEspontanea: string;
  respiracaoRepouso: string;
  respiracaoAposExercicio: string;
}

interface VitalSigns {
  cardiac: CardiacExam;
  respiratory: RespiratoryExam;
}

interface FlexionTestEntry {
  flexion: string;
  trotAfter: string;
}

type FlexionTests = Record<string, FlexionTestEntry>;
type RadiographAxialFindings = Record<string, string>;
type RadiographLimbFindings = Record<string, string>;

export interface PurchaseExamPdfData {
  exam: PurchaseExam;
  // Nulo quando o animal examinado ainda nao esta cadastrado na plataforma
  // - nesse caso a identificacao usa exam.animalName no lugar dos campos do
  // cadastro (raca/sexo/peso/pelagem ficam em branco, por nao existirem).
  animal: Animal | null;
  clinicSettings: ClinicSettings;
}

const PAGE_MARGIN = 40;
const GREEN_BG = "#c8e6c9";
const GREEN_CHECK = "#8bc34a";
const GREEN_TEXT = "#1b5e20";
const GRAY_TEXT = "#555555";
const GRAY_BG = "#eeeeee";

const FLEXION_LIMBS: { limb: string; joints: string[] }[] = [
  {
    limb: "Anterior Direito",
    joints: ["Interfalangeana distal", "Interfalangeana proximal", "Boleto", "Carpo", "Escapuloumeral"],
  },
  {
    limb: "Anterior Esquerdo",
    joints: ["Interfalangeana distal", "Interfalangeana proximal", "Boleto", "Carpo", "Escapuloumeral"],
  },
  {
    limb: "Posterior Direito",
    joints: ["Interfalangeana distal", "Interfalangeana proximal", "Boleto", "Jarrete", "Rótula", "Coxofemoral"],
  },
  {
    limb: "Posterior Esquerdo",
    joints: ["Interfalangeana distal", "Interfalangeana proximal", "Boleto", "Jarrete", "Rótula", "Coxofemoral"],
  },
];

function flexionKey(limb: string, joint: string): string {
  return `${limb}|${joint}`;
}

const RADIOGRAPH_AXIAL_REGIONS = ["Dente", "Nuca", "Cervical", "Torácica", "Lombar"];

const RADIOGRAPH_LIMB_GROUPS: { limbGroup: string; structures: string[] }[] = [
  {
    limbGroup: "Membros Anteriores",
    structures: ["Osso Navicular", "Falange Distal", "Falange Media", "Falange Proximal", "Sesamóides Proximais", "Boleto", "Carpo", "Escapuloumeral"],
  },
  {
    limbGroup: "Membros Posteriores",
    structures: [
      "Osso Navicular",
      "Falange Distal",
      "Falange Media",
      "Falange Proximal",
      "Sesamóides Proximais",
      "Boleto",
      "Curvilhão",
      "Rótula",
    ],
  },
];

const RADIOGRAPH_SIDES = ["E", "D"];

function radiographLimbKey(limbGroup: string, side: string, structure: string): string {
  return `${limbGroup}|${side}|${structure}`;
}

const MUSCULOSKELETAL_OPTIONS = ["Bom", "Satisfatório", "Moderado", "Insatisfatório"];

const RADIOGRAPH_RATING_OPTIONS = [
  "Bom",
  "Satisfatório",
  "Moderado",
  "Insatisfatório",
  "Aceitável",
  "Alto Risco",
  "Não Aceitável",
  "Não Realizado",
];

const LAMENESS_GRADES: [string, string][] = [
  [
    "Grau 1",
    "Discreta claudicação é notada quando o cavalo está trotando. O movimento de cabeça e garupa subsequentes à claudificação de membro anterior ou posterior respectivamente, são inconsistentes.",
  ],
  ["Grau 2", "Uma claudicação obvia é notada e os movimentos de cabeça ou garupa são consistentes em alguns centimetros."],
  ["Grau 3", "Claudicação com pronunciado movimento de cabeça ou garupa."],
  [
    "Grau 4",
    "Claudicação severa com extremo movimento de cabeça ou garupa, o animal pode não conseguir manter a andadura de trote.",
  ],
  ["Grau 5", "O animal não consegue apoiar sobre o membro."],
];

const RADIOGRAPH_CATEGORY_LEGEND =
  "Radiografias foram avaliadas de acordo com a seguinte classificação em 4 categorias. Categoria 1 (Bom) e 2 (Satisfatório) são consideradas ACEITÁVEIS. Categoria 3 é considerada aceitavel porém com ALTO RISCO. Os achados radiográficos podem ser considerados aceitáveis apenas quando outros achados possam justifica-los. Categoria 4 é de qualquer maneira INACEITÁVEL.";

const DISCLAIMER_TEXT =
  "Havendo algum defeito latente não diagnosticável em exame corretamente realizado conduzido pelo médico veterinário inspetor, o mesmo não poderá ser responsabilizado, e por se tratar de algo não manifesto e/ou presente no ato da análise.";

function contentWidth(doc: PDFKit.PDFDocument): number {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function ensureSpace(doc: PDFKit.PDFDocument, needed: number) {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y + needed > bottom) {
    doc.addPage();
  }
}

function formatDateBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

function checkbox(doc: PDFKit.PDFDocument, x: number, y: number, checked: boolean) {
  const size = 8;
  doc.rect(x, y, size, size).lineWidth(0.7).strokeColor("#999999").stroke();
  if (checked) {
    doc.rect(x + 1, y + 1, size - 2, size - 2).fill(GREEN_CHECK);
  }
  doc.fillColor("black");
}

function sectionTitle(doc: PDFKit.PDFDocument, text: string) {
  ensureSpace(doc, 22);
  doc.font("Helvetica-Bold").fontSize(11).fillColor("black").text(text, doc.page.margins.left, doc.y);
  doc.moveDown(0.3);
}

function labeledLine(doc: PDFKit.PDFDocument, label: string, value: string | null | undefined) {
  if (!value) return;
  ensureSpace(doc, 14);
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("black")
    .text(`${label}: `, doc.page.margins.left, doc.y, { continued: true, width: contentWidth(doc) });
  doc.font("Helvetica").text(value);
  doc.moveDown(0.15);
}

function twoColumnFields(doc: PDFKit.PDFDocument, left: [string, string][], right: [string, string][]) {
  const width = contentWidth(doc);
  const half = width / 2 + 10;
  const startY = doc.y;
  let leftY = startY;

  for (const [label, value] of left) {
    if (!value) continue;
    doc.font("Helvetica-Bold").fontSize(9).fillColor("black").text(`${label}:`, doc.page.margins.left, leftY, { width: 110 });
    doc.font("Helvetica").fontSize(9).text(value, doc.page.margins.left + 112, leftY, { width: width / 2 - 122 });
    leftY += 14;
  }

  let rightY = startY;
  for (const [label, value] of right) {
    if (!value) continue;
    const x = doc.page.margins.left + half;
    doc.font("Helvetica-Bold").fontSize(9).fillColor("black").text(`${label}:`, x, rightY, { width: 90 });
    doc.font("Helvetica").fontSize(9).text(value, x + 92, rightY, { width: width / 2 - 102 });
    rightY += 14;
  }

  doc.y = Math.max(leftY, rightY) + 6;
}

function checklistTableHeader(doc: PDFKit.PDFDocument) {
  ensureSpace(doc, 14);
  const labelX = doc.page.margins.left;
  const normalX = labelX + 200;
  const anormalX = labelX + 280;
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor(GRAY_TEXT);
  doc.text("Normal", normalX + 12, doc.y, { lineBreak: false });
  doc.text("Anormal", anormalX + 12, doc.y);
  doc.moveDown(0.9);
  doc.fillColor("black");
}

function checklistRow(doc: PDFKit.PDFDocument, row: ChecklistRow) {
  ensureSpace(doc, 14);
  const labelX = doc.page.margins.left;
  const normalX = labelX + 200;
  const anormalX = labelX + 280;
  const noteX = anormalX + 16;
  const y = doc.y;

  doc.font("Helvetica").fontSize(9).fillColor("black").text(row.label, labelX, y, { width: 195 });
  checkbox(doc, normalX, y + 1, row.normal);
  checkbox(doc, anormalX, y + 1, !row.normal);
  if (!row.normal && row.note) {
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("black")
      .text(row.note, noteX, y, { width: contentWidth(doc) - (noteX - labelX) });
  }
  doc.y = y + 14;
}

function renderChecklistSection(doc: PDFKit.PDFDocument, section: ChecklistSection) {
  sectionTitle(doc, `${section.title}:`);
  for (const group of section.groups) {
    if (group.group) {
      ensureSpace(doc, 14);
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor("black").text(`${group.group}:`, doc.page.margins.left, doc.y);
      doc.moveDown(0.2);
    }
    checklistTableHeader(doc);
    for (const row of group.rows) checklistRow(doc, row);
    doc.moveDown(0.4);
  }
}

function renderVitalSigns(doc: PDFKit.PDFDocument, vitals: VitalSigns | null | undefined) {
  ensureSpace(doc, 120);
  const width = contentWidth(doc);
  const half = width / 2 + 10;

  const headerY = doc.y;
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor("black")
    .text("Avaliação Cardíaca (Auscultação)", doc.page.margins.left, headerY, { width: width / 2 - 10 });
  doc.font("Helvetica-Bold").fontSize(9.5).text("Avaliação Repiratória", doc.page.margins.left + half, headerY, { width: width / 2 - 10 });
  doc.y = headerY + 16;

  const cardiac = vitals?.cardiac;
  const respiratory = vitals?.respiratory;

  const leftFields: [string, string][] = [
    ["Frequência", cardiac?.frequencia || "-"],
    ["Ritmo Sinusal", cardiac?.ritmoSinusal || "-"],
    ["Pulso", cardiac?.pulso || "-"],
    ["OBS", cardiac?.obs || "-"],
    ["Exame Complementares", cardiac?.exameComplementares || "-"],
    ["Após Exercício", cardiac?.aposExercicio || "-"],
  ];
  const rightFields: [string, string][] = [
    ["Narinas", respiratory?.narinas || "-"],
    ["Linfonodos", respiratory?.linfonodos || "-"],
    ["Frequência", respiratory?.frequencia || "-"],
    ["Auscutação", respiratory?.auscultacao || "-"],
    ["Tosse Espontânea", respiratory?.tosseEspontanea || "-"],
    ["Respiração em Repouso", respiratory?.respiracaoRepouso || "-"],
    ["Respiração Após Exercício", respiratory?.respiracaoAposExercicio || "-"],
  ];

  const startY = doc.y;
  let leftY = startY;
  for (const [label, value] of leftFields) {
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("black").text(`${label}:`, doc.page.margins.left, leftY, { width: 115 });
    doc.font("Helvetica").fontSize(8.5).text(value, doc.page.margins.left + 117, leftY, { width: width / 2 - 127 });
    leftY += 13;
  }

  let rightY = startY;
  for (const [label, value] of rightFields) {
    const x = doc.page.margins.left + half;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("black").text(`${label}:`, x, rightY, { width: 135 });
    doc.font("Helvetica").fontSize(8.5).text(value, x + 137, rightY, { width: width / 2 - 147 });
    rightY += 13;
  }

  doc.y = Math.max(leftY, rightY) + 8;
}

function optionGrid(doc: PDFKit.PDFDocument, options: string[], selected: string | undefined, columns = 2) {
  const width = contentWidth(doc);
  const colWidth = width / columns;
  const rows = Math.ceil(options.length / columns);
  ensureSpace(doc, rows * 14 + 10);
  const startY = doc.y;

  for (let i = 0; i < options.length; i++) {
    const col = Math.floor(i / rows);
    const row = i % rows;
    const x = doc.page.margins.left + col * colWidth;
    const y = startY + row * 14;
    checkbox(doc, x, y + 1, options[i] === selected);
    doc.font("Helvetica").fontSize(9).fillColor("black").text(options[i], x + 12, y, { width: colWidth - 14 });
  }

  doc.y = startY + rows * 14 + 6;
}

function flexionTable(doc: PDFKit.PDFDocument, data: FlexionTests) {
  const width = contentWidth(doc);
  const col1 = width * 0.4;
  const col2 = width * 0.3;
  const col3 = width * 0.3;
  const left = doc.page.margins.left;

  ensureSpace(doc, 20);
  const headerY = doc.y;
  doc.rect(left, headerY, width, 16).fillAndStroke(GREEN_BG, "#999999");
  doc.fillColor("black").font("Helvetica-Bold").fontSize(9);
  doc.text("Membro/Articulação", left + 4, headerY + 4, { width: col1 - 8 });
  doc.text("Flexão do Membro", left + col1 + 4, headerY + 4, { width: col2 - 8 });
  doc.text("Trote Após 1 Min de Flexão", left + col1 + col2 + 4, headerY + 4, { width: col3 - 8 });
  doc.y = headerY + 16;

  for (const { limb, joints } of FLEXION_LIMBS) {
    ensureSpace(doc, 14);
    const y = doc.y;
    doc.rect(left, y, width, 14).fill(GRAY_BG);
    doc.fillColor("black").font("Helvetica-Bold").fontSize(8.5).text(`${limb}:`, left + 4, y + 3, { width: width - 8 });
    doc.y = y + 14;

    for (const joint of joints) {
      ensureSpace(doc, 13);
      const entry = data[flexionKey(limb, joint)] ?? { flexion: "", trotAfter: "" };
      const ry = doc.y;
      doc.font("Helvetica").fontSize(8.5).fillColor("black");
      doc.text(joint, left + 4, ry, { width: col1 - 8 });
      doc.text(entry.flexion || "-", left + col1 + 4, ry, { width: col2 - 8 });
      doc.text(entry.trotAfter || "-", left + col1 + col2 + 4, ry, { width: col3 - 8 });
      doc
        .strokeColor("#dddddd")
        .lineWidth(0.5)
        .moveTo(left, ry + 12)
        .lineTo(left + width, ry + 12)
        .stroke();
      doc.y = ry + 13;
    }
  }
  doc.moveDown(0.5);
}

function renderLamenessLegend(doc: PDFKit.PDFDocument) {
  for (const [grade, text] of LAMENESS_GRADES) {
    ensureSpace(doc, 22);
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor("black")
      .text(`${grade}: `, doc.page.margins.left, doc.y, { continued: true, width: contentWidth(doc) });
    doc.font("Helvetica").text(text);
    doc.moveDown(0.15);
  }
  doc.moveDown(0.3);
}

function renderTextBox(doc: PDFKit.PDFDocument, text: string) {
  const width = contentWidth(doc);
  doc.font("Helvetica").fontSize(9);
  const height = doc.heightOfString(text, { width: width - 16, align: "justify" });
  ensureSpace(doc, height + 24);
  const y = doc.y;
  doc.rect(doc.page.margins.left, y, width, height + 16).fill(GRAY_BG);
  doc.fillColor("black").text(text, doc.page.margins.left + 8, y + 8, { width: width - 16, align: "justify" });
  doc.y = y + height + 24;
}

function radiographAxialTable(doc: PDFKit.PDFDocument, findings: RadiographAxialFindings) {
  sectionTitle(doc, "Avaliação das Radiografias:");
  for (const region of RADIOGRAPH_AXIAL_REGIONS) {
    ensureSpace(doc, 13);
    const y = doc.y;
    doc.font("Helvetica-Bold").fontSize(9).fillColor("black").text(region, doc.page.margins.left, y, { width: 120 });
    doc.font("Helvetica").fontSize(9).text(findings[region] || "-", doc.page.margins.left + 130, y, { width: contentWidth(doc) - 130 });
    doc.y = y + 13;
  }
  doc.moveDown(0.4);
}

function radiographLimbTable(
  doc: PDFKit.PDFDocument,
  title: string,
  structures: string[],
  limbGroup: string,
  findings: RadiographLimbFindings,
) {
  ensureSpace(doc, 16);
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("black").text(`${title}:`, doc.page.margins.left, doc.y);
  doc.moveDown(0.2);

  const left = doc.page.margins.left;
  const width = contentWidth(doc);
  const labelW = width * 0.5;
  const sideW = 40;
  const valW = width - labelW - sideW;

  for (const structure of structures) {
    for (const side of RADIOGRAPH_SIDES) {
      ensureSpace(doc, 13);
      const y = doc.y;
      const value = findings[radiographLimbKey(limbGroup, side, structure)] || "";
      doc.font("Helvetica").fontSize(8.5).fillColor("black");
      doc.text(structure, left, y, { width: labelW });
      doc.text(side, left + labelW, y, { width: sideW });
      doc.text(value || "-", left + labelW + sideW, y, { width: valW });
      doc.y = y + 13;
    }
  }
  doc.moveDown(0.3);
}

export function generatePurchaseExamPdf(data: PurchaseExamPdfData): PDFKit.PDFDocument {
  const { exam, animal, clinicSettings } = data;
  const doc = new PDFDocument({ margin: PAGE_MARGIN, size: "A4" });

  // ---------- Cabeçalho da clínica ----------
  const headerTop = doc.y;
  try {
    const logoPath = getLogoPath();
    if (logoPath) doc.image(logoPath, doc.page.margins.left, headerTop, { width: 90 });
  } catch {
    // logo indisponível - segue sem imagem
  }

  const headerTextX = doc.page.margins.left + 100;
  const headerTextWidth = contentWidth(doc) - 100;
  doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor(GREEN_TEXT)
    .text("CLINICA VETERINÁRIA EQUINA", headerTextX, headerTop + 6, { width: headerTextWidth, align: "center" });

  doc.font("Helvetica").fontSize(8.5).fillColor(GRAY_TEXT);
  if (clinicSettings.address) doc.text(clinicSettings.address, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  if (clinicSettings.email) doc.text(`E-mail: ${clinicSettings.email}`, headerTextX, doc.y, { width: headerTextWidth, align: "center" });
  if (clinicSettings.phone) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor("black").text(clinicSettings.phone, headerTextX, doc.y, {
      width: headerTextWidth,
      align: "center",
    });
  }

  doc.y = Math.max(doc.y, headerTop + 70);
  doc.moveDown(0.6);

  doc.font("Helvetica-Bold").fontSize(15).fillColor("black").text("Protocolo de Exame de Compra", { align: "center" });
  doc.moveDown(0.6);

  labeledLine(doc, "Data do Exame", formatDateBR(exam.date));
  labeledLine(doc, "Local do Exame", exam.examLocation);
  doc.moveDown(0.4);

  // ---------- Identificação ----------
  ensureSpace(doc, 18);
  const idHeaderY = doc.y;
  doc.font("Helvetica-Bold").fontSize(11).fillColor("black").text("Identificação", doc.page.margins.left, idHeaderY);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .text("Identificação do Animal", doc.page.margins.left + contentWidth(doc) / 2 + 10, idHeaderY);
  doc.y = idHeaderY + 18;

  twoColumnFields(
    doc,
    [
      ["Cliente", exam.requesterName],
      ["Proprietário", exam.ownerName || ""],
      ["Nivel de Treinamento", exam.trainingLevel || ""],
      ["Utilização/Propósito", exam.purpose || ""],
    ],
    [
      ["Nome", animal?.name || exam.animalName || ""],
      ["Raça", animal?.breed || ""],
      ["Sexo", animal?.sex || ""],
      ["Altura", exam.height || ""],
      ["Idade", formatDateBR(animal?.birthDate)],
      ["Registro", exam.registration || ""],
      ["Passaporte", exam.passport || ""],
      ["Peso", animal?.weight || ""],
      ["Pelagem", animal?.color || ""],
    ],
  );
  doc.moveDown(0.3);

  // ---------- Exame clínico geral ----------
  ensureSpace(doc, 18);
  const clinY = doc.y;
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("black").text("Exame Clínico:", doc.page.margins.left, clinY);
  checkbox(doc, doc.page.margins.left + 110, clinY + 1, !exam.hasAbnormalFindings);
  doc.font("Helvetica").fontSize(9).text("Nenhum Achado", doc.page.margins.left + 122, clinY);
  checkbox(doc, doc.page.margins.left + 240, clinY + 1, Boolean(exam.hasAbnormalFindings));
  doc.font("Helvetica").fontSize(9).text("Achados Anormais", doc.page.margins.left + 252, clinY);
  doc.y = clinY + 20;

  // ---------- Checklist geral + sinais vitais + demais sistemas/andadura ----------
  const sections = Array.isArray(exam.checklistSections) ? (exam.checklistSections as unknown as ChecklistSection[]) : [];

  if (sections[0]) renderChecklistSection(doc, sections[0]);

  renderVitalSigns(doc, exam.vitalSigns as unknown as VitalSigns | null);

  for (let i = 1; i < sections.length; i++) {
    renderChecklistSection(doc, sections[i]);
  }

  // ---------- Avaliação do sistema músculo-esquelético ----------
  sectionTitle(doc, "Avaliação do Sistema Músculo Esqueletico:");
  optionGrid(doc, MUSCULOSKELETAL_OPTIONS, exam.musculoskeletalAssessment || undefined);
  doc.moveDown(0.4);

  // ---------- Legenda dos graus de claudicação ----------
  renderLamenessLegend(doc);

  // ---------- Testes de flexão ----------
  sectionTitle(doc, "Testes de Flexão");
  flexionTable(doc, (exam.flexionTests as unknown as FlexionTests) || {});

  // ---------- Exame radiológico ----------
  ensureSpace(doc, 18);
  const radY = doc.y;
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("black").text("Exame Radiológico:", doc.page.margins.left, radY);
  checkbox(doc, doc.page.margins.left + 130, radY + 1, Boolean(exam.radiographsPerformed));
  doc.font("Helvetica").fontSize(9).text("Sim", doc.page.margins.left + 142, radY);
  checkbox(doc, doc.page.margins.left + 190, radY + 1, !exam.radiographsPerformed);
  doc.font("Helvetica").fontSize(9).text("Não", doc.page.margins.left + 202, radY);
  doc.y = radY + 20;

  if (exam.radiographsPerformed) {
    renderTextBox(doc, RADIOGRAPH_CATEGORY_LEGEND);

    radiographAxialTable(doc, (exam.radiographAxialFindings as unknown as RadiographAxialFindings) || {});

    const limbFindings = (exam.radiographLimbFindings as unknown as RadiographLimbFindings) || {};
    for (const group of RADIOGRAPH_LIMB_GROUPS) {
      radiographLimbTable(doc, group.limbGroup, group.structures, group.limbGroup, limbFindings);
    }

    if (exam.radiographObservation) {
      sectionTitle(doc, "Observação");
      renderTextBox(doc, exam.radiographObservation);
    }

    sectionTitle(doc, "Achados Radiográficos:");
    optionGrid(doc, RADIOGRAPH_RATING_OPTIONS, exam.radiographFindingsRating || undefined);
    doc.moveDown(0.4);

    sectionTitle(doc, "Achados Ultrasonográficos:");
    optionGrid(doc, RADIOGRAPH_RATING_OPTIONS, exam.ultrasoundFindingsRating || undefined);
    doc.moveDown(0.4);
  }

  // ---------- Trabalho montado / conclusão ----------
  labeledLine(doc, "Trabalho Montado", exam.mountedWork);
  doc.moveDown(0.2);

  if (exam.conclusion) {
    sectionTitle(doc, "Conclusão:");
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("black")
      .text(exam.conclusion, doc.page.margins.left, doc.y, { width: contentWidth(doc), align: "justify" });
    doc.moveDown(0.3);
  }

  if (exam.imagesLink) {
    ensureSpace(doc, 14);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#1565c0")
      .text(exam.imagesLink, doc.page.margins.left, doc.y, { link: exam.imagesLink, underline: true });
    doc.fillColor("black");
    doc.moveDown(0.5);
  }

  // ---------- Assinatura ----------
  ensureSpace(doc, 50);
  const crmvSuffix = exam.veterinarianCrmv ? `   CRMV: ${exam.veterinarianCrmv}` : "";
  labeledLine(doc, "Examinado e descrito por", `${exam.veterinarian}${crmvSuffix}`);
  doc.moveDown(1.4);

  ensureSpace(doc, 24);
  doc
    .strokeColor("#999999")
    .lineWidth(0.7)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.margins.left + 220, doc.y)
    .stroke();
  doc.font("Helvetica").fontSize(8).fillColor(GRAY_TEXT).text("Assinatura do médico veterinário", doc.page.margins.left, doc.y + 3);
  doc.fillColor("black");
  doc.moveDown(1.4);

  // ---------- Aviso legal ----------
  renderTextBox(doc, DISCLAIMER_TEXT);

  doc.end();
  return doc;
}
