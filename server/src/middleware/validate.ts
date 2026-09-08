import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

/**
 * Valida `req.body` contra o schema informado. Em caso de sucesso, substitui
 * `req.body` pelo resultado ja validado/normalizado (que tambem descarta
 * qualquer campo nao previsto no schema - ver `validation/schemas.ts`). Em
 * caso de erro, responde 400 com o detalhe de cada campo invalido em vez de
 * deixar a requisicao seguir com dados incorretos pro Prisma.
 */
export function validateBody(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: "Dados invalidos",
        details: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    req.body = result.data;
    next();
  };
}
