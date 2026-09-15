import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../db";
import { AUTH_COOKIE_NAME, JWT_SECRET, invalidateUserCache, requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { changePasswordSchema } from "../validation/schemas";

export const authRouter = Router();

const isProduction = process.env.NODE_ENV === "production";
const COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8h, mesmo prazo do token

function setAuthCookie(res: import("express").Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    // "lax" basta aqui: front e back rodam em portas diferentes mas no
    // mesmo "site" (localhost / mesmo dominio), e e a config recomendada
    // pra evitar problemas com navegacao normal enquanto ainda protege
    // contra CSRF em requisicoes de terceiros.
    sameSite: "lax",
    // Cookie "secure" exige HTTPS - so liga em producao, senao o navegador
    // simplesmente descarta o cookie em desenvolvimento local (HTTP).
    secure: isProduction,
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

function signToken(user: { id: string; email: string; role: "ADMIN" | "VETERINARIO"; tokenVersion: number }) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, tokenVersion: user.tokenVersion },
    JWT_SECRET,
    { expiresIn: "8h" },
  );
}

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      return res.status(400).json({ error: "Informe e-mail e senha" });
    }

    const user = await prisma.systemUser.findUnique({ where: { email } });

    if (!user || !user.active) {
      return res.status(401).json({ error: "E-mail ou senha invalidos" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({ error: "E-mail ou senha invalidos" });
    }

    const token = signToken(user);

    setAuthCookie(res, token);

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

    res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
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
    setAuthCookie(res, token);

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
