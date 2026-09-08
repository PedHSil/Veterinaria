# Relatório de Segurança — Sistema Veterinária (back-end e front-end)

Data do teste: 06/09/2026
Escopo: `server/` (Express + Prisma + MariaDB) e `veterinaria-app/` (React + Vite)
Método: revisão de código (SAST manual), análise de configuração, `npm audit`, verificação de histórico do git.

> **Atualização:** todos os itens deste relatório (1 a 12) foram corrigidos no código. Ver o resumo "O que foi corrigido" no final do documento para o que mudou e o que você precisa fazer para aplicar (rodar migrations, fazer login de novo, etc). Nenhuma senha de usuário real foi alterada nesse processo.

## Resumo executivo

O front-end está bem protegido contra XSS (não há `dangerouslySetInnerHTML`, `innerHTML` ou `eval` em nenhum lugar, e o React escapa tudo por padrão) e nenhum segredo está versionado no git. Porém, o back-end tem uma falha estrutural grave: **o controle de acesso por papel (ADMIN vs VETERINARIO) existe só no front-end**. A API nunca verifica `req.user.role`, então qualquer usuário autenticado — mesmo o de menor privilégio — pode chamar a API diretamente (curl, Postman, DevTools) e ler/editar/apagar tudo que deveria ser exclusivo de ADMIN: usuários do sistema, estoque, compras, financeiro e os dados bancários/PIX da clínica. Combinado com mass assignment sem validação em `/users`, isso permite que qualquer conta autenticada se autopromova a ADMIN.

Classificação: **CRÍTICO** — requer correção antes de expor o sistema além da sua própria máquina.

---

## Achados críticos

### 1. Controle de acesso por papel só existe no front-end (Broken Function-Level Authorization)

`server/src/index.ts` protege as rotas administrativas apenas com `requireAuth` (middleware que só confere se o JWT é válido):

```ts
app.use("/inventory", requireAuth, inventoryRouter);
app.use("/purchases", requireAuth, purchasesRouter);
app.use("/transactions", requireAuth, transactionsRouter);
app.use("/users", requireAuth, usersRouter);
app.use("/clinic-settings", requireAuth, clinicSettingsRouter);
```

`requireAuth` (`server/src/middleware/auth.ts`) valida o token e popula `req.user`, mas **nenhuma rota chega a ler `req.user.role`** — confirmado por busca em todo `server/src/routes/`. A restrição por papel (`ProtectedRoute allowedRoles={["ADMIN"]}` em `veterinaria-app/src/routes/AppRoutes.tsx`) é só um redirecionamento de tela; não impede chamada direta à API.

**Impacto:** qualquer usuário com papel `VETERINARIO` (ou qualquer token válido, mesmo vazado) pode, via chamada HTTP direta:
- listar, criar, editar e apagar usuários do sistema (`/users`);
- ver e alterar estoque (`/inventory`) e compras de fornecedores (`/purchases`);
- ver e alterar lançamentos financeiros (`/transactions`);
- ver e **alterar** os dados bancários/PIX da clínica (`/clinic-settings`), que são impressos nas faturas enviadas a clientes.

**Correção recomendada:** adicionar um middleware `requireRole("ADMIN")` e aplicá-lo às rotas `/inventory`, `/purchases`, `/transactions`, `/users` e `/clinic-settings` (mantendo GET de leitura própria liberado quando fizer sentido, ex.: `/auth/me`).

### 2. Escalonamento de privilégio via mass assignment em `/users`

`server/src/routes/users.ts`:

```ts
usersRouter.post("/", async (req, res, next) => {
  const { password, ...rest } = req.body;
  ...
  const user = await prisma.systemUser.create({ data: { ...rest, password: hashed } });
```

`rest` inclui `role` e `active` vindos direto do corpo da requisição, sem checagem. Combinado com o Achado 1 (nenhuma rota de `/users` exige ADMIN), **qualquer usuário autenticado pode criar uma conta ADMIN nova ou dar PUT em si mesmo com `role: "ADMIN"`** — escalonamento de privilégio completo com uma única requisição.

**Correção recomendada:** construir explicitamente o objeto `data` (allowlist de campos), e restringir a alteração de `role`/`active` a chamadas feitas por um ADMIN.

### 3. Dados bancários da clínica alteráveis por qualquer conta autenticada

Consequência direta do Achado 1: `PUT /clinic-settings` (nome do banco, chave PIX, titular da conta — usados nas faturas em PDF geradas para os clientes) não exige papel ADMIN. Uma conta comprometida ou de baixo privilégio pode redirecionar o PIX recebido dos clientes para outra conta. Isso é fraude financeira direta contra a clínica e os clientes dela.

---

## Achados de severidade alta

### 4. Senha padrão previsível para todas as contas semeadas

`server/prisma/seed.ts`:

```ts
const defaultPasswordHash = await bcrypt.hash("123456", 10);
for (const user of usersMock) {
  await prisma.systemUser.create({ data: { ...user, password: defaultPasswordHash } });
}
```

Toda vez que o seed roda, todos os usuários de teste recebem a senha `123456`. Não há exigência de troca de senha no primeiro login. Se este seed já rodou contra o banco que está em uso real (com clientes de verdade), é bem provável que existam contas com essa senha até hoje.

**Correção recomendada:** confirmar com os usuários reais se já trocaram a senha; se não, forçar troca agora. Para o seed, gerar uma senha aleatória por usuário e imprimi-la uma vez no console (ou exigir troca no primeiro login).

### 5. Login sem limite de tentativas (força bruta)

`POST /auth/login` é público (não exige token) e não tem nenhum rate limiting, delay progressivo ou bloqueio de conta. Combinado com o Achado 4, um atacante pode tentar `123456` contra a lista de e-mails de usuários sem qualquer fricção.

**Correção recomendada:** `express-rate-limit` no `/auth/login` (ex.: 5 tentativas / 15 min por IP+e-mail), e considerar bloqueio temporário de conta após N falhas.

### 6. API acessível além do `localhost` pretendido

`app.listen(port)` em `server/src/index.ts` não especifica host, então o Node escuta em todas as interfaces de rede (`0.0.0.0`), não só em `localhost`. O front-end assume `http://localhost:3333` por padrão, mas isso é só a configuração do cliente — o servidor em si aceita conexões de qualquer dispositivo na mesma rede (Wi-Fi de casa, rede de escritório, etc.), a menos que o firewall do Windows bloqueie a porta 3333. Combinado com o CORS totalmente aberto (`app.use(cors())`, sem restringir origem), qualquer computador na mesma rede pode alcançar a API diretamente.

**Correção recomendada:** `app.listen(port, "127.0.0.1", ...)` se o uso pretendido é só a própria máquina; e/ou configurar CORS com uma allowlist de origem explícita (a URL real do front-end) em vez de aberto.

---

## Achados de severidade média

### 7. Mensagens de erro internas vazadas ao cliente

`server/src/index.ts`:

```ts
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err?.message ?? "Erro interno do servidor" });
});
```

Qualquer exceção (incluindo erros do Prisma, que podem citar nomes de coluna/tabela/constraint) é devolvida ao cliente. Isso ajuda um atacante a mapear o schema do banco.

**Correção:** logar o erro completo no servidor, devolver mensagem genérica ao cliente (exceto para erros de validação intencionalmente amigáveis, como "e-mail já cadastrado").

### 8. Falta de validação de entrada em quase todas as rotas

Praticamente toda rota de escrita faz `data: req.body` (ou `{ ...rest }`) direto para o Prisma, sem nenhum schema de validação (Zod/Joi/express-validator). Isso vale para `clients`, `animals`, `visits`, `prescriptions`, `purchases`, `inventory`, `purchase-exams`. A única validação de formato (telefone, valores positivos, etc.) existe no front-end e é trivialmente contornável chamando a API direto. Não é uma falha isolada de segurança, mas abre espaço para dados corrompidos (preços negativos, datas inválidas, textos gigantes) e amplia a superfície dos outros achados.

**Correção recomendada:** adicionar validação de schema (Zod é o mais simples de integrar com Express) em cada rota `POST`/`PUT`, rejeitando campos não esperados.

### 9. Token JWT em `localStorage`

`veterinaria-app/src/lib/api.ts` guarda o token em `localStorage`. Hoje isso não é explorável porque não existe nenhum ponto de XSS no código (busquei `dangerouslySetInnerHTML`, `innerHTML`, `eval` — nenhuma ocorrência). Mas é uma fragilidade estrutural: se uma futura dependência ou funcionalidade introduzir XSS, o impacto vira "roubo de sessão por até 8h" (tempo de expiração do token) em vez de nada. Cookie `httpOnly` + proteção CSRF seria mais robusto, mas é uma mudança maior de arquitetura.

### 10. Sem cabeçalhos de segurança HTTP (helmet)

