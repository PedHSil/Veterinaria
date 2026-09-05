import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db";

export const usersRouter = Router();

const PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
} as const;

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
    const { password, ...rest } = req.body;

    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: "Senha deve ter ao menos 6 caracteres" });
    }

    const hashed = await bcrypt.hash(String(password), 10);

    const user = await prisma.systemUser.create({
      data: { ...rest, password: hashed },
      select: PUBLIC_SELECT,
    });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.put("/:id", async (req, res, next) => {
  try {
    const { password, ...rest } = req.body;

    const user = await prisma.systemUser.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(password ? { password: await bcrypt.hash(String(password), 10) } : {}),
      },
      select: PUBLIC_SELECT,
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

usersRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.systemUser.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
