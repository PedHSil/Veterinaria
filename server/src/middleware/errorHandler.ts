import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";

/**
 * Handler de erro central. Antes, qualquer excecao nao tratada virava
 * `res.status(500).json({ error: err.message })` - ou seja, detalhes
 * internos (nomes de coluna/tabela/constraint do Prisma, stack de libs,
 * etc.) iam parar direto na resposta pro cliente. Agora: o erro completo e
 * sempre logado no servidor (pra debug), mas o que volta pro cliente e
 * sempre uma mensagem segura e generica - exceto pros poucos casos onde o
 * proprio codigo da rota lanca um erro com mensagem pensada pra ser lida
 * pelo usuario (ex: "Estoque insuficiente...", via `err.statusCode`).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);

  // Erros de rota que ja vem com uma mensagem pensada pro usuario final
  // (ex: validacao de estoque em visits.ts) - essas sim podem ir direto.
  // `expose` e o padrao do ecossistema express (http-errors/body-parser) pra
  // "essa mensagem pode ir pro cliente" - so confiamos nela quando vier
  // marcada assim (ver src/lib/httpError.ts), nunca em qualquer erro que por
  // acaso tenha um `statusCode`.
  if (typeof err?.statusCode === "number" && err.statusCode < 500 && err.expose === true) {
    return res.status(err.statusCode).json({ error: err.message ?? "Erro na requisicao" });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Requisicao grande demais" });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Ja existe um registro com esses dados (valor duplicado)" });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Registro nao encontrado" });
    }
    if (err.code === "P2003") {
      return res.status(409).json({ error: "Operacao invalida: ha outro registro que depende deste" });
    }
  }

  res.status(500).json({ error: "Erro interno do servidor" });
}
