import "dotenv/config";

import cors from "cors";
import express from "express";

import { requireAuth } from "./middleware/auth";

import { authRouter } from "./routes/auth";
import { clientsRouter } from "./routes/clients";
import { animalsRouter } from "./routes/animals";
import { visitsRouter } from "./routes/visits";
import { prescriptionsRouter } from "./routes/prescriptions";
import { purchaseExamsRouter } from "./routes/purchaseExams";
import { inventoryRouter } from "./routes/inventory";
import { purchasesRouter } from "./routes/purchases";
import { transactionsRouter } from "./routes/transactions";
import { usersRouter } from "./routes/users";
import { clinicSettingsRouter } from "./routes/clinicSettings";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);

app.use("/clients", requireAuth, clientsRouter);
app.use("/animals", requireAuth, animalsRouter);
app.use("/visits", requireAuth, visitsRouter);
app.use("/prescriptions", requireAuth, prescriptionsRouter);
app.use("/purchase-exams", requireAuth, purchaseExamsRouter);
app.use("/inventory", requireAuth, inventoryRouter);
app.use("/purchases", requireAuth, purchasesRouter);
app.use("/transactions", requireAuth, transactionsRouter);
app.use("/users", requireAuth, usersRouter);
app.use("/clinic-settings", requireAuth, clinicSettingsRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Rota nao encontrada: ${req.method} ${req.path}` });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err?.message ?? "Erro interno do servidor" });
});

const port = Number(process.env.PORT ?? 3333);

app.listen(port, () => {
  console.log(`veterinaria-server rodando em http://localhost:${port}`);
});
