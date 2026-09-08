-- Adiciona controle de versao de sessao ao usuario: permite invalidar um
-- token JWT antes da expiracao (logout, troca de senha, desativacao/edicao
-- de um usuario por um admin).
ALTER TABLE `SystemUser` ADD COLUMN `tokenVersion` INTEGER NOT NULL DEFAULT 0;
