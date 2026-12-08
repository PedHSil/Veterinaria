-- Conta "master" oculta - fica fora da lista de usuarios (GET /users) e
-- protegida de edicao/exclusao por qualquer outro usuario (ver
-- src/routes/users.ts).
ALTER TABLE "SystemUser" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;
