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
 *
 * ---------------------------------------------------------------------------
 * POR QUE OS SCHEMAS DE UPDATE NAO SAO MAIS `xxxCreateSchema.partial()`
 * ---------------------------------------------------------------------------
 *
 * Cada schema de UPDATE aqui e escrito por extenso, em vez de derivado do
 * schema de CREATE com `.partial()`. Isso corrige um bug real de perda de
 * dado, nao e so estilo.
 *
 * `.partial()` faz o Zod aceitar a AUSENCIA de qualquer campo - mas um campo
 * com `.default(x)` continua aplicando esse default no resultado do parse
 * mesmo quando a chave esta ausente do corpo da requisicao. Ou seja,
 * `.partial()` nao desliga o `.default()` de cada campo, so torna a
 * PRESENCA do campo opcional; a chave ausente ainda vira `x` na saida.
 *
 * Isso e catastrofico pra um PUT parcial de verdade - por exemplo, o botao
 * "Ativar/Desativar" de um cliente manda so `{ status: "INATIVO" }`. Com
 * `clientUpdateSchema = clientCreateSchema.partial()`, o corpo validado que
 * a rota repassa pro Prisma (`data: req.body`) virava:
 *
 *   { status: "INATIVO", responsible: "", phone: "", email: "",
 *     document: "", city: "", state: "", address: "", notes: "",
 *     monthlyFee: "0" }
 *
 * ou seja, TODO campo com default no schema de create era reescrito pro
 * valor vazio a cada clique - apagando telefone, endereco e mensalidade de
 * um cliente so por ativar/desativar ele. O mesmo valia pro botao "Marcar
 * como pago" de uma transacao (`{ status: "PAGO" }`), que apagava descricao
 * e observacoes.
 *
 * A correcao: o schema de update lista os mesmos campos do de create, SEM
 * nenhum `.default(...)`. Um campo omitido do corpo fica genuinamente
 * ausente no resultado do parse, e a rota (`data: <corpo validado>`) nao
 * toca naquela coluna no Prisma - exatamente o comportamento esperado de um
 * PUT parcial.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Tipos basicos reaproveitados
// ---------------------------------------------------------------------------

/**
 * Datas ficam gravadas como texto "AAAA-MM-DD" no banco. Isso funciona
 * (ordenacao e filtro por periodo comparam texto, e "2026-01-05" < "2026-02-01"
 * como texto tambem), mas SO se toda data tiver exatamente esse formato - uma
 * data "5/1/2026" ou "ontem" passava antes e quebrava filtros, relatorio por
 * periodo e o calculo de parcelas (addMonths gerava "Invalid Date" -> 500).
 */
function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const isoDate = (message = "Informe uma data valida (AAAA-MM-DD)") =>
  z.string().refine(isValidIsoDate, message);

/** Data opcional: aceita vazio ("") ou uma data valida. */
export const optionalIsoDate = () =>
  z.string().refine((value) => value === "" || isValidIsoDate(value), "Informe uma data valida (AAAA-MM-DD)");

/**
 * Valores em R$ tambem sao texto no banco. Antes qualquer texto passava
 * ("abc", "1.234,56") e virava NaN/0 silenciosamente nos totais. Aceita so
 * numero decimal com ponto: "150", "150.5", "150.50".
 */
const MONEY_REGEX = /^\d{1,12}(\.\d{1,4})?$/;
export const money = (message = "Informe um valor valido") => z.string().regex(MONEY_REGEX, message);
export const positiveMoney = (message = "Informe um valor valido") =>
  money(message).refine((value) => Number(value) > 0, message);
/** Valor opcional: vazio vira "0". */
export const optionalMoney = () =>
  z
    .string()
    .refine((value) => value === "" || MONEY_REGEX.test(value), "Informe um valor valido")
    .transform((value) => (value === "" ? "0" : value));

