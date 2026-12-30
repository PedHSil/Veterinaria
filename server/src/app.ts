import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";

import { requireAuth, requireRole } from "./middleware/auth";
import { errorHandler } from "./middleware/errorHandler";
import { requestTiming } from "./middleware/timing";

import { authRouter } from "./routes/auth";
import { clientsRouter } from "./routes/clients";
import { animalsRouter } from "./routes/animals";
import { visitsRouter } from "./routes/visits";
import { prescriptionsRouter } from "./routes/prescriptions";
import { purchaseExamsRouter } from "./routes/purchaseExams";
import { clinicalEvaluationsRouter } from "./routes/clinicalEvaluations";
import { inventoryRouter } from "./routes/inventory";
import { purchasesRouter } from "./routes/purchases";
import { transactionsRouter } from "./routes/transactions";
import { chargesRouter } from "./routes/charges";
import { usersRouter } from "./routes/users";
import { clinicSettingsRouter } from "./routes/clinicSettings";
import { exportRouter } from "./routes/export";
import { serviceCatalogRouter } from "./routes/serviceCatalog";

/**
 * Monta e exporta o app Express, sem chamar `.listen()`. Fica separado do
 * entrypoint (index.ts, usado no dev local / servidor tradicional) porque a
 * versao publicada na Netlify roda esse mesmo app dentro de uma Netlify
 * Function (ver netlify/functions/api.ts) - uma function serverless nao
 * chama `.listen()`, quem recebe a requisicao HTTP e a propria plataforma.
 */
export function createApp() {
  const app = express();

  // Primeiro middleware da cadeia, pra medir a requisicao inteira - inclusive
  // o tempo gasto nos middlewares seguintes. Publica o header `Server-Timing`
  // e uma linha de log por requisicao (ver src/middleware/timing.ts).
  app.use(requestTiming);

  // Na Netlify (e em qualquer plataforma atras de proxy/CDN), a requisicao
  // chega na function com o IP real do usuario no cabecalho `X-Forwarded-For`,
  // nao na conexao TCP direta. Sem avisar o Express que existe um proxy na
  // frente, `req.ip` fica indefinido e o express-rate-limit (usado abaixo)
  // nao consegue identificar cada usuario separadamente - alem de logar erro
  // de validacao em toda requisicao, o limite de tentativas acaba sendo
  // aplicado de forma incorreta (na pratica, sem diferenciar quem fez a
  // chamada). `1` diz "confie no primeiro proxy na frente" (o edge da
  // Netlify) e usa o IP que ele informou.
  app.set("trust proxy", 1);

  // Origens autorizadas a chamar a API pelo navegador. Por padrao, so o
  // front-end local (Vite). Em outro ambiente, defina CORS_ORIGIN no .env
  // com uma lista separada por virgulas (ex: "https://app.minhaclinica.com").
  // Na Netlify, front e back ficam no mesmo dominio (front-end chama /api/*,
  // que um redirect do netlify.toml manda pra function) - entao o CORS nem
  // chega a ser usado de verdade ali, mas continua valendo pro dev local.
  const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  // `credentials: true` + origem explicita (nunca "*") - necessario pro
  // navegador mandar/aceitar o cookie httpOnly de autenticacao entre o front
  // (porta 5173) e o back (porta 3333), que sao origens diferentes.
  app.use(cors({ origin: corsOrigins, credentials: true }));
  // Limite explicito (o padrao do express tambem e 100kb, mas assim fica
  // documentado): o maior corpo legitimo e um exame de compra completo.
  app.use(express.json({ limit: "200kb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Limite de tentativas de login: evita forca bruta contra /auth/login, que
  // e publico (sem token). 10 tentativas a cada 15 minutos por IP.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas tentativas de login. Tente novamente em alguns minutos." },
  });

  // Limite geral, para todas as rotas da API (alem do limite mais apertado que
  // so o /auth/login tem acima). Antes, so o login tinha algum limite - as
  // demais rotas aceitavam qualquer volume de chamadas de um mesmo IP, o que
  // facilitava tanto abuso quanto um bug no front martelando o servidor sem
  // perceber. O numero e generoso o bastante pro uso normal do sistema
  // (varias telas abertas, cada uma buscando dados o tempo todo).
  //
  // Observacao pra quando isso rodar como Netlify Function: esse limite fica
  // guardado na memoria do processo, entao so vale por instancia/execucao -
  // numa function serverless com varias instancias concorrentes, cada uma
  // conta separado. Continua uma protecao valida contra abuso "grosso" de um
  // unico IP, so nao e um limite global exato como seria com um servidor
  // tradicional sempre ligado (ou um contador central, tipo Redis).
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas requisicoes. Tente novamente em alguns minutos." },
  });
  app.use(apiLimiter);

  app.use("/auth/login", loginLimiter);
  app.use("/auth", authRouter);

  app.use("/clients", requireAuth, clientsRouter);
  app.use("/animals", requireAuth, animalsRouter);
  app.use("/visits", requireAuth, visitsRouter);
  app.use("/prescriptions", requireAuth, prescriptionsRouter);
  app.use("/purchase-exams", requireAuth, purchaseExamsRouter);
  app.use("/clinical-evaluations", requireAuth, clinicalEvaluationsRouter);

  // Rotas administrativas: alem de exigir login, exigem papel ADMIN. Isso
  // espelha no back-end a mesma restricao que ja existia so visualmente no
  // front-end (ProtectedRoute allowedRoles={["ADMIN"]}) - sem isso, qualquer
  // usuario autenticado conseguia chamar a API direto e gerenciar usuarios,
  // estoque, compras, financeiro e os dados bancarios da clinica.
  // Leitura liberada pra VETERINARIO (insumos no atendimento) - a escrita e
  // restrita a ADMIN rota a rota (ver inventory.ts).
  app.use("/inventory", requireAuth, inventoryRouter);
  // Leitura liberada pra ADMIN e VETERINARIO (selecao de servico com valor
  // fixo no atendimento) - escrita e feita a nivel de rota (ver
  // serviceCatalog.ts), so o GET realmente precisa ficar fora do
  // requireRole("ADMIN") daqui.
  app.use("/service-catalog", requireAuth, serviceCatalogRouter);
  app.use("/purchases", requireAuth, requireRole("ADMIN"), purchasesRouter);
  app.use("/transactions", requireAuth, requireRole("ADMIN"), transactionsRouter);
  app.use("/charges", requireAuth, requireRole("ADMIN"), chargesRouter);
  app.use("/users", requireAuth, requireRole("ADMIN"), usersRouter);
  app.use("/clinic-settings", requireAuth, requireRole("ADMIN"), clinicSettingsRouter);
  // Dump completo do banco em .xlsx (uma aba por tabela) - so ADMIN, ver
  // src/routes/export.ts e o botao em Configuracoes/Ajustes no front-end.
  app.use("/export", requireAuth, requireRole("ADMIN"), exportRouter);

  app.use((req, res) => {
    res.status(404).json({ error: `Rota nao encontrada: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);

  return app;
}

export const app = createApp();
