import type {
  ChecklistSection,
  FlexionTests,
  RadiographAxialFindings,
  RadiographLimbFindings,
  VitalSigns,
} from '../types/purchaseExam';

/**
 * Estrutura e ordem das seções do "Protocolo de Exame de Compra" da clínica -
 * usada tanto para popular o formulário de um exame novo (checklistSections)
 * quanto, no back-end, para desenhar o PDF na mesma ordem (ver
 * server/src/pdf/purchaseExamPdf.ts, que mantém uma cópia equivalente).
 */
export function createDefaultChecklistSections(): ChecklistSection[] {
  return [
    {
      title: 'Exame Geral e Clínico',
      groups: [
        {
          rows: [
            'Comportamento',
            'Expressão',
            'Aprumos',
            'Conformação',
            'Estado Nutricional',
            'Pele e Pelos',
            'Mucosas',
            'Nódulos Linfáticos',
            'Olhos',
            'Boca',
            'Coprofagia',
            'Aerofagia',
          ].map((label) => ({ label, normal: true, note: '' })),
        },
      ],
    },
    {
      title: 'Sistema Digestivo',
      groups: [{ rows: [{ label: 'Exame Externo', normal: true, note: '' }] }],
    },
    {
      title: 'Sistema Urogenital',
      groups: [{ rows: [{ label: 'Exame Externo', normal: true, note: '' }] }],
    },
    {
      title: 'Sistema Nervoso',
      groups: [
        {
          rows: ['Tonus da Cauda', 'Reflexos Posturais', 'Coordenação'].map((label) => ({
            label,
            normal: true,
            note: '',
          })),
        },
      ],
    },
    {
      title: 'Inspeção, Palpação e Percussão',
      groups: [
        {
          rows: [
            'Cabeça',
            'Pescoço',
            'Cervelha',
            'Coluna',
            'Garupa',
            'Anterior Esquerdo',
            'Anterior Direito',
            'Posterior Esquerdo',
            'Posterior Direito',
          ].map((label) => ({ label, normal: true, note: '' })),
        },
      ],
    },
    {
      title: 'Cascos Anteriores e Posteriores',
      groups: [
        {
          rows: [
            'Qualidade dos Cascos',
            'Altura dos Talões',
            'Desenvolvimento Ranilhas',
            'Percussão do Casco',
            'Inspeção do Casco',
            'Tamanho e Formato',
            'Ferrageamento',
          ].map((label) => ({ label, normal: true, note: '' })),
        },
      ],
    },
    {
      title: 'Andadura',
      groups: [
        {
          group: 'Passo no Duro',
          rows: ['Linha Reta', 'Pequeno Círculo a Esquerda', 'Pequeno Círculo a Direita'].map(
            (label) => ({ label, normal: true, note: '' }),
          ),
        },
        {
          group: 'Trote no Duro',
          rows: ['Linha Reta', 'Pequeno Círculo a Esquerda', 'Pequeno Círculo a Direita'].map(
            (label) => ({ label, normal: true, note: '' }),
          ),
        },
        {
          group: 'Passo no Mole',
          rows: ['Pequeno Círculo a Esquerda', 'Pequeno Círculo a Direita'].map((label) => ({
            label,
            normal: true,
            note: '',
          })),
        },
        {
          group: 'Trote no Mole',
          rows: ['Pequeno Círculo a Esquerda', 'Pequeno Círculo a Direita'].map((label) => ({
            label,
            normal: true,
            note: '',
          })),
        },
        {
          group: 'Galope no Mole',
          rows: ['Pequeno Círculo a Esquerda', 'Pequeno Círculo a Direita'].map((label) => ({
            label,
            normal: true,
            note: '',
          })),
        },
      ],
    },
  ];
}

