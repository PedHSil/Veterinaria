import "dotenv/config";

import type { Handler, HandlerContext, HandlerEvent, HandlerResponse } from "@netlify/functions";
import serverless from "serverless-http";

import { app } from "../../src/app";

const serverlessHandler = serverless(app);

// O redirect em netlify.toml manda /api/* pra
// /.netlify/functions/api/:splat - a Netlify entrega esse caminho completo
// (com o prefixo /.netlify/functions/api) pra function. O Express, porem,
// tem as rotas montadas em /auth, /clients etc (sem esse prefixo) - entao
// precisamos tirar o prefixo do path antes de repassar pro app, senao nada
// bate com nenhuma rota.
const FUNCTION_PREFIX = "/.netlify/functions/api";

export const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
  const strippedPath = event.path.startsWith(FUNCTION_PREFIX)
    ? event.path.slice(FUNCTION_PREFIX.length) || "/"
    : event.path;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await serverlessHandler({ ...event, path: strippedPath } as any, context);
  return response as HandlerResponse;
};
