-- A clinica atende somente equinos. Converte qualquer animal cadastrado com
-- outra especie (Bovino/Ovino/Caprino/Outro) para Equino - mantem o animal,
-- os donos e todo o historico (visitas, atendimentos, financeiro) intactos,
-- so corrige o campo especie.
UPDATE "Animal" SET "species" = 'EQUINO' WHERE "species" != 'EQUINO';

-- Postgres nao permite remover valores de um enum existente com ALTER TYPE
-- DROP VALUE, entao recriamos o tipo só com EQUINO e trocamos a coluna pra
-- usar o novo tipo.
CREATE TYPE "AnimalSpecies_new" AS ENUM ('EQUINO');
ALTER TABLE "Animal" ALTER COLUMN "species" TYPE "AnimalSpecies_new" USING ("species"::text::"AnimalSpecies_new");
DROP TYPE "AnimalSpecies";
ALTER TYPE "AnimalSpecies_new" RENAME TO "AnimalSpecies";