const httpUrlOrEmpty = z
  .string()
  .max(1000)
  .refine((value) => value === "" || /^https?:\/\//i.test(value.trim()), "Informe um link http(s) valido");

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

const closingDaySchema = z.number().int().min(1, "Dia de fechamento invalido").max(31, "Dia de fechamento invalido").nullable();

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
  // Mensalidade do cliente foi descontinuada (agora so por animal) - campo
  // ainda aceito por compatibilidade, mas a tela nao manda mais.
  monthlyFee: optionalMoney().default("0"),
  // Dia do mes em que o periodo de cobranca do cliente fecha (10, 15, 30...)
  // - null = fim do mes. Ver Client.closingDay.
  closingDay: closingDaySchema.default(null),
});
export const clientUpdateSchema = z
  .object({
    name: z.string().min(1, "Informe o nome").max(200),
    responsible: z.string().max(200),
    phone: z.string().max(30),
    email: z.string().max(200),
    document: z.string().max(30),
    type: z.enum(["PESSOA_FISICA", "PESSOA_JURIDICA", "PROPRIEDADE_RURAL"]),
    city: z.string().max(150),
    state: z.string().max(150),
    address: z.string().max(300),
    notes: z.string().max(5000),
    status: z.enum(["ATIVO", "INATIVO"]).optional(),
    monthlyFee: optionalMoney(),
    closingDay: closingDaySchema,
  })
  .partial();

// ---------------------------------------------------------------------------
// Animais
// ---------------------------------------------------------------------------

export const animalCreateSchema = z.object({
  // Um animal pode ter mais de um dono - por isso uma lista de ids em vez de
  // um clientId unico.
  ownerIds: z.array(z.string()).max(20).default([]),
  name: z.string().min(1, "Informe o nome").max(200),
  identification: z.string().max(100).default(""),
  // A clinica atende so equinos - fixo, nao ha mais outra opcao selecionavel.
  species: z.enum(["EQUINO"]).default("EQUINO"),
  breed: z.string().max(150).default(""),
  sex: z.string().max(30).default(""),
  birthDate: z.string().max(30).default(""),
  weight: z.string().max(30).default(""),
  color: z.string().max(100).default(""),
  haras: z.string().max(150).default(""),
  chip: z.string().max(60).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["ATIVO", "INATIVO"]).optional(),
  // Mensalidade por animal - "0" = sem mensalidade (ver Animal.monthlyFee).
  monthlyFee: optionalMoney().default("0"),
});
export const animalUpdateSchema = z
  .object({
    ownerIds: z.array(z.string()).max(20),
    name: z.string().min(1, "Informe o nome").max(200),
    identification: z.string().max(100),
    species: z.enum(["EQUINO"]),
    breed: z.string().max(150),
    sex: z.string().max(30),
    birthDate: z.string().max(30),
    weight: z.string().max(30),
    color: z.string().max(100),
    haras: z.string().max(150),
    chip: z.string().max(60),
    notes: z.string().max(5000),
    status: z.enum(["ATIVO", "INATIVO"]).optional(),
    monthlyFee: optionalMoney(),
  })
  .partial();

// ---------------------------------------------------------------------------
// Visitas
// ---------------------------------------------------------------------------

export const visitCreateSchema = z.object({
  clientId: z.string().min(1, "Informe o cliente"),
  date: isoDate(),
  time: z.string().max(30).default(""),
  type: z.string().max(150).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["AGENDADA", "ABERTA", "FINALIZADA", "CANCELADA"]).optional(),
  animalIds: z.array(z.string()).max(200).optional(),
});
export const visitUpdateSchema = z
  .object({
    clientId: z.string().min(1, "Informe o cliente"),
    date: isoDate(),
    time: z.string().max(30),
    type: z.string().max(150),
    notes: z.string().max(5000),
    status: z.enum(["AGENDADA", "ABERTA", "FINALIZADA", "CANCELADA"]).optional(),
    animalIds: z.array(z.string()).max(200).optional(),
  })
  .partial();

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
  date: isoDate(),
  veterinarian: z.string().max(150).default(""),
  notes: z.string().max(5000).default(""),
  status: z.enum(["ATIVA", "FINALIZADA", "CANCELADA"]).optional(),
  medications: z.array(medicationInputSchema).max(100).optional(),
});
export const prescriptionUpdateSchema = z
  .object({
    clientId: z.string().min(1, "Informe o cliente"),
    animalId: z.string().min(1, "Informe o animal"),
    visitId: z.string().nullish(),
    date: isoDate(),
    veterinarian: z.string().max(150),
    notes: z.string().max(5000),
    status: z.enum(["ATIVA", "FINALIZADA", "CANCELADA"]).optional(),
    medications: z.array(medicationInputSchema).max(100).optional(),
  })
  .partial();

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

