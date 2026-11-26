import fs from "fs";
import path from "path";

/**
 * Caminho do logo usado nos PDFs.
 *
 * `path.join(__dirname, "../assets/...")` so funciona rodando de src/ (dev
 * local). Na Netlify o esbuild junta tudo num arquivo so dentro de
 * netlify/functions/, entao `__dirname` deixa de ser src/pdf e o caminho
 * relativo aponta pra uma pasta que nao existe - o try/catch em volta do
 * `doc.image` engolia o erro e os PDFs saiam sem logo, sem aviso nenhum. O
 * arquivo vai junto no pacote via `included_files` do netlify.toml
 * (server/src/assets/**), entao procuramos nos lugares possiveis.
 */
const CANDIDATES = [
  path.join(__dirname, "../assets/giardellivet-logo.png"),
  path.join(process.cwd(), "src/assets/giardellivet-logo.png"),
  path.join(process.cwd(), "server/src/assets/giardellivet-logo.png"),
  path.join(__dirname, "../../src/assets/giardellivet-logo.png"),
  path.join(__dirname, "../../../src/assets/giardellivet-logo.png"),
];

let cached: string | null | undefined;

export function getLogoPath(): string | null {
  if (cached !== undefined) return cached;
  cached = CANDIDATES.find((candidate) => fs.existsSync(candidate)) ?? null;
  if (!cached) console.warn("Logo dos PDFs nao encontrado. Procurado em:", CANDIDATES);
  return cached;
}
