import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db";
import { invalidateUserCache } from "../middleware/auth";

export const usersRouter = Router();

const PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
} as const;

const VALID_ROLES = ["ADMIN", "VETERINARIO"];

/**
 * Allowlist explicita dos campos aceitos - evita mass assignment (ex: um
 * corpo de requisicao com campos extras como `id`, `createdAt` ou qualquer
 * outra coisa nao prevista aqui e simplesmente ignorado, em vez de ser
 * repassado direto pro Prisma).
 */
function pickUserFields(body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};

  if (typeof body.name === "string") data.name = body.name;
  if (typeof body.email === "string") data.email = body.email;
  if (typeof body.phone === "string") data.phone = body.phone;
  if (typeof body.active === "boolean") data.active = body.active;
  if (typeof body.role === "string" && VALID_ROLES.includes(body.role)) data.role = body.role;

  return data;
}

usersRouter.get("/", async (_req, res, next) => {
  try {
    const users = await prisma.systemUser.findMany({
      select: PUBLIC_SELECT,
      orderBy: { name: "asc" },
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

usersRouter.get("/:id", async (req, res, next) => {
  try {
    const user = await prisma.systemUser.findUnique({
      where: { id: req.params.id },
      select: PUBLIC_SELECT,
    });
    if (!user) return res.status(404).json({ error: "Usuario nao encontrado" });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.post("/", async (req, res, next) => {
  try {
    const { password } = req.body as { password?: string };

    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: "Senha deve ter ao menos 6 caracteres" });
    }

    const data = pickUserFields(req.body ?? {});

    if (!data.name || !data.email || !data.role) {
      return res.status(400).json({ error: "Informe nome, e-mail e papel do usuario" });
    }

    const hashed = await bcrypt.hash(String(password), 10);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = await prisma.systemUser.create({
      data: { ...data, password: hashed } as any,
      select: PUBLIC_SELECT,
    });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.put("/:id", async (req, res, next) => {
  try {
    const { password } = req.body as { password?: string };
    const data = pickUserFields(req.body ?? {});

    const user = await prisma.systemUser.update({
      where: { id: req.params.id },
      data: {
        ...data,
        // Troca de senha invalida sessoes existentes desse usuario na hora
        // (ver tokenVersion em middleware/auth.ts) - importante sobretudo
        // quando um admin esta resetando a senha de alguem, ou reagindo a
        // uma conta comprometida.
        ...(password
          ? { password: await bcrypt.hash(String(password), 10), tokenVersion: { increment: 1 } }
          : {}),
        // Desativar um usuario tambem devia invalidar a sessao dele na hora,
        // nao so impedir logins novos.
        ...(data.active === false ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: PUBLIC_SELECT,
    });

    // A checagem de sessao em leitura passa por um cache de 30s na memoria da
    // function (ver middleware/auth.ts). Sem limpar a entrada aqui, uma
    // mudanca de papel, uma desativacao ou um reset de senha feito por um
    // admin so valeria depois que esse cache expirasse.
    invalidateUserCache(req.params.id);

    res.json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.systemUser.delete({ where: { id: req.params.id } });
    invalidateUserCache(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