// Campos do protocolo que nao tem `.default(...)` no schema de create (sao
// todos `.optional()`/`.nullish()`) - reaproveitados como estao nos dois
// schemas, ja que so os campos COM default precisam de uma versao separada
// no update (ver comentario no topo do arquivo).
const purchaseExamProtocolFields = {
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
  imagesLink: httpUrlOrEmpty.optional(),

  veterinarianCrmv: z.string().max(50).optional(),
};

// animalId agora e opcional: o animal examinado pode ainda nao estar
// cadastrado na plataforma. Quando ausente, `animalName` (digitado a mao)
// e quem identifica o animal - o `.refine` abaixo exige pelo menos um dos
// dois no CREATE. `.nullish()` (em vez de so `.optional()`) permite tambem
// mandar `animalId: null` explicitamente num PUT, pra trocar de "animal
// cadastrado" pra "nome digitado" numa edicao.
export const purchaseExamCreateSchema = z
  .object({
    animalId: z.string().min(1).nullish(),
    animalName: z.string().max(200).default(""),
    requesterName: z.string().min(1, "Informe o solicitante").max(200),
    requesterPhone: z.string().max(30).default(""),
    date: isoDate(),
    veterinarian: z.string().max(150).default(""),
    examTypes: z.array(z.string().max(150)).max(50).default([]),
    price: optionalMoney().default("0"),
    notes: z.string().max(5000).default(""),
    result: z.enum(["PENDENTE", "APROVADO", "REPROVADO"]).optional(),
    ...purchaseExamProtocolFields,
  })
  .refine((data) => Boolean(data.animalId) || data.animalName.trim() !== "", {
    message: "Selecione um animal cadastrado ou informe o nome do animal",
    path: ["animalName"],
  });
export const purchaseExamUpdateSchema = z
  .object({
    animalId: z.string().min(1).nullish(),
    animalName: z.string().max(200),
    requesterName: z.string().min(1, "Informe o solicitante").max(200),
    requesterPhone: z.string().max(30),
    date: isoDate(),
    veterinarian: z.string().max(150),
    examTypes: z.array(z.string().max(150)).max(50),
    price: optionalMoney(),
    notes: z.string().max(5000),
    result: z.enum(["PENDENTE", "APROVADO", "REPROVADO"]).optional(),
    ...purchaseExamProtocolFields,
  })
  .partial();

// ---------------------------------------------------------------------------
// Avaliacao clinica
// ---------------------------------------------------------------------------

const evalFieldSchema = z.object({
  label: z.string().max(200),
  value: z.string().max(4000),
});
const evalGroupSchema = z.object({
  group: z.string().max(200).optional(),
  fields: z.array(evalFieldSchema).max(100),
});
const evalSectionSchema = z.object({
  title: z.string().max(200),
  groups: z.array(evalGroupSchema).max(50),
});

const clinicalEvaluationFields = {
  animalName: z.string().max(200).default(""),
  date: isoDate(),
  veterinarian: z.string().max(150).default(""),
  veterinarianCrmv: z.string().max(100).default(""),
  ownerName: z.string().max(200).default(""),
  age: z.string().max(100).default(""),
  breed: z.string().max(150).default(""),
  coat: z.string().max(150).default(""),
  registration: z.string().max(150).default(""),
  weight: z.string().max(50).default(""),
  sections: z.array(evalSectionSchema).max(50).nullish(),
  notes: z.string().max(10000).default(""),
};

export const clinicalEvaluationCreateSchema = z
  .object({
    animalId: z.string().min(1).nullish(),
    ...clinicalEvaluationFields,
  })
  .refine((data) => Boolean(data.animalId) || data.animalName.trim() !== "", {
    message: "Selecione um animal cadastrado ou informe o nome do animal",
    path: ["animalName"],
  });

