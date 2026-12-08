/**
 * Usado so no build da Hostinger (npm run build:hostinger): builda o
 * front-end (../veterinaria-app) e copia o resultado pra server/public, de
 * onde o src/standalone.ts serve os arquivos estaticos. Assim, depois do
 * build, o processo Node so depende da pasta server/ (a Hostinger roda o
 * app a partir do "Diretorio raiz" configurado = server).
 *
 * `--include=dev` porque vite/typescript sao devDependencies do front, e o
 * ambiente de build pode estar com NODE_ENV=production (que faria o npm
 * pular as devDependencies e o build quebrar).
 */
const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const frontendDir = path.resolve(__dirname, "../../veterinaria-app");
const publicDir = path.resolve(__dirname, "../public");

if (!fs.existsSync(path.join(frontendDir, "package.json"))) {
  console.error(`Front-end nao encontrado em ${frontendDir} - o build precisa do repositorio inteiro (server/ e veterinaria-app/ lado a lado).`);
  process.exit(1);
}

const run = (cmd) => execSync(cmd, { cwd: frontendDir, stdio: "inherit" });

console.log(`==> Instalando dependencias do front-end (${frontendDir})`);
run("npm ci --include=dev");

console.log("==> Buildando o front-end");
run("npm run build");

console.log(`==> Copiando veterinaria-app/dist para ${publicDir}`);
fs.rmSync(publicDir, { recursive: true, force: true });
fs.cpSync(path.join(frontendDir, "dist"), publicDir, { recursive: true });

console.log("Front-end pronto.");
