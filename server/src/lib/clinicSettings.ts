import type { ClinicSettings } from "@prisma/client";

import { prisma } from "../db";

export const CLINIC_SETTINGS_ID = "default";

export const EMPTY_CLINIC_SETTINGS = {
  id: CLINIC_SETTINGS_ID,
  name: "",
  document: "",
  phone: "",
  email: "",
  address: "",
  bankName: "",
  pixKey: "",
  accountHolder: "",
  kmRate: "0",
  closedThrough: "",
} as const;

/**
 * Le a linha singleton de configuracoes da clinica.
 *
 * POR QUE NAO E MAIS UM `upsert`
 *
 * Antes, TODA leitura das configuracoes (a tela de ajustes, o PDF do
 * atendimento e o PDF do exame de compra) chamava `prisma.clinicSettings
 * .upsert(...)`. Um upsert e uma ESCRITA: o Prisma o executa dentro de uma
 * transacao, o que atras do pooler em modo "transaction" custa varias idas
 * ao banco (BEGIN, o comando, COMMIT) em vez de uma. Gerar um PDF pagava
 * esse preco sem nunca precisar gravar nada.
 *
 * Agora a leitura e um `findUnique` simples e, quando a linha ainda nao
 * existe, devolvemos o objeto vazio em memoria. A linha e criada de verdade
 * na primeira vez que alguem salvar as configuracoes (PUT /clinic-settings).
 */
export async function getClinicSettings(): Promise<ClinicSettings> {
  const settings = await prisma.clinicSettings.findUnique({
    where: { id: CLINIC_SETTINGS_ID },
  });

  if (settings) return settings;

  return { ...EMPTY_CLINIC_SETTINGS, updatedAt: new Date() };
}
