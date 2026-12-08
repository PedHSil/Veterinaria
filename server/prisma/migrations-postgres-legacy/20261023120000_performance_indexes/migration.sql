-- Indices para as consultas mais frequentes (ordenacao/filtro por data).
CREATE INDEX "Visit_date_idx" ON "Visit"("date");
CREATE INDEX "Prescription_date_idx" ON "Prescription"("date");
CREATE INDEX "PurchaseExam_date_idx" ON "PurchaseExam"("date");
CREATE INDEX "Transaction_dueDate_idx" ON "Transaction"("dueDate");
CREATE INDEX "Transaction_clientId_dueDate_idx" ON "Transaction"("clientId", "dueDate");
CREATE INDEX "Transaction_origin_dueDate_idx" ON "Transaction"("origin", "dueDate");
