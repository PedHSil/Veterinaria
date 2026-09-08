import "dotenv/config";

import { app } from "./app";

/**
 * Entrypoint usado so no dev local e num deploy tradicional (servidor Node
 * sempre ligado) - roda `npm run dev`/`npm start`. Na Netlify, quem serve o
 * app e a function em netlify/functions/api.ts, que importa o mesmo `app`
 * mas nunca chama `.listen()` (a plataforma que recebe a requisicao HTTP).
 */
const port = Number(process.env.PORT ?? 3333);

// Por padrao o servidor so aceita conexoes da propria maquina (127.0.0.1).
// Se outros computadores da clinica precisarem acessar essa API pela rede,
// defina HOST=0.0.0.0 no .env - mas ai vale reforcar o CORS_ORIGIN acima e
// considerar HTTPS, porque a rede deixa de ser so este computador.
const host = process.env.HOST ?? "127.0.0.1";

app.listen(port, host, () => {
  console.log(`veterinaria-server rodando em http://${host}:${port}`);
});
