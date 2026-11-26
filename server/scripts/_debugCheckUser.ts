import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";

async function main() {
  const users = await prisma.systemUser.findMany({
    select: { id: true, email: true, active: true, hidden: true, role: true, password: true },
  });
  for (const u of users) {
    console.log(JSON.stringify({ id: u.id, email: u.email, active: u.active, hidden: u.hidden, role: u.role, passwordPrefix: u.password.slice(0, 7) }));
  }
  const target = users.find(u => u.email.toLowerCase() === "giardellivet123@gmail.com");
  if (target) {
    const matches = await bcrypt.compare("1#ym!3U%S0UCHnHk", target.password);
    console.log("password matches:", matches);
  } else {
    console.log("user not found!");
  }
}
main().finally(() => prisma.$disconnect());