export const clinicalEvaluationUpdateSchema = z
  .object({
    animalId: z.string().min(1).nullish(),
    ...clinicalEvaluationFields,
  })
  .partial();

// ---------------------------------------------------------------------------
// Estoque
// ---------------------------------------------------------------------------

// quantity e number() simples (nao .int()) pra suportar uso fracionado de
// medicamentos (ex: 0.75 ml) - ver AttendanceSupply.quantity/comentario no
// schema. Pode ficar negativo depois de um atendimento usar mais do que o
// disponivel (ver rota PUT /visits/:id/attendance/:animalId) - por isso nao
// tem .min(0) aqui (um ADMIN so nao pode CRIAR/editar um item ja negativo
// manualmente, mas nada impede o valor ficar negativo via atendimento).
export const inventoryItemCreateSchema = z.object({
  name: z.string().min(1, "Informe o nome").max(200),
  category: z.enum(["MEDICAMENTO", "VACINA", "MATERIAL", "OUTRO"]),
  unit: z.string().max(30).default(""),
  quantity: z.number().min(0),
  minQuantity: z.number().int().min(0),
  expirationDate: optionalIsoDate().default(""),
  batchNumber: z.string().max(100).default(""),
  supplier: z.string().max(200).default(""),
  notes: z.string().max(5000).default(""),
  purchasePrice: optionalMoney().optional(),
  salePrice: optionalMoney().optional(),
});
export const inventoryItemUpdateSchema = z
  .object({
    name: z.string().min(1, "Informe o nome").max(200),
    category: z.enum(["MEDICAMENTO", "VACINA", "MATERIAL", "OUTRO"]),
    unit: z.string().max(30),
    quantity: z.number(),
    minQuantity: z.number().int().min(0),
    expirationDate: optionalIsoDate(),
    batchNumber: z.string().max(100),
    supplier: z.string().max(200),
    notes: z.string().max(5000),
    purchasePrice: optionalMoney().optional(),
    salePrice: optionalMoney().optional(),
  })
  .partial();

// ---------------------------------------------------------------------------
// Registrar compra (dentro de um item de estoque - ver src/routes/inventory.ts)
// ---------------------------------------------------------------------------

// "Compra" deixou de ser uma tela/pedido separado: agora e uma acao dentro
// do proprio item de estoque (POST /inventory/:id/purchases), que registra o
// historico (reaproveitando os models Purchase/PurchaseItem) e ja incrementa
// o estoque na mesma transacao - sem status pendente/recebida.
export const inventoryPurchaseCreateSchema = z.object({
  supplier: z.string().min(1, "Informe o fornecedor").max(200),
  date: isoDate(),
  quantity: z.number().int().positive("Informe uma quantidade valida"),
  unitPrice: positiveMoney(),
  notes: z.string().max(5000).default(""),
});

// ---------------------------------------------------------------------------
// Compras
// ---------------------------------------------------------------------------

const purchaseItemInputSchema = z.object({
  inventoryItemId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: money(),
});

export const purchaseCreateSchema = z.object({
  supplier: z.string().min(1, "Informe o fornecedor").max(200),
  date: isoDate(),
  notes: z.string().max(5000).default(""),
  status: z.enum(["PENDENTE", "RECEBIDA", "CANCELADA"]).optional(),
  items: z.array(purchaseItemInputSchema).max(500).optional(),
});
export const purchaseUpdateSchema = z
  .object({
    supplier: z.string().min(1, "Informe o fornecedor").max(200),
    date: isoDate(),
    notes: z.string().max(5000),
    status: z.enum(["PENDENTE", "RECEBIDA", "CANCELADA"]).optional(),
    items: z.array(purchaseItemInputSchema).max(500).optional(),
  })
  .partial();

// ---------------------------------------------------------------------------
// Financeiro
// ---------------------------------------------------------------------------

