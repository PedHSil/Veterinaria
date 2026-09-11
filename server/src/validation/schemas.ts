/**
 * Schemas de validacao (Zod) para os corpos de requisicao das rotas de
 * escrita (POST/PUT). Alem de validar tipo/formato, o `z.object` por padrao
 * descarta qualquer campo que nao esteja explicitamente listado aqui - isso
 * fecha a brecha de "mass assignment" que existia antes (rotas faziam
 * `data: req.body` direto pro Prisma, aceitando qualquer campo extra que o
 * chamador mandasse).
 *
 * Os campos aqui espelham exatamente os campos dos models em
 * `prisma/schema.prisma` (menos id/relacoes/timestamps, que sao tratados a
 * parte em cada rota).
 *
 * Os `.max(...)` nos campos de texto livre evitam que alguem mande um
 * payload gigante (varios MB numa unica string) so pra sobrecarregar o
 * banco/servidor - sem isso, campos como "notes" aceitavam qualquer
 * tamanho.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

export const clientCreateSchema = z.object({
  name: z.string().min(1, "Informe o nome").max(200),
  responsible: z.string().max(200).default(""),
  phone: z.string().max(30).default(""),
  email: z.string().max(200).default(""),
  document: z.string().max(30).default(""),
  type: z.enum(["PESSOA_FISICA", "PESSOA_JURIDICA", "PROPRIEDADE_RURAL"]),
  city: z.string().max(150).default(""),
  state: z.string().max(150).default(""),
  address: z.string().max(300).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["ATIVO", "INATIVO"]).optional(),
});
export const clientUpdateSchema = clientCreateSchema.partial();

// ---------------------------------------------------------------------------
// Animais
// ---------------------------------------------------------------------------

export const animalCreateSchema = z.object({
  // Um animal pode ter mais de um dono - por isso uma lista de ids em vez de
  // um clientId unico.
  ownerIds: z.array(z.string()).min(1, "Selecione ao menos um dono").max(20),
  name: z.string().min(1, "Informe o nome").max(200),
  identification: z.string().max(100).default(""),
  // A clinica atende so equinos - fixo, nao ha mais outra opcao selecionavel.
  species: z.enum(["EQUINO"]).default("EQUINO"),
  breed: z.string().max(150).default(""),
  sex: z.string().max(30).default(""),
  birthDate: z.string().max(30).default(""),
  weight: z.string().max(30).default(""),
  color: z.string().max(100).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["ATIVO", "INATIVO"]).optional(),
});
export const animalUpdateSchema = animalCreateSchema.partial();

// ---------------------------------------------------------------------------
// Visitas
// ---------------------------------------------------------------------------

export const visitCreateSchema = z.object({
  clientId: z.string().min(1, "Informe o cliente"),
  date: z.string().min(1, "Informe a data").max(30),
  time: z.string().max(30).default(""),
  type: z.string().max(150).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["AGENDADA", "ABERTA", "FINALIZADA", "CANCELADA"]).optional(),
  animalIds: z.array(z.string()).max(200).optional(),
});
export const visitUpdateSchema = visitCreateSchema.partial();

// ---------------------------------------------------------------------------
// Receitas (prescricoes)
// ---------------------------------------------------------------------------

const medicationInputSchema = z.object({
  name: z.string().max(200).default(""),
  dosage: z.string().max(200).default(""),
  frequency: z.string().max(200).default(""),
  duration: z.string().max(200).default(""),
  instructions: z.string().max(1000).default(""),
});

export const prescriptionCreateSchema = z.object({
  clientId: z.string().min(1, "Informe o cliente"),
  animalId: z.string().min(1, "Informe o animal"),
  visitId: z.string().nullish(),
  date: z.string().min(1, "Informe a data").max(30),
  veterinarian: z.string().max(150).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["ATIVA", "FINALIZADA", "CANCELADA"]).optional(),
  medications: z.array(medicationInputSchema).max(100).optional(),
});
export const prescriptionUpdateSchema = prescriptionCreateSchema.partial();

// ---------------------------------------------------------------------------
// Exames de compra
// ---------------------------------------------------------------------------

const checklistRowSchema = z.object({
  label: z.string().max(300),
  normal: z.boolean(),
  note: z.string().max(1000),
});
const checklistGroupSchema = z.object({
  group: z.string().max(200).optional(),
  rows: z.array(checklistRowSchema).max(200),
});
const checklistSectionSchema = z.object({
  title: z.string().max(200),
  groups: z.array(checklistGroupSchema).max(100),
});

const cardiacExamSchema = z.object({
  frequencia: z.string().max(300),
  ritmoSinusal: z.string().max(300),
  pulso: z.string().max(300),
  obs: z.string().max(1000),
  exameComplementares: z.string().max(1000),
  aposExercicio: z.string().max(300),
});
const respiratoryExamSchema = z.object({
  narinas: z.string().max(300),
  linfonodos: z.string().max(300),
  frequencia: z.string().max(300),
  auscultacao: z.string().max(300),
  tosseEspontanea: z.string().max(300),
  respiracaoRepouso: z.string().max(300),
  respiracaoAposExercicio: z.string().max(300),
});
const vitalSignsSchema = z.object({
  cardiac: cardiacExamSchema,
  respiratory: respiratoryExamSchema,
});

const flexionTestEntrySchema = z.object({
  flexion: z.string().max(200),
  trotAfter: z.string().max(200),
});

export const purchaseExamCreateSchema = z.object({
  animalId: z.string().min(1, "Informe o animal"),
  requesterName: z.string().min(1, "Informe o solicitante").max(200),
  requesterPhone: z.string().max(30).default(""),
  date: z.string().min(1, "Informe a data").max(30),
  veterinarian: z.string().max(150).default(""),
  examTypes: z.array(z.string().max(150)).max(50).default([]),
  price: z.string().max(30).default("0"),
  notes: z.string().max(5000).default(""),
  result: z.enum(["PENDENTE", "APROVADO", "REPROVADO"]).optional(),

  examLocation: z.string().max(200).optional(),
  ownerName: z.string().max(200).optional(),
  trainingLevel: z.string().max(150).optional(),
  purpose: z.string().max(200).optional(),
  height: z.string().max(30).optional(),
  registration: z.string().max(100).optional(),
  passport: z.string().max(100).optional(),

  hasAbnormalFindings: z.boolean().optional(),
  checklistSections: z.array(checklistSectionSchema).max(100).nullish(),
  vitalSigns: vitalSignsSchema.nullish(),

  musculoskeletalAssessment: z.string().max(3000).optional(),
  flexionTests: z.record(z.string().max(100), flexionTestEntrySchema).nullish(),

  radiographsPerformed: z.boolean().optional(),
  radiographAxialFindings: z.record(z.string().max(100), z.string().max(1000)).nullish(),
  radiographLimbFindings: z.record(z.string().max(100), z.string().max(1000)).nullish(),
  radiographObservation: z.string().max(3000).nullish(),
  radiographFindingsRating: z.string().max(150).optional(),
  ultrasoundFindingsRating: z.string().max(150).optional(),

  mountedWork: z.string().max(3000).optional(),
  conclusion: z.string().max(5000).nullish(),
  imagesLink: z.string().max(1000).optional(),

  veterinarianCrmv: z.string().max(50).optional(),
});
export const purchaseExamUpdateSchema = purchaseExamCreateSchema.partial();

// ---------------------------------------------------------------------------
// Estoque
// ---------------------------------------------------------------------------

export const inventoryItemCreateSchema = z.object({
  name: z.string().min(1, "Informe o nome").max(200),
  category: z.enum(["MEDICAMENTO", "VACINA", "MATERIAL", "OUTRO"]),
  unit: z.string().max(30).default(""),
  quantity: z.number().int().min(0),
  minQuantity: z.number().int().min(0),
  expirationDate: z.string().max(30).default(""),
  supplier: z.string().max(200).default(""),
  notes: z.string().max(5000).default(""),
  purchasePrice: z.string().max(30).optional(),
  salePrice: z.string().max(30).optional(),
});
export const inventoryItemUpdateSchema = inventoryItemCreateSchema.partial();

// ---------------------------------------------------------------------------
// Compras
// ---------------------------------------------------------------------------

const purchaseItemInputSchema = z.object({
  inventoryItemId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.string().max(30),
});

export const purchaseCreateSchema = z.object({
  supplier: z.string().min(1, "Informe o fornecedor").max(200),
  date: z.string().min(1, "Informe a data").max(30),
  notes: z.string().max(5000).default(""),
  status: z.enum(["PENDENTE", "RECEBIDA", "CANCELADA"]).optional(),
  items: z.array(purchaseItemInputSchema).max(500).optional(),
});
export const purchaseUpdateSchema = purchaseCreateSchema.partial();

// ---------------------------------------------------------------------------
// Financeiro
// ---------------------------------------------------------------------------

export const transactionCreateSchema = z.object({
  type: z.enum(["RECEITA", "DESPESA"]),
  description: z.string().max(500).default(""),
  amount: z.string().min(1, "Informe o valor").max(30),
  dueDate: z.string().min(1, "Informe o vencimento").max(30),
  clientId: z.string().nullish(),
  notes: z.string().max(5000).default(""),
  status: z.enum(["PENDENTE", "PAGO", "ATRASADO"]).optional(),
});
export const transactionUpdateSchema = transactionCreateSchema.partial();

// ---------------------------------------------------------------------------
// Cobrancas avulsas (ex: acompanhamento em campeonato, parcelavel)
// ---------------------------------------------------------------------------

const chargeItemInputSchema = z.object({
  animalId: z.string().min(1, "Informe o animal"),
  value: z
    .string()
    .min(1, "Informe o valor")
    .max(30)
    .refine((value) => Number(value) > 0, "Informe um valor positivo"),
});

export const chargeCreateSchema = z.object({
  title: z.string().min(1, "Informe o titulo da cobranca").max(200),
  clientId: z.string().min(1, "Informe o cliente"),
  notes: z.string().max(5000).default(""),
  installmentsCount: z.number().int().min(1, "Minimo de 1 parcela").max(36, "Maximo de 36 parcelas"),
  firstDueDate: z.string().min(1, "Informe o vencimento da primeira parcela").max(30),
  items: z.array(chargeItemInputSchema).min(1, "Adicione ao menos um animal").max(50),
});

// Preenchimento (pelo admin) do valor de um servico deixado pendente pelo
// veterinario num atendimento. Pode ja vir com o parcelamento (mesmo padrao
// de Charge): quando installmentsCount > 1, o valor e dividido em N
// parcelas mensais a partir de firstDueDate.
export const attendanceServiceValueSchema = z.object({
  value: z
    .string()
    .min(1, "Informe o valor")
    .max(30)
    .refine((value) => Number(value) >= 0, "Informe um valor valido"),
  installmentsCount: z.number().int().min(1, "Minimo de 1 parcela").max(36, "Maximo de 36 parcelas").optional(),
  firstDueDate: z.string().max(30).optional(),
});

// ---------------------------------------------------------------------------
// Autenticacao
// ---------------------------------------------------------------------------

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Informe a senha atual").max(200),
  newPassword: z
    .string()
    .min(8, "A nova senha deve ter pelo menos 8 caracteres")
    .max(200, "Senha muito longa"),
});
