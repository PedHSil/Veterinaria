-- Numero do microchip de identificacao do animal (Cadastro do Animal).
ALTER TABLE `Animal` ADD COLUMN `chip` VARCHAR(191) NOT NULL DEFAULT '';