export const transactionCreateSchema = z.object({
  type: z.enum(["RECEITA", "DESPESA"]),
  description: z.string().max(500).default(""),
  amount: positiveMoney(),
  dueDate: isoDate("Informe o vencimento"),
  clientId: z.string().nullish(),
  notes: z.string().max(5000).default(""),
  status: z.enum(["PENDENTE", "PAGO", "ATRASADO"]).optional(),
});
export const transactionUpdateSchema = z
  .object({
    type: z.enum(["RECEITA", "DESPESA"]),
    description: z.string().max(500),
    amount: positiveMoney(),
    dueDate: isoDate("Informe o vencimento"),
    clientId: z.string().nullish(),
    notes: z.string().max(5000),
    status: z.enum(["PENDENTE", "PAGO", "ATRASADO"]).optional(),
  })
  .partial();

// ---------------------------------------------------------------------------
// Cobrancas avulsas (ex: acompanhamento em campeonato, parcelavel)
// ---------------------------------------------------------------------------

const chargeItemInputSchema = z.object({
  animalId: z.string().min(1, "Informe o animal"),
  value: positiveMoney("Informe um valor positivo"),
});

export const chargeCreateSchema = z.object({
  title: z.string().min(1, "Informe o titulo da cobranca").max(200),
  clientId: z.string().min(1, "Informe o cliente"),
  notes: z.string().max(5000).default(""),
  installmentsCount: z.number().int().min(1, "Minimo de 1 parcela").max(36, "Maximo de 36 parcelas"),
  firstDueDate: isoDate("Informe o vencimento da primeira parcela"),
  items: z.array(chargeItemInputSchema).min(1, "Adicione ao menos um animal").max(50),
});

// Preenchimento (pelo admin) do valor de um servico deixado pendente pelo
// veterinario num atendimento. Pode ja vir com o parcelamento (mesmo padrao
// de Charge): quando installmentsCount > 1, o valor e dividido em N
// parcelas mensais a partir de firstDueDate.
export const attendanceServiceValueSchema = z.object({
  value: money(),
  installmentsCount: z.number().int().min(1, "Minimo de 1 parcela").max(36, "Maximo de 36 parcelas").optional(),
  firstDueDate: optionalIsoDate().optional(),
});

// Preenchimento (pelo admin) do valor em R$ de uma quilometragem rodada
// pendente - ver rota PATCH /visits/:id/attendance/:animalId/km/:serviceId.
// Nao tem parcelamento proprio: o valor e somado direto ao servico de
// destino (targetServiceId), que mantem o parcelamento que ja tinha.
export const attendanceKmValueSchema = z.object({
  value: positiveMoney(),
  targetServiceId: z.string().min(1, "Escolha um servico para somar o valor"),
});

// ---------------------------------------------------------------------------
// Catalogo de servicos com valor fixo
// ---------------------------------------------------------------------------

export const serviceCatalogCreateSchema = z.object({
  name: z.string().min(1, "Informe o nome do servico").max(200),
  price: positiveMoney(),
  active: z.boolean().default(true),
});
export const serviceCatalogUpdateSchema = z
  .object({
    name: z.string().min(1, "Informe o nome do servico").max(200),
    price: positiveMoney(),
    active: z.boolean(),
  })
  .partial();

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

export const loginSchema = z.object({
  email: z.string().min(1, "Informe e-mail e senha").max(200),
  password: z.string().min(1, "Informe e-mail e senha").max(200),
});

// ---------------------------------------------------------------------------
// Usuarios do sistema (so ADMIN gerencia - ver app.ts)
// ---------------------------------------------------------------------------

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Informe um e-mail valido");

// Mesmo minimo de 8 caracteres da troca de senha pelo proprio usuario - antes
// a criacao exigia 6 e a edicao por um admin nao exigia nada (aceitava "1").
const passwordSchema = z.string().min(8, "A senha deve ter pelo menos 8 caracteres").max(200);

export const userCreateSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome").max(200),
  email: emailSchema,
  phone: z.string().max(30).default(""),
  role: z.enum(["ADMIN", "VETERINARIO"]),
  active: z.boolean().default(true),
  password: passwordSchema,
});
export const userUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(200),
    email: emailSchema,
    phone: z.string().max(30),
    role: z.enum(["ADMIN", "VETERINARIO"]),
    active: z.boolean(),
    // Vazio = "nao trocar a senha" (o formulario de edicao manda "" quando o
    // campo fica em branco).
    password: z.union([z.literal(""), passwordSchema]),
  })
  .partial();

