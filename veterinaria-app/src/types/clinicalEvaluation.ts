// Avaliação clínica (laudo independente) - ver pages/clinical-evaluations e
// server/src/routes/clinicalEvaluations.ts.

/** Um campo do laudo: rótulo + texto livre ("ok" ou a alteração). */
export interface EvalField {
  label: string;
  value: string;
}

/** Grupo de campos dentro de uma seção (ex: "Palpações", "Flexões"). */
export interface EvalGroup {
  /** Sub-cabeçalho do grupo. Omitido quando a seção não tem sub-grupos. */
  group?: string;
  fields: EvalField[];
}

export interface EvalSection {
  title: string;
  groups: EvalGroup[];
}

export interface ClinicalEvaluation {
  id: string;
  // Nulo quando o animal ainda não está cadastrado - aí `animalName`
  // (digitado) identifica o animal.
  animalId: string | null;
  animalName: string;
  date: string;
  veterinarian: string;
  veterinarianCrmv: string;
  // Cabeçalho do laudo (snapshot: vale pro animal não cadastrado e pro dia).
  ownerName: string;
  age: string;
  breed: string;
  coat: string;
  registration: string;
  weight: string;
  sections: EvalSection[] | null;
  notes: string;
}

export type NewClinicalEvaluationInput = Omit<ClinicalEvaluation, 'id'>;

/** O que GET /clinical-evaluations (a listagem) devolve - só o cabeçalho. */
export type ClinicalEvaluationListItem = Pick<
  ClinicalEvaluation,
  'id' | 'animalId' | 'animalName' | 'date' | 'veterinarian' | 'ownerName'
>;
