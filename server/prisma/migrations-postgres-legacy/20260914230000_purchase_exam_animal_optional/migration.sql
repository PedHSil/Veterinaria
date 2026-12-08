-- Torna o animal opcional no exame de compra: o usuario passa a poder
-- digitar o nome de um animal que ainda nao esta cadastrado na plataforma,
-- em vez de ser obrigado a escolher um Animal ja existente no cadastro.

-- 1. animalId passa a aceitar NULL.
ALTER TABLE "PurchaseExam" ALTER COLUMN "animalId" DROP NOT NULL;

-- 2. Novo campo com o nome digitado manualmente - usado so quando animalId
-- for NULL (ver src/routes/purchaseExams.ts e src/pdf/purchaseExamPdf.ts).
ALTER TABLE "PurchaseExam" ADD COLUMN "animalName" TEXT NOT NULL DEFAULT '';

-- 3. A FK original era ON DELETE CASCADE (excluir o animal apagava os
-- exames de compra dele junto). Como agora o exame pode ficar "orfao" de
-- animal (sem vinculo nenhum), troca para ON DELETE SET NULL: excluir o
-- animal so desvincula o exame (que passa a exibir animalName, se houver),
-- preservando o historico do protocolo.
ALTER TABLE "PurchaseExam" DROP CONSTRAINT IF EXISTS "PurchaseExam_animalId_fkey";
ALTER TABLE "PurchaseExam" ADD CONSTRAINT "PurchaseExam_animalId_fkey"
  FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
