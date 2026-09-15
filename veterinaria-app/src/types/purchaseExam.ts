export type PurchaseExamResult = 'PENDENTE' | 'APROVADO' | 'REPROVADO';

// ---- Protocolo de exame de compra (mesmo formato do PDF da clinica) ----

export interface ChecklistRow {
  label: string;
  normal: boolean;
  note: string;
}

export interface ChecklistGroup {
  /** Sub-cabeçalho dentro da seção (ex: "Passo no Duro"). Omitido quando a seção não tem sub-grupos. */
  group?: string;
  rows: ChecklistRow[];
}

export interface ChecklistSection {
  title: string;
  groups: ChecklistGroup[];
}

export interface CardiacExam {
  frequencia: string;
  ritmoSinusal: string;
  pulso: string;
  obs: string;
  exameComplementares: string;
  aposExercicio: string;
}

export interface RespiratoryExam {
  narinas: string;
  linfonodos: string;
  frequencia: string;
  auscultacao: string;
  tosseEspontanea: string;
  respiracaoRepouso: string;
  respiracaoAposExercicio: string;
}

export interface VitalSigns {
  cardiac: CardiacExam;
  respiratory: RespiratoryExam;
}

export interface FlexionTestEntry {
  flexion: string;
  trotAfter: string;
}

/** Chave: `${limb}|${joint}` */
export type FlexionTests = Record<string, FlexionTestEntry>;

/** Chave: nome da região axial (Dente, Nuca, Cervical, Torácica, Lombar) */
export type RadiographAxialFindings = Record<string, string>;

/** Chave: `${limbGroup}|${side}|${structure}` */
export type RadiographLimbFindings = Record<string, string>;

export interface PurchaseExam {
  id: string;
  // Nulo quando o animal ainda nao esta cadastrado na plataforma - nesse
  // caso `animalName` (digitado a mao) e quem identifica o animal.
  animalId: string | null;
  animalName: string;
  requesterName: string;
  requesterPhone: string;
  date: string;
  veterinarian: string;
  examTypes: string[];
  price: string;
  notes: string;
  result: PurchaseExamResult;

  // Identificação
  examLocation?: string;
  ownerName?: string;
  trainingLevel?: string;
  purpose?: string;
  height?: string;
  registration?: string;
  passport?: string;

  hasAbnormalFindings?: boolean;
  checklistSections?: ChecklistSection[] | null;
  vitalSigns?: VitalSigns | null;

  musculoskeletalAssessment?: string;
  flexionTests?: FlexionTests | null;

  radiographsPerformed?: boolean;
  radiographAxialFindings?: RadiographAxialFindings | null;
  radiographLimbFindings?: RadiographLimbFindings | null;
  radiographObservation?: string | null;
  radiographFindingsRating?: string;
  ultrasoundFindingsRating?: string;

  mountedWork?: string;
  conclusion?: string | null;
  imagesLink?: string;

  veterinarianCrmv?: string;
}

export type NewPurchaseExamInput = Omit<PurchaseExam, 'id' | 'result'> & {
  result?: PurchaseExamResult;
};

/**
 * Formato que GET /purchase-exams (a listagem) devolve - só os campos que a
 * tela de lista usa. O protocolo completo (checklist, sinais vitais, achados
 * radiográficos etc.) só vem em GET /purchase-exams/:id, que é quando é
 * realmente exibido.
 */
export type PurchaseExamListItem = Pick<
  PurchaseExam,
  | 'id'
  | 'animalId'
  | 'animalName'
  | 'requesterName'
  | 'requesterPhone'
  | 'date'
  | 'veterinarian'
  | 'examTypes'
  | 'price'
  | 'result'
>;
