import type { Prisma } from "@prisma/client";

import { prisma } from "../db";

/**
 * FECHAMENTO POR CLIENTE
 *
 * Cada cliente fecha a cobranca num dia diferente (ex: dia 10, 15 ou 30 -
 * Client.closingDay). Ao gerar a fatura do cliente, o periodo cobrado fica
 * registrado como fechado (Client.closedThrough = ultimo dia cobrado, ver
 * GET /transactions/report/pdf). Um lancamento criado DEPOIS disso com
 * vencimento dentro do periodo ja fechado (atendimento registrado com
 * atraso, servico precificado depois) sumiria da cobranca - a fatura
 * seguinte filtra por vencimento e nao o incluiria.
 *
 * A regra aqui: vencimento ate a data fechada e empurrado pro dia seguinte
 * ao fechamento (primeiro dia do proximo periodo daquele cliente), e a data
 * original fica anotada nas observacoes. Assim ele entra na proxima fatura.
 *
 * (Antes era um "mes fechado" unico pra clinica toda, em ClinicSettings -
 * nao servia porque cada cliente fecha num dia.)
 */

type Db = Prisma.TransactionClient | typeof prisma;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function addDays(dateIso: string, days: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/**
 * Primeiro dia ainda aberto ("AAAA-MM-DD") da cobranca do cliente, ou null
 * quando nao ha fechamento (cliente nunca fechado, ou lancamento sem
 * cliente).
 */
export async function getBillingStart(db: Db, clientId: string | null | undefined): Promise<string | null> {
  if (!clientId) return null;
  const client = await db.client.findUnique({ where: { id: clientId }, select: { closedThrough: true } });
  return billingStartFrom(client?.closedThrough ?? "");
}

export function billingStartFrom(closedThrough: string): string | null {
  if (!ISO_DATE.test(closedThrough)) return null;
  return addDays(closedThrough, 1);
}

function formatDateBR(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * Ajusta um vencimento pela regra de fechamento. Devolve o vencimento final
 * e, quando foi empurrado, uma nota pra juntar as observacoes.
 */
export function applyClosing(dueDate: string, billingStart: string | null): { dueDate: string; note: string } {
  if (!billingStart || !dueDate || dueDate >= billingStart) return { dueDate, note: "" };
  return {
    dueDate: billingStart,
    note: `Lançamento retroativo (vencimento original ${formatDateBR(dueDate)}, em período já fechado) - cobrado na próxima fatura.`,
  };
}

export function joinNotes(notes: string, extra: string): string {
  if (!extra) return notes;
  return notes ? `${notes}\n${extra}` : extra;
}
