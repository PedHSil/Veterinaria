-- Nome do haras no cadastro do animal.
ALTER TABLE `Animal` ADD COLUMN `haras` VARCHAR(191) NOT NULL DEFAULT '';

-- Fechamento da cobranca por cliente (dia de fechamento + ultimo dia fechado).
ALTER TABLE `Client` ADD COLUMN `closingDay` INTEGER NULL,
    ADD COLUMN `closedThrough` VARCHAR(191) NOT NULL DEFAULT '';
