import "dotenv/config";
import path from "node:path";
import express from "express";

import { app as apiApp } from "./app";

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

// Onde fica o build do front-end (veterinaria-app/dist), relativo a este
// arquivo DEPOIS de compilado (server/dist/standalone.js) - assume o layout
// de monorepo (server/ e veterinaria-app/ lado a lado, como no repositorio
// no GitHub). Da pra sobrescrever com FRONTEND_DIST_PATH se o layout
// publicado for diferente do esperado.
const FRONTEND_DIST = process.env.FRONTEND_DIST_PATH
  ? path.resolve(process.env.FRONTEND_DIST_PATH)
  : path.resolve(__dirname, "../../veterinaria-app/dist");

const app = express();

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
