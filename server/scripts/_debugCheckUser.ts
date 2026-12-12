/**
 * Diagnostico de login: lista os usuarios (sem senha) e, se receber e-mail e
 * senha, confere se a senha bate com a gravada no banco.
 *
 *   npx tsx scripts/_debugCheckUser.ts                       (so lista)
 *   npx tsx scripts/_debugCheckUser.ts email@x.com "senha"   (lista + confere)
 *
 * Antes a senha testada ficava escrita aqui no codigo (e portanto no
 * repositorio do GitHub) - agora vem pela linha de comando.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";

async function main() {
  const [email, password] = process.argv.slice(2);

  const users = await prisma.systemUser.findMany({
    select: { id: true, email: true, active: true, hidden: true, role: true, password: true },
  });
  for (const u of users) {
    console.log(JSON.stringify({ id: u.id, email: u.email, active: u.active, hidden: u.hidden, role: u.role }));
  }

  if (!email || !password) return;

  const target = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!target) {
    console.log("Usuario nao encontrado:", email);
    return;
  }
  console.log("Senha confere:", await bcrypt.compare(password, target.password));
}

main().finally(() => prisma.$disconnect());
