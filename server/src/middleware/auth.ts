import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { prisma } from "../db";

export interface AuthPayload {
  sub: string;
  email: string;
  role: "ADMIN" | "VETERINARIO";
  tokenVersion: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; email: string; role: AuthPayload["role"] };
    }
  }
}

export const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret";
export const AUTH_COOKIE_NAME = "veterinaria_token";

function extractToken(req: Request): string | null {
  // O cookie httpOnly e o jeito normal de mandar o token (o front nao tem
  // mais acesso a ele via JS - fecha a brecha de um XSS conseguir ler o
  // token do localStorage). O header Authorization continua aceito tambem,
  // pra chamadas feitas fora do navegador (scripts, testes, etc.).
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice("Bearer ".length);

  return null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ error: "Token nao informado" });
  }

  let payload: AuthPayload;
  try {
    payload = jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch {
    return res.status(401).json({ error: "Token invalido ou expirado" });
  }

  try {
    // Confere no banco se o usuario ainda existe, esta ativo e se essa
    // sessao especifica ainda e valida (tokenVersion bate). Sem isso, um
    // token continuava funcionando por ate 8h mesmo depois de logout, troca
    // de senha, ou um admin desativar/rebaixar a conta. Isso fica num
    // try/catch separado da verificacao do JWT: um erro aqui e falha de
    // banco (500), nao token invalido (401).
    const user = await prisma.systemUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, active: true, tokenVersion: true },
    });

    if (!user || !user.active || user.tokenVersion !== payload.tokenVersion) {
      return res.status(401).json({ error: "Sessao invalida ou expirada" });
    }

    // Usa o papel atual do banco, nao o que veio gravado no token - assim
    // uma promocao/rebaixamento de papel feita por um admin vale na hora,
    // sem esperar o usuario deslogar e logar de novo.
    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restringe a rota a usuarios com um dos papeis informados. Deve vir sempre
 * depois de `requireAuth` na cadeia de middlewares (precisa de `req.user`
 * ja populado). Sem isso, a restricao por papel existia so no front-end
 * (ProtectedRoute) e qualquer usuario autenticado conseguia chamar a API
 * direto e contornar telas de admin.
 */
export function requireRole(...roles: AuthPayload["role"][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Acesso restrito" });
    }
    next();
  };
}
