import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../db";

export const authRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret";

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

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "8h" },
    );

    res.json({
      token,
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

authRouter.get("/me", async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Token nao informado" });
    }

    const token = header.slice("Bearer ".length);
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };

    const user = await prisma.systemUser.findUnique({ where: { id: payload.sub } });

    if (!user || !user.active) {
      return res.status(401).json({ error: "Usuario nao encontrado" });
    }

    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
});
