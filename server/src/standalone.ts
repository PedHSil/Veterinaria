import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";

import { app as apiApp } from "./app";
import { generateMonthlyFees } from "./jobs/generateMonthlyFees";

/**
 * Entrypoint usado SO no deploy integrado (ex: Hostinger, onde o plano so
 * permite 1 "site"/processo Node por slot) - serve o front-end (build
 * estatico do veterinaria-app) e a API (o mesmo app Express de ./app, sem
 * alterar nada nele) dentro do MESMO processo, com a API sob /api.
 *
 * Nao usar isso no dev local nem na Netlify - cada um desses tem seu
 * proprio jeito de servir front/back (ver index.ts e
 * netlify/functions/api.ts) e continuam funcionando exatamente como antes.
 */
const PORT = Number(process.env.PORT ?? 3000);

// Na Netlify/dev local o front chama a API com o path relativo "/api" (ver
// veterinaria-app/src/lib/api.ts) - aqui a API existente (montada na raiz,
// ex: /auth/login) fica disponivel no mesmo path que o front-end ja espera,
// sem precisar mudar nada no front-end nem nas rotas do app.ts.
const HOST = process.env.HOST ?? "0.0.0.0";

// Onde fica o build do front-end, em ordem de preferencia:
// 1. FRONTEND_DIST_PATH, se definido (override manual).
// 2. server/public - onde o `npm run build:hostinger` copia o build do
//    front (ver scripts/build-frontend.cjs). Assim, em producao, o app so
//    depende da propria pasta server/.
// 3. ../veterinaria-app/dist - layout de monorepo (server/ e
//    veterinaria-app/ lado a lado), util pra testar localmente sem copiar.
const FRONTEND_DIST = process.env.FRONTEND_DIST_PATH
  ? path.resolve(process.env.FRONTEND_DIST_PATH)
  : fs.existsSync(path.resolve(__dirname, "../public/index.html"))
    ? path.resolve(__dirname, "../public")
    : path.resolve(__dirname, "../../veterinaria-app/dist");

const app = express();

// Cabecalhos de seguranca tambem nas paginas do front-end (antes so a API,
// montada em /api, passava pelo helmet - o site em si saia sem nenhum):
// - CSP: o navegador so executa scripts do proprio dominio e so carrega a
//   fonte do Google Fonts; um script injetado de fora nao roda.
// - frame-ancestors 'none': o site nao pode ser aberto dentro de um iframe
//   de outro dominio (protecao contra clickjacking).
// - HSTS, nosniff, Referrer-Policy etc. (padroes do helmet).
// 'unsafe-inline' em style-src e necessario pro MUI/emotion (estilos
// gerados em tempo de execucao); data: em img-src pro logo/textura embutidos.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'"],
        // blob: pros PDFs gerados (no iPhone o PDF abre numa aba nova a
        // partir de um blob, que herda esta politica).
        objectSrc: ["'self'", "blob:"],
        frameSrc: ["'self'", "blob:"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);

// API existente, sem nenhuma alteracao, so remontada sob /api.
app.use("/api", apiApp);

// Arquivos estaticos do build do front (JS/CSS/imagens com hash no nome).
app.use(express.static(FRONTEND_DIST));

// Fallback de SPA: qualquer requisicao GET que nao seja /api nem um
// arquivo estatico real cai no index.html, e o react-router cuida da
// navegacao no navegador. Usa middleware sem path (em vez de app.get("*",
// ...)) pra nao depender da sintaxe de wildcard de nenhuma versao
// especifica do path-to-regexp usada por baixo do Express.
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) {
    next();
    return;
  }

  res.sendFile(path.join(FRONTEND_DIST, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`veterinaria (front-end + API integrados) rodando em http://${HOST}:${PORT}`);
  console.log(`servindo front-end de: ${FRONTEND_DIST}`);
});

// Mensalidades automaticas (por cavalo). Na Netlify isso era uma Scheduled
// Function (todo dia 5); na Hostinger nao existe agendador separado, entao o
// proprio processo confere de tempos em tempos: a partir do dia 5 de cada
// mes, gera as mensalidades do mes. A geracao e idempotente por mes (nao
// duplica se rodar de novo), entao conferir varias vezes e seguro - e se o
// app ficar parado no dia 5, gera assim que voltar.
const MONTHLY_FEES_CHECK_MS = 6 * 60 * 60 * 1000;

async function runMonthlyFeesIfDue() {
  if (new Date().getUTCDate() < 5) return;
  try {
    const result = await generateMonthlyFees();
    if (result.created.length > 0) {
      console.log(`Mensalidades geradas (vencimento ${result.dueDate}): ${result.created.length}.`);
    }
  } catch (err) {
    console.error("Falha ao gerar mensalidades:", err);
  }
}

setTimeout(() => void runMonthlyFeesIfDue(), 60 * 1000);
setInterval(() => void runMonthlyFeesIfDue(), MONTHLY_FEES_CHECK_MS);
