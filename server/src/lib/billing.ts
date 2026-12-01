import type { Prisma } from "@prisma/client";

import { prisma } from "../db";
import { addMonths } from "../utils/installments";
import { CLINIC_SETTINGS_ID } from "./clinicSettings";

/**
 * FECHAMENTO DE MES
 *
 * Depois que o admin fecha um mes (ClinicSettings.closedThrough = "AAAA-MM"),
 * a cobranca daquele mes ja foi enviada ao cliente. Um lancamento criado
 * DEPOIS disso com vencimento dentro de um mes fechado (ex: atendimento
 * registrado com atraso, servico precificado depois) sumiria da cobranca -
 * o extrato do mes seguinte nao o incluiria, porque filtra por vencimento.
 *
 * A regra aqui: vencimento num mes fechado e empurrado pro dia 01 do
 * primeiro mes aberto, e a data original fica anotada nas observacoes. Assim
 * ele entra automaticamente na proxima cobranca.
 */

type Db = Prisma.TransactionClient | typeof prisma;

/** Primeiro dia ("AAAA-MM-01") do primeiro mes aberto, ou null sem fechamento. */
export async function getBillingStart(db: Db = prisma): Promise<string | null> {
  const settings = await db.clinicSettings.findUnique({
    where: { id: CLINIC_SETTINGS_ID },
    select: { closedThrough: true },
  });
  return billingStartFrom(settings?.closedThrough ?? "");
}

export function billingStartFrom(closedThrough: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(closedThrough)) return null;
  return addMonths(`${closedThrough}-01`, 1);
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
    note: `Lançamento retroativo (vencimento original ${formatDateBR(dueDate)}, em mês já fechado) - cobrado no mês seguinte.`,
  };
}

export function joinNotes(notes: string, extra: string): string {
  if (!extra) return notes;
  return notes ? `${notes}\n${extra}` : extra;
}
