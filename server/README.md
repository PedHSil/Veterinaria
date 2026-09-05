# veterinaria-server

Backend local do veterinaria-app: Express + TypeScript + Prisma, conectando no MariaDB (WSL).

## Como rodar (rode estes comandos no terminal do WSL, dentro desta pasta)

1. Confira o arquivo `.env` — se o usuario `root` do seu MariaDB tiver senha, ajuste `DATABASE_URL`.
2. Instale as dependencias:
   ```
   npm install
   ```
3. Gere o client do Prisma e crie as tabelas no banco:
   ```
   npx prisma migrate dev --name init
   ```
4. (Opcional) Popule o banco com os mesmos dados de exemplo que hoje estao em `veterinaria-app/src/mocks`:
   ```
   npm run seed
   ```
5. Suba o servidor:
   ```
   npm run dev
   ```
   A API sobe em `http://localhost:3333`.

## Endpoints

Cada recurso tem GET (lista), GET /:id, POST, PUT /:id e DELETE /:id:

- /clients
- /animals
- /visits
- /prescriptions
- /purchase-exams
- /inventory
- /purchases
- /transactions
- /users
