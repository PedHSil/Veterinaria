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

/**
 * Sem fallback de proposito. Antes era `process.env.JWT_SECRET ?? "dev-secret"`:
 * se a variavel faltasse no ambiente publicado (ex: esquecida no painel da
 * Netlify), a API subia normalmente assinando tokens com uma chave publica -
 * qualquer pessoa conseguia forjar um token de ADMIN. Agora a function nem
 * sobe sem uma chave de verdade.
 */
function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === "dev-secret" || secret.length < 32) {
    throw new Error(
      "JWT_SECRET ausente ou fraca: defina no .env (e nas variaveis de ambiente da Netlify) " +
        "uma chave aleatoria com pelo menos 32 caracteres.",
    );
  }
  return secret;
}

export const JWT_SECRET = readJwtSecret();
export const AUTH_COOKIE_NAME = "veterinaria_token";

// ---------------------------------------------------------------------------
// Cache do estado da sessao
// ---------------------------------------------------------------------------

/**
 * POR QUE ISSO EXISTE
 *
 * Toda requisicao autenticada precisa conferir no banco se o usuario ainda
 * existe, esta ativo e se a sessao nao foi invalidada (tokenVersion). Isso e
 * uma protecao importante - sem ela um token continuaria valendo por ate 8h
 * depois de um logout, de uma troca de senha ou de um admin desativar a
 * conta.
 *
 * O problema e o custo: essa checagem era um SELECT por requisicao, ANTES da
 * consulta que a rota realmente precisava fazer. Na pratica ela DOBRAVA o
 * numero de idas ao banco de toda a aplicacao. Numa Netlify Function
 * conversando com o pooler do Supabase, cada ida custa a latencia de rede
 * inteira - e uma tela como a Dashboard, que dispara 4 requisicoes, pagava
 * isso 4 vezes.
 *
 * O ACORDO FEITO AQUI
 *
 * - Em LEITURA (GET/HEAD), o resultado da checagem vale por 30 segundos na
 *   memoria daquela instancia da function. Uma sessao revogada continua
 *   funcionando, para leitura, por no maximo esse tempo.
 * - Em ESCRITA (POST/PUT/PATCH/DELETE) e no login/logout, a checagem SEMPRE
 *   vai ao banco. Nenhuma operacao que altera dados usa informacao velha.
 * - Alem disso, `invalidateUserCache` limpa a entrada na hora nos pontos em
 *   que a propria API revoga a sessao (logout, troca de senha, edicao de
 *   usuario).
 *
 * A janela de 30s so se aplica de fato quando a revogacao acontece em outra
 * instancia da function - o que e a situacao normal em serverless. Se essa
 * janela for inaceitavel pro seu caso, baixe TOKEN_CHECK_TTL_MS; o custo
 * volta na mesma proporcao.
 */
const TOKEN_CHECK_TTL_MS = 30_000;

/** Teto de entradas, pra memoria da function nao crescer sem limite. */
const CACHE_MAX_ENTRIES = 500;

interface CachedSession {
  id: string;
  email: string;
  role: AuthPayload["role"];
  active: boolean;
  tokenVersion: number;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __veterinariaSessionCache?: Map<string, CachedSession>;
};

const sessionCache: Map<string, CachedSession> =
  globalForCache.__veterinariaSessionCache ?? new Map<string, CachedSession>();

globalForCache.__veterinariaSessionCache = sessionCache;

/**
 * Descarta a entrada em cache de um usuario. Chamada nos pontos em que a
 * propria API revoga a sessao (logout, troca de senha, admin editando ou
 * removendo um usuario) - assim a revogacao vale imediatamente pelo menos na
 * instancia que a executou.
 */
export function invalidateUserCache(userId: string): void {
  sessionCache.delete(userId);
}

function readFromCache(userId: string): CachedSession | null {
  const cached = sessionCache.get(userId);
  if (!cached) return null;

  if (cached.expiresAt <= Date.now()) {
    sessionCache.delete(userId);
    return null;
  }

  return cached;
}

/**
 * Devolve o estado atual da sessao, do cache ou do banco.
 *
 * `allowCache` e falso em toda operacao de escrita - ver o comentario sobre o
 * acordo de TTL acima.
 */
async function loadSession(userId: string, allowCache: boolean): Promise<CachedSession | null> {
  if (allowCache) {
    const cached = readFromCache(userId);
    if (cached) return cached;
  }

  const user = await prisma.systemUser.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, active: true, tokenVersion: true },
  });

  if (!user) return null;

  writeToCache(user);

  return { ...user, expiresAt: Date.now() + TOKEN_CHECK_TTL_MS };
}

function writeToCache(session: Omit<CachedSession, "expiresAt">): void {
  // Poda simples: quando estoura o teto, limpa tudo. Numa function serverless
  // esse mapa raramente passa de um punhado de usuarios, entao nao vale a
  // complexidade de um LRU de verdade.
  if (sessionCache.size >= CACHE_MAX_ENTRIES) {
    sessionCache.clear();
  }

  sessionCache.set(session.id, { ...session, expiresAt: Date.now() + TOKEN_CHECK_TTL_MS });
}

// ---------------------------------------------------------------------------
// Middlewares
// ---------------------------------------------------------------------------

function extractToken(req: Request): string | null {
  // O cookie httpOnly e o jeito normal de mandar o token (o front nao tem
  // acesso a ele via JS - fecha a brecha de um XSS conseguir ler o token do
  // localStorage). O header Authorization continua aceito tambem, pra
  // chamadas feitas fora do navegador (scripts, testes, etc.).
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice("Bearer ".length);

  return null;
}

function isReadOnly(method: string): boolean {
  return method === "GET" || method === "HEAD";
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ error: "Token nao informado" });
  }

  let payload: AuthPayload;
  try {
    // Algoritmo fixo: so aceita token assinado com HS256 (o que signToken
    // usa) - nunca deixa o proprio token escolher o algoritmo.
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as AuthPayload;
  } catch {
    return res.status(401).json({ error: "Token invalido ou expirado" });
  }

  try {
    // Leitura pode usar o cache; escrita sempre confere no banco.
    const session = await loadSession(payload.sub, isReadOnly(req.method));

    if (!session) {
      sessionCache.delete(payload.sub);
      return res.status(401).json({ error: "Sessao invalida ou expirada" });
    }

    if (!session.active || session.tokenVersion !== payload.tokenVersion) {
      // A sessao caiu: nao adianta manter a entrada em cache.
      sessionCache.delete(payload.sub);
      return res.status(401).json({ error: "Sessao invalida ou expirada" });
    }

    // Usa o papel atual do banco, nao o que veio gravado no token - assim
    // uma promocao/rebaixamento feita por um admin vale (no maximo) apos o
    // TTL acima, sem esperar o usuario deslogar e logar de novo.
    req.user = { id: session.id, email: session.email, role: session.role };
    next();
  } catch (err) {
    // Um erro aqui e falha de banco (500), nao token invalido (401).
    next(err);
  }
}

/**
 * Restringe a rota a usuarios com um dos papeis informados. Deve vir sempre
 * depois de `requireAuth` na cadeia de middlewares (precisa de `req.user`
 * ja populado). Sem isso, a restricao por papel existiria so no front-end
 * (ProtectedRoute) e qualquer usuario autenticado conseguiria chamar a API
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
