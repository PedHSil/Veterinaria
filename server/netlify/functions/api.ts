import "dotenv/config";

import type { Handler, HandlerContext, HandlerEvent, HandlerResponse } from "@netlify/functions";
import serverless from "serverless-http";

import { app } from "../../src/app";

// Sem o `binary` abaixo, o serverless-http nao sabe que uma resposta
// "application/pdf" e binaria - ele converte o corpo pra string usando UTF-8
// (bom pra JSON, mas destroi qualquer PDF: bytes binarios nao sao texto UTF-8
// valido, entao varios bytes do arquivo somem/mudam na conversao). O
// resultado e exatamente o que apareceu: um PDF gerado sem erro, mas
// corrompido/"em branco" ao abrir. Listando "application/pdf" aqui, essa
// resposta especifica passa a ser mandada em base64 (seguro pra binario),
// enquanto o resto (JSON) continua no caminho de texto normal, mais leve.
// O .xlsx do dump completo (GET /export/xlsx) e o mesmo problema - mesma
// correcao, listando o content-type dele aqui tambem.
const serverlessHandler = serverless(app, {
  binary: ["application/pdf", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
});

// O redirect em netlify.toml manda /api/* pra /.netlify/functions/api/:splat.
// Dependendo de como a Netlify entrega o evento pra function, `event.path`
// pode vir de dois jeitos: com o prefixo interno completo
// (/.netlify/functions/api/auth/login) ou com o caminho original que o
// navegador pediu (/api/auth/login). O Express tem as rotas montadas sem
// nenhum desses prefixos (so /auth, /clients etc), entao tiramos qualquer
// um dos dois antes de repassar pro app - senao nenhuma rota bate e cai no
// 404 do proprio Express.
const PREFIXES_TO_STRIP = ["/.netlify/functions/api", "/api"];

function stripKnownPrefix(path: string): string {
  for (const prefix of PREFIXES_TO_STRIP) {
    if (path.startsWith(prefix)) {
      return path.slice(prefix.length) || "/";
    }
  }
  return path;
}

export const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
  const strippedPath = stripKnownPrefix(event.path);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await serverlessHandler({ ...event, path: strippedPath } as any, context);
  return response as HandlerResponse;
};
