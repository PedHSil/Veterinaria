import type { EvalSection } from '../types/clinicalEvaluation';

/**
 * Estrutura e ordem das seções da Avaliação Clínica da clínica - usada para
 * popular um laudo novo e, no back-end (server/src/pdf/clinicalEvaluationPdf.ts),
 * para desenhar o PDF na mesma ordem. Cada campo é rótulo + texto livre
 * (a vet digita "ok" ou a alteração observada).
 */
const fields = (labels: string[]) => labels.map((label) => ({ label, value: '' }));

const PALPACOES_ANTERIOR = [
  'Tendões Flexores e Extensores',
  'Ligamento Suspensor',
  'Escápula',
  'Antebraço',
  'Boleto',
  'Quartela',
  'Casco',
  'Ranilha',
  'Sola',
  'Coroa',
];
const FLEXOES_ANTERIOR = ['Interfalangeanas', 'Boleto', 'Carpo', 'Escapuloumeral'];

const PALPACOES_POSTERIOR = [
  'Tendões Flexores e Extensores',
  'Ligamento Suspensor',
  'Curvilhão',
  'Rótula',
  'Boleto',
  'Quartela',
  'Casco',
  'Ranilha',
  'Sola',
  'Coroa',
];
const FLEXOES_POSTERIOR = ['Interfalangeanas', 'Boleto', 'Curvilhão', 'Rótula'];

function limbSection(title: string, palpacoes: string[], flexoes: string[]): EvalSection {
  return {
    title,
    groups: [
      { group: 'Palpações', fields: fields(palpacoes) },
      { group: 'Flexões', fields: fields(flexoes) },
    ],
  };
}

export function createDefaultClinicalSections(): EvalSection[] {
  return [
    {
      title: 'Exame Clínico',
      groups: [
        {
          fields: fields([
            'Estado geral',
            'Estado físico',
            'Olhos',
            'Pavilhão Auricular',
            'Mucosa oral',
            'Dentição',
            'Linfonodos Submandibulares',
            'Tireóides',
            'Palpação da Nuca',
            'Palpação Braquiocefálico',
            'Pescoço',
          ]),
        },
      ],
    },
    {
      title: 'Passo',
      groups: [{ fields: fields(['Linha reta', 'Círculo']) }],
    },
    {
      title: 'Trote',
      groups: [
        {
          fields: fields([
            'Linha reta piso firme',
            'Círculo para direita piso firme',
            'Círculo para esquerda piso firme',
          ]),
        },
      ],
    },
    limbSection('Membro Anterior Direito', PALPACOES_ANTERIOR, FLEXOES_ANTERIOR),
    limbSection('Membro Anterior Esquerdo', PALPACOES_ANTERIOR, FLEXOES_ANTERIOR),
    limbSection('Membro Posterior Direito', PALPACOES_POSTERIOR, FLEXOES_POSTERIOR),
    limbSection('Membro Posterior Esquerdo', PALPACOES_POSTERIOR, FLEXOES_POSTERIOR),
    {
      title: 'Coluna',
      groups: [{ fields: fields(['Torácica', 'Lombar', 'Garupas']) }],
    },
    {
      // Campo único (texto livre) - o rótulo vazio vira um textarea grande.
      title: 'Teste Neurológico',
      groups: [{ fields: [{ label: '', value: '' }] }],
    },
  ];
}
