/**
 * Cria um animal de EXEMPLO com DOIS donos (dois clientes diferentes), pra
 * você conseguir ver na prática como a plataforma lida com um animal que
 * pertence a mais de uma pessoa (ex: um cavalo em sociedade entre dois
 * proprietários) - tanto na ficha do animal (mostrando os dois donos) quanto
 * na ficha de cada cliente (o mesmo animal aparecendo na lista dos dois).
 *
 * Cria (ou reaproveita, se já existirem pelo nome):
 *   - Cliente "Sócio Exemplo A"
 *   - Cliente "Sócio Exemplo B"
 *   - Animal "Parceiro" (EQUINO), com os dois clientes acima como donos
 *
 * Como rodar (na pasta `server`, com o .env apontando pro banco certo):
 *   npx tsx scripts/seedTwoOwnersExample.ts
 *
 * Pode rodar mais de uma vez - tudo é reaproveitado pelo nome, não cria
 * duplicata a cada execução.
 */
import "dotenv/config";
import { prisma } from "../src/db";

const CLIENT_A_NAME = "Sócio Exemplo A";
const CLIENT_B_NAME = "Sócio Exemplo B";
const ANIMAL_NAME = "Parceiro";

async function ensureClient(name: string, responsible: string, email: string) {
  const existing = await prisma.client.findFirst({ where: { name } });
  if (existing) return existing;

  return prisma.client.create({
    data: {
      name,
      responsible,
      phone: "(19) 99999-0001",
      email,
      document: "000.000.000-00",
      type: "PESSOA_FISICA",
      city: "Valinhos",
      state: "SP",
      address: "Endereço de exemplo, 123",
      notes:
        "Cliente criado automaticamente pelo script de exemplo de animal com dois donos (scripts/seedTwoOwnersExample.ts). Pode apagar quando quiser.",
      status: "ATIVO",
    },
  });
}

async function ensureAnimal(ownerIds: string[]) {
  const existing = await prisma.animal.findFirst({ where: { name: ANIMAL_NAME } });
  if (existing) {
    // Garante que os dois donos estao conectados mesmo se o animal ja
    // existia de uma execucao anterior (ex: script rodado so parcialmente).
    return prisma.animal.update({
      where: { id: existing.id },
      data: { owners: { connect: ownerIds.map((id) => ({ id })) } },
      include: { owners: true },
    });
  }

  return prisma.animal.create({
    data: {
      name: ANIMAL_NAME,
      identification: "EX-PARCEIRO",
      species: "EQUINO",
      breed: "Exemplo",
      sex: "MACHO",
      birthDate: "",
      weight: "",
      color: "",
      notes:
        "Animal criado automaticamente pelo script de exemplo de dois donos. Pode apagar quando quiser.",
      status: "ATIVO",
      owners: { connect: ownerIds.map((id) => ({ id })) },
    },
    include: { owners: true },
  });
}

async function main() {
  const clientA = await ensureClient(CLIENT_A_NAME, "Exemplo A da Silva", "socio.a@exemplo.com");
  const clientB = await ensureClient(CLIENT_B_NAME, "Exemplo B da Silva", "socio.b@exemplo.com");

  const animal = await ensureAnimal([clientA.id, clientB.id]);

  console.log("---");
  console.log(`Clientes: ${clientA.name} (${clientA.id})  +  ${clientB.name} (${clientB.id})`);
  console.log(`Animal:   ${animal.name} (${animal.id})`);
  console.log(`Donos conectados: ${animal.owners.map((owner) => owner.name).join(", ")}`);
  console.log("");
  console.log(`Abra em: /animals/${animal.id} na plataforma - a ficha do animal deve mostrar os dois donos.`);
  console.log(
    `Abra também a ficha de cada cliente (/clients/${clientA.id} e /clients/${clientB.id}) - o animal "Parceiro" deve aparecer na lista de animais dos dois.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