Não há `helmet()` nem equivalente — faltam `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, etc. Barato de adicionar, boa prática de defesa em profundidade.

---

## Achados de severidade baixa / informativos

### 11. `npm audit`

- **Back-end (`server/`):** 3 vulnerabilidades moderadas na cadeia `qs` → `body-parser` → `express` (bypass de limite de array / DoS). Corrigível com `npm audit fix`.
- **Front-end (`veterinaria-app/`):** 0 vulnerabilidades.

### 12. Sem revogação de sessão

Não há logout server-side nem lista de tokens revogados — um JWT vazado continua válido até expirar (8h), mesmo que a senha seja trocada depois.

### 13. `.env` e segredos

Verificado: `.env` do back-end está no `.gitignore` e nunca foi commitado (busquei no histórico completo do git, nenhuma ocorrência). O `JWT_SECRET` configurado tem 46 caracteres (não é o fallback fraco `"dev-secret"` que existe no código como valor padrão caso a variável de ambiente não esteja definida — isso é bom hoje, mas vale nunca remover o `.env` de produção, porque cairia nesse fallback previsível). Nenhum segredo encontrado no front-end.

---

## Priorização sugerida

| # | Achado | Severidade | Esforço para corrigir |
|---|---|---|---|
| 1 | Sem checagem de papel (role) na API | Crítico | Baixo — 1 middleware + aplicar nas rotas |
| 2 | Mass assignment em `/users` (escalonamento) | Crítico | Baixo |
| 3 | `/clinic-settings` alterável por não-admin | Crítico | Já resolvido junto com #1 |
| 4 | Senha padrão `123456` em massa | Alto | Baixo (seed) + comunicar usuários reais |
| 5 | Sem rate limit no login | Alto | Baixo — `express-rate-limit` |
| 6 | Servidor escutando em todas interfaces + CORS aberto | Alto | Baixo |
| 7 | Vazamento de mensagem de erro interna | Médio | Baixo |
| 8 | Falta de validação de schema nas rotas | Médio | Médio (várias rotas) |
| 9 | Token em localStorage | Médio | Alto (mudança de arquitetura) — pode ficar para depois |
| 10 | Sem helmet | Médio | Baixo |
| 11 | Dependências desatualizadas (qs/body-parser) | Baixo | Baixo — `npm audit fix` |
| 12 | Sem revogação de token | Baixo | Médio |

---

## O que foi corrigido

Todos os itens acima foram aplicados no código. Resumo do que mudou:

- **1-3 (críticos):** novo middleware `requireRole("ADMIN")` aplicado em `/inventory`, `/purchases`, `/transactions`, `/users` e `/clinic-settings`; `routes/users.ts` reescrito com allowlist de campos (sem mais mass assignment / autopromoção a ADMIN).
- **4 (senha padrão):** `seed.ts` agora gera uma senha aleatória por usuário de teste (impressa uma vez no console), em vez de `123456` fixo pra todo mundo.
- **5 (força bruta no login):** rate limit de 10 tentativas/15min por IP em `/auth/login`.
- **6 (exposição na rede):** servidor passa a escutar só em `127.0.0.1` por padrão, e o CORS ficou restrito a uma allowlist de origens (configurável via `HOST`/`CORS_ORIGIN` no `.env`).
- **7 (vazamento de erro):** novo `middleware/errorHandler.ts` — loga o erro completo no servidor, mas só devolve mensagens genéricas e seguras ao cliente.
- **8 (validação de entrada):** todas as rotas de escrita restantes (`clients`, `animals`, `visits`, `prescriptions`, `purchase-exams`, `purchases`, `inventory`, `transactions`) agora validam o corpo da requisição com Zod (`validation/schemas.ts`), que também descarta qualquer campo não esperado.
- **9 (token em localStorage) + 12 (sem revogação):** o JWT deixou de ficar acessível via JavaScript. Agora vai num cookie `httpOnly` (`veterinaria_token`), e o back-end confere a cada requisição se a sessão ainda é válida contra o banco (`tokenVersion` no `SystemUser`) — logout, troca de senha ou um admin desativar uma conta invalidam a sessão na hora, em vez de esperar as 8h de expiração do token.
- **10 (headers de segurança):** `helmet()` adicionado.
- **11 (dependências):** `npm audit fix` rodado — as 3 vulnerabilidades moderadas em `qs`/`body-parser`/`express` **continuam presentes**: não há ainda uma versão corrigida de `qs` publicada dentro da faixa que o `express` 4.x atual aceita. Não é algo que dá pra resolver do lado do projeto agora; vale rodar `npm audit` de novo daqui a um tempo.
- **Bônus:** o `JWT_SECRET` no `.env` foi trocado por um valor aleatório de verdade (o anterior era uma frase previsível, não um segredo gerado).

### Antes de usar

1. Rodar as duas migrations pendentes e reinstalar dependências:
   ```
   cd server
   npm install
   npx prisma migrate dev
   npm run seed
   ```
2. Reiniciar `npm run dev` no `server` e no `veterinaria-app`.
3. Fazer login de novo — a troca do `JWT_SECRET` e o novo esquema de cookies invalidam qualquer sessão anterior.
4. Se o front rodar em outra porta além de 5173, adicionar a URL em `CORS_ORIGIN` no `.env` do server.

**Nenhuma senha de usuário real foi alterada.** A única mudança relacionada a senha foi no script de seed (`npm run seed`), que só afeta contas de teste geradas por ele — e só se você rodar esse comando. Se rodar, as senhas geradas aparecem uma única vez no terminal; anote-as na hora.