export function createDefaultVitalSigns(): VitalSigns {
  return {
    cardiac: {
      frequencia: '',
      ritmoSinusal: '',
      pulso: '',
      obs: '',
      exameComplementares: '',
      aposExercicio: '',
    },
    respiratory: {
      narinas: '',
      linfonodos: '',
      frequencia: '',
      auscultacao: '',
      tosseEspontanea: '',
      respiracaoRepouso: '',
      respiracaoAposExercicio: '',
    },
  };
}

/** Membros e articulações avaliados nos testes de flexão (ordem fixa, igual ao PDF). */
export const FLEXION_LIMBS: { limb: string; joints: string[] }[] = [
  {
    limb: 'Anterior Direito',
    joints: ['Interfalangeana distal', 'Interfalangeana proximal', 'Boleto', 'Carpo', 'Escapuloumeral'],
  },
  {
    limb: 'Anterior Esquerdo',
    joints: ['Interfalangeana distal', 'Interfalangeana proximal', 'Boleto', 'Carpo', 'Escapuloumeral'],
  },
  {
    limb: 'Posterior Direito',
    joints: ['Interfalangeana distal', 'Interfalangeana proximal', 'Boleto', 'Jarrete', 'Rótula', 'Coxofemoral'],
  },
  {
    limb: 'Posterior Esquerdo',
    joints: ['Interfalangeana distal', 'Interfalangeana proximal', 'Boleto', 'Jarrete', 'Rótula', 'Coxofemoral'],
  },
];

export function flexionKey(limb: string, joint: string): string {
  return `${limb}|${joint}`;
}

export function createDefaultFlexionTests(): FlexionTests {
  const tests: FlexionTests = {};

  for (const { limb, joints } of FLEXION_LIMBS) {
    for (const joint of joints) {
      tests[flexionKey(limb, joint)] = { flexion: 'OK', trotAfter: 'OK' };
    }
  }

  return tests;
}

/** Regiões axiais avaliadas no raio-X (sem grau, só observação livre). */
export const RADIOGRAPH_AXIAL_REGIONS = ['Dente', 'Nuca', 'Cervical', 'Torácica', 'Lombar'];

export function createDefaultRadiographAxialFindings(): RadiographAxialFindings {
  return Object.fromEntries(RADIOGRAPH_AXIAL_REGIONS.map((region) => [region, '']));
}

/** Estruturas avaliadas por radiografia nos membros (grupo anterior x posterior, cada um com lado E/D). */
export const RADIOGRAPH_LIMB_GROUPS: { limbGroup: string; structures: string[] }[] = [
  {
    limbGroup: 'Membros Anteriores',
    structures: [
      'Osso Navicular',
      'Falange Distal',
      'Falange Media',
      'Falange Proximal',
      'Sesamóides Proximais',
      'Boleto',
      'Carpo',
      'Escapuloumeral',
    ],
  },
  {
    limbGroup: 'Membros Posteriores',
    structures: [
      'Osso Navicular',
      'Falange Distal',
      'Falange Media',
      'Falange Proximal',
      'Sesamóides Proximais',
      'Boleto',
      'Curvilhão',
      'Rótula',
    ],
  },
];

export const RADIOGRAPH_SIDES = ['E', 'D'];

export function radiographLimbKey(limbGroup: string, side: string, structure: string): string {
  return `${limbGroup}|${side}|${structure}`;
}

export function createDefaultRadiographLimbFindings(): RadiographLimbFindings {
  const findings: RadiographLimbFindings = {};

  for (const { limbGroup, structures } of RADIOGRAPH_LIMB_GROUPS) {
    for (const side of RADIOGRAPH_SIDES) {
      for (const structure of structures) {
        findings[radiographLimbKey(limbGroup, side, structure)] = '';
      }
    }
  }

  return findings;
}

export const MUSCULOSKELETAL_OPTIONS = ['Bom', 'Satisfatório', 'Moderado', 'Insatisfatório'];

export const RADIOGRAPH_RATING_OPTIONS = [
  'Bom',
  'Satisfatório',
  'Moderado',
  'Insatisfatório',
  'Aceitável',
  'Alto Risco',
  'Não Aceitável',
  'Não Realizado',
];
