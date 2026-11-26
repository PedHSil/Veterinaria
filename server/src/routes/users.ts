import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db";
import { invalidateUserCache } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { userCreateSchema, userUpdateSchema } from "../validation/schemas";

export const usersRouter = Router();

const PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
} as const;

/**
 * Garante que a clinica nunca fique sem nenhum ADMIN ativo - sem isso, um
 * admin conseguia se rebaixar, se desativar ou se excluir (ou fazer isso com
 * o ultimo outro admin) e ninguem mais conseguiria gerenciar usuarios,
 * financeiro ou configuracoes sem mexer direto no banco.
 */
async function wouldRemoveLastActiveAdmin(userId: string, change: { role?: string; active?: boolean; deleting?: boolean }) {
  const target = await prisma.systemUser.findUnique({ where: { id: userId }, select: { role: true, active: true } });
  if (!target || target.role !== "ADMIN" || !target.active) return false;

  const losesAdmin =
    change.deleting === true || (change.role !== undefined && change.role !== "ADMIN") || change.active === false;
  if (!losesAdmin) return false;

  const otherActiveAdmins = await prisma.systemUser.count({
    where: { role: "ADMIN", active: true, id: { not: userId } },
  });
  return otherActiveAdmins === 0;
}

// Conta "master" oculta (hidden=true) nao aparece aqui - pensada pro dono
// da clinica ter uma conta ADMIN que a equipe nao ve na tela de Usuarios.
usersRouter.get("/", async (_req, res, next) => {
  try {
    const users = await prisma.systemUser.findMany({
      where: { hidden: false },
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
    });
    // Oculto = 404 pra qualquer um, exceto a propria conta (ex: ela
    // acessando sua propria pagina de usuario, se um dia existir).
    if (!user || (user.hidden && user.id !== req.user?.id)) {
      return res.status(404).json({ error: "Usuario nao encontrado" });
    }
    const { password, hidden, tokenVersion, createdAt, updatedAt, ...publicFields } = user;
    res.json(publicFields);
  } catch (err) {
    next(err);
  }
});

usersRouter.post("/", validateBody(userCreateSchema), async (req, res, next) => {
  try {
    const { password, ...data } = req.body as {
      name: string;
      email: string;
      phone: string;
      role: "ADMIN" | "VETERINARIO";
      active: boolean;
      password: string;
    };

    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.systemUser.create({
      data: { ...data, password: hashed },
      select: PUBLIC_SELECT,
    });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.put("/:id", validateBody(userUpdateSchema), async (req, res, next) => {
  try {
    const { password, ...data } = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      role?: "ADMIN" | "VETERINARIO";
      active?: boolean;
      password?: string;
    };

    const current = await prisma.systemUser.findUnique({
      where: { id: req.params.id },
      select: { role: true, active: true, hidden: true },
    });
    if (!current) return res.status(404).json({ error: "Usuario nao encontrado" });

    // Conta oculta so pode ser editada por ela mesma - nenhum outro usuario
    // (nem outro ADMIN) consegue mexer nela, nem sabendo o id.
    if (current.hidden && req.params.id !== req.user?.id) {
      return res.status(404).json({ error: "Usuario nao encontrado" });
    }

    const roleChanged = data.role !== undefined && data.role !== current.role;
    const deactivated = data.active === false && current.active;

    if (await wouldRemoveLastActiveAdmin(req.params.id, { role: data.role, active: data.active })) {
      return res.status(409).json({ error: "A clinica precisa de pelo menos um administrador ativo" });
    }

    // Trocar senha, papel ou desativar invalida as sessoes existentes desse
    // usuario na hora (ver tokenVersion em middleware/auth.ts) - importante
    // sobretudo quando um admin esta resetando a senha de alguem, ou reagindo
    // a uma conta comprometida.
    const revokesSessions = Boolean(password) || deactivated || roleChanged;

    const user = await prisma.systemUser.update({
      where: { id: req.params.id },
      data: {
        ...data,
        ...(password ? { password: await bcrypt.hash(password, 10) } : {}),
        ...(revokesSessions ? { tokenVersion: { increment: 1 } } : {}),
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
    if (req.params.id === req.user!.id) {
      return res.status(409).json({ error: "Voce nao pode excluir o proprio usuario" });
    }

    const target = await prisma.systemUser.findUnique({
      where: { id: req.params.id },
      select: { hidden: true },
    });
    if (!target || target.hidden) {
      // Conta oculta: nunca aparece pra ser excluida por outro usuario (e
      // ela mesma ja cai no bloqueio de "nao pode excluir o proprio" acima).
      return res.status(404).json({ error: "Usuario nao encontrado" });
    }

    if (await wouldRemoveLastActiveAdmin(req.params.id, { deleting: true })) {
      return res.status(409).json({ error: "A clinica precisa de pelo menos um administrador ativo" });
    }

    await prisma.systemUser.delete({ where: { id: req.params.id } });
    invalidateUserCache(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
