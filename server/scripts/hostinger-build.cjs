/**
 * Build completo pra Hostinger: gera o Prisma Client, compila o back-end
 * (dist/) e builda o front-end (copiado pra server/public - ver
 * build-frontend.cjs).
 *
 * Por que roda pelo "postinstall" do npm: o preset "Express" da Hostinger
 * NAO tem campo de "comando de build" - ela so roda `npm install` dentro de
 * server/ e depois procura o arquivo de entrada (dist/standalone.js). O
 * npm roda o script "postinstall" automaticamente ao fim de todo
 * `npm install`, entao e por ali que o build acontece.
 *
 * Quando roda sozinho (via postinstall):
 * - so em Linux e fora da Netlify - no Windows (dev local) um `npm install`
 *   continua so instalando pacotes, sem buildar nada;
 * - nunca dentro de um `npm install` disparado por este proprio script
 *   (SKIP_HOSTINGER_BUILD=1), senao entraria em loop.
 * `npm run build:hostinger` forca o build em qualquer sistema (--force).
 */
const { execSync } = require("node:child_process");
const path = require("node:path");

const serverDir = path.resolve(__dirname, "..");
const force = process.argv.includes("--force");

if (process.env.SKIP_HOSTINGER_BUILD === "1") process.exit(0);
if (!force && (process.platform === "win32" || process.env.NETLIFY)) process.exit(0);

const run = (cmd, extraEnv = {}) =>
  execSync(cmd, { cwd: serverDir, stdio: "inherit", env: { ...process.env, ...extraEnv } });

function hasPackage(name) {
  try {
    require.resolve(`${name}/package.json`, { paths: [serverDir] });
    return true;
  } catch {
    return false;
  }
}

console.log("==> Build da Hostinger (back-end + front-end)");

// prisma e typescript sao devDependencies - se o ambiente instalou so as de
// producao (NODE_ENV=production), instala as de desenvolvimento tambem.
if (!hasPackage("prisma") || !hasPackage("typescript")) {
  console.log("==> Instalando devDependencies (prisma/typescript)");
  run("npm install --include=dev", { SKIP_HOSTINGER_BUILD: "1" });
}

console.log("==> prisma generate");
run("npx prisma generate");

console.log("==> Compilando o back-end (tsc)");
run("npx tsc -p tsconfig.json");

console.log("==> Front-end");
run("node scripts/build-frontend.cjs");

console.log("==> Build da Hostinger concluido.");