// ---------------------------------------------------------------------------
// Atendimento por animal (PUT /visits/:id/attendance/:animalId)
// ---------------------------------------------------------------------------

// Era a unica rota de escrita sem validacao nenhuma: `quantity` em texto era
// concatenada em vez de somada ("0" + "5" = "05"), texto livre nao tinha
// limite de tamanho e um `services` que nao fosse lista derrubava a rota.
const attendanceServiceInputSchema = z.object({
  // Presente quando o servico ja existe no banco - e o que permite ao
  // servidor preservar valor, parcelas e lancamentos (inclusive o status de
  // pagamento) de um servico que nao mudou, em vez de recriar tudo.
  id: z.string().max(100).nullish(),
  description: z.string().max(500),
  value: z.string().max(30).nullish(),
  installmentsCount: z.number().int().min(1).max(36).nullish(),
  firstDueDate: optionalIsoDate().nullish(),
  catalogId: z.string().max(100).nullish(),
  isKm: z.boolean().nullish(),
  kmDistance: z.string().max(30).nullish(),
  // Aceito por compatibilidade com o front, mas ignorado: e o servidor que
  // escreve essa nota (rota PATCH .../km/:serviceId).
  kmMergedNote: z.string().max(500).nullish(),
});

const attendanceSupplyInputSchema = z.object({
  inventoryItemId: z.string().max(100).nullish(),
  customName: z.string().max(200).nullish(),
  customUnit: z.string().max(30).nullish(),
  unitCost: z.string().max(30).nullish(),
  quantity: z.number().finite().min(0).max(1_000_000),
});

const attendanceText = z.string().max(10000).optional();

export const attendanceUpsertSchema = z.object({
  complaint: attendanceText,
  observations: attendanceText,
  diagnosis: attendanceText,
  procedures: attendanceText,
  recommendations: attendanceText,
  dente: attendanceText,
  troteFrio: attendanceText,
  troteCirculo: attendanceText,
  palpacoes: attendanceText,
  flexoes: attendanceText,
  trabalhoMontado: attendanceText,
  services: z.array(attendanceServiceInputSchema).max(100).optional(),
  supplies: z.array(attendanceSupplyInputSchema).max(200).optional(),
});

// ---------------------------------------------------------------------------
// Configuracoes da clinica (PUT /clinic-settings)
// ---------------------------------------------------------------------------

// Era a unica rota de escrita sem validacao: qualquer tipo/tamanho passava,
// e um `kmRate` invalido ("abc", "1,50") era gravado e virava NaN na
// sugestao de valor de km em Financeiro. Campos ausentes viram "" (a tela
// sempre manda o formulario inteiro).
export const clinicSettingsUpdateSchema = z.object({
  name: z.string().max(200).default(""),
  document: z.string().max(30).default(""),
  phone: z.string().max(30).default(""),
  email: z.string().max(200).default(""),
  address: z.string().max(300).default(""),
  bankName: z.string().max(150).default(""),
  pixKey: z.string().max(200).default(""),
  accountHolder: z.string().max(200).default(""),
  kmRate: optionalMoney().default("0"),
  // Fechamento de mes ("AAAA-MM", "" = reabrir tudo). Opcional: ausente
  // mantem o valor gravado.
  closedThrough: z
    .string()
    .refine((value) => value === "" || /^d{4}-(0[1-9]|1[0-2])$/.test(value), "Informe o mes no formato AAAA-MM")
    .optional(),
});

// Baixa de pagamento (POST /transactions/:id/pay). `amount` ausente = valor
// total do lancamento; menor que o total = pagamento parcial (gera saldo).
export const transactionPaySchema = z.object({
  paidAt: isoDate("Informe a data do pagamento"),
  paymentMethod: z.string().max(60).default(""),
  amount: positiveMoney("Informe o valor recebido").optional(),
});
