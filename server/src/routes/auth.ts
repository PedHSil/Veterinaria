import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../db";
import { AUTH_COOKIE_NAME, JWT_SECRET, invalidateUserCache, requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { changePasswordSchema, loginSchema } from "../validation/schemas";
import { checkLockout, clearFailures, recordFailure } from "../lib/loginLockout";

export const authRouter = Router();

const COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8h, mesmo prazo do token

/**
 * Hash bcrypt de uma senha qualquer, usado so pra comparar quando o e-mail
 * nao existe. Sem isso, "e-mail inexistente" respondia na hora e "senha
 * errada" levava o tempo de um bcrypt (~100ms) - a diferenca de tempo dizia
 * a um atacante quais e-mails tem conta no sistema.
 */
let dummyPasswordHash: Promise<string> | null = null;
function getDummyPasswordHash(): Promise<string> {
  // Calculado so no primeiro login (nao no carregamento do modulo), pra nao
  // somar ~100ms no cold start de toda requisicao da function.
  dummyPasswordHash ??= bcrypt.hash("senha-inexistente-para-comparacao", 10);
  return dummyPasswordHash;
}

// Netlify Functions rodam na AWS Lambda, que sempre define essa variavel.
const RUNNING_IN_CLOUD = process.env.NODE_ENV === "production" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    // "lax" basta aqui: front e back rodam em portas diferentes mas no
    // mesmo "site" (localhost / mesmo dominio), e e a config recomendada
    // pra evitar problemas com navegacao normal enquanto ainda protege
    // contra CSRF em requisicoes de terceiros.
    sameSite: "lax" as const,
    // Cookie "secure" exige HTTPS. Antes dependia de NODE_ENV=production -
    // que a Netlify Function nao define sozinha, entao em producao o cookie
    // saia SEM a flag. `req.secure` reflete o protocolo real da requisicao
    // (com o "trust proxy" do app.ts, le o X-Forwarded-Proto do edge da
    // Netlify): HTTPS em producao, HTTP no dev local.
    secure: req.secure || RUNNING_IN_CLOUD,
    path: "/",
  };
}

function setAuthCookie(req: Request, res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions(req),
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

function signToken(user: { id: string; email: string; role: "ADMIN" | "VETERINARIO"; tokenVersion: number }) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, tokenVersion: user.tokenVersion },
    JWT_SECRET,
    { expiresIn: "8h", algorithm: "HS256" },
  );
}

authRouter.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    // Trava por conta: depois de varias senhas erradas pro MESMO e-mail, a
    // conta para de aceitar login por um tempo (ver lib/loginLockout.ts),
    // mesmo que o atacante troque de IP. Responde a mesma mensagem generica
    // de senha errada - nao revela que a conta existe/esta protegida.
    if (checkLockout(email) !== null) {
      return res.status(401).json({ error: "E-mail ou senha invalidos" });
    }

    // Sem diferenciar maiusculas: "Fulano@Clinica.com" e "fulano@clinica.com"
    // sao o mesmo e-mail. No MySQL/MariaDB isso ja e o comportamento padrao
    // (a collation das colunas de texto nao diferencia maiusculas) - o
    // `mode: "insensitive"` que existia no Postgres nem e aceito pelo Prisma
    // com MySQL.
    const user = await prisma.systemUser.findFirst({
      where: { email: email.trim() },
    });

    const passwordMatches = await bcrypt.compare(password, user?.password ?? (await getDummyPasswordHash()));

    if (!user || !user.active || !passwordMatches) {
      recordFailure(email);
      return res.status(401).json({ error: "E-mail ou senha invalidos" });
    }

    // Login certo: zera o contador de falhas daquela conta.
    clearFailures(email);

    const token = signToken(user);

    setAuthCookie(req, res, token);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.systemUser.findUnique({ where: { id: req.user!.id } });

    if (!user || !user.active) {
      return res.status(401).json({ error: "Usuario nao encontrado" });
    }

    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", requireAuth, async (req, res, next) => {
  try {
    // Incrementa a versao da sessao: esse (e qualquer outro) token emitido
    // antes deste momento para de valer imediatamente, mesmo que ainda nao
    // tenha expirado.
    await prisma.systemUser.update({
      where: { id: req.user!.id },
      data: { tokenVersion: { increment: 1 } },
    });

    // Sem isso, o cache de sessao desta instancia da function ainda
    // responderia "ok" por ate 30s pra um token que acabou de ser revogado.
    invalidateUserCache(req.user!.id);

    res.clearCookie(AUTH_COOKIE_NAME, cookieOptions(req));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

/**
 * Troca de senha pelo proprio usuario logado (ADMIN ou VETERINARIO).
 * Antes disso, a unica forma de trocar a senha de alguem era um ADMIN
 * editando o usuario em `/users` - o que deixava qualquer VETERINARIO sem
 * um jeito de trocar a propria senha sozinho. Exige a senha atual pra
 * confirmar que quem esta fazendo a troca e realmente o dono da conta (nao
 * so alguem com a sessao aberta num computador compartilhado).
 *
 * Como a troca invalida a sessao atual (tokenVersion incrementa - mesmo
 * comportamento de quando um ADMIN troca a senha de outra pessoa em
 * `/users`), reemitimos o cookie na hora com o tokenVersion novo, senao a
 * proxima requisicao do proprio usuario cairia como "Sessao invalida".
 */
authRouter.post("/change-password", requireAuth, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await prisma.systemUser.findUnique({ where: { id: req.user!.id } });

    if (!user || !user.active) {
      return res.status(401).json({ error: "Usuario nao encontrado" });
    }

    const currentMatches = await bcrypt.compare(currentPassword, user.password);
    if (!currentMatches) {
      return res.status(401).json({ error: "Senha atual incorreta" });
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    const updated = await prisma.systemUser.update({
      where: { id: user.id },
      data: { password: hashed, tokenVersion: { increment: 1 } },
    });

    invalidateUserCache(user.id);

    const token = signToken(updated);
    setAuthCookie(req, res, token);

    res.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      },
    });
  } catch (err) {
    next(err);
  }
});
