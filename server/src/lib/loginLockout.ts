/**
 * Trava de tentativas de login POR CONTA (e-mail), somada ao limite por IP
 * que ja existe em app.ts (10 tentativas / 15 min por IP, via
 * express-rate-limit).
 *
 * POR QUE AS DUAS
 *
 * O limite por IP sozinho nao protege uma conta especifica: um atacante com
 * varios IPs (botnet, proxies) faz poucas tentativas de CADA IP e nenhuma
 * passa do limite, mas a soma contra UMA conta pode ser grande. A trava por
 * conta fecha isso: depois de N senhas erradas para o MESMO e-mail, aquela
 * conta para de aceitar login por um tempo, venha o palpite de onde vier.
 *
 * COMO FUNCIONA
 *
 * - Conta so as tentativas ERRADAS. Um acerto zera o contador na hora.
 * - Passou de MAX_FAILURES dentro de FAILURE_WINDOW_MS, a conta fica travada
 *   por LOCK_MS. Cada nova tentativa durante a trava renova o prazo (quem
 *   esta martelando nao "espera a janela passar" continuando a martelar).
 * - Em memoria do processo, igual ao limite por IP. Num servidor tradicional
 *   sempre ligado (Hostinger) isso vale de verdade; numa function serverless
 *   com varias instancias valeria por instancia (mesma ressalva do IP).
 *
 * NAO revela se o e-mail existe: a trava e por chave de e-mail digitado, e a
 * rota de login responde a mesma coisa ("E-mail ou senha invalidos") tanto
 * pra senha errada quanto pra conta travada (ver routes/auth.ts) - o atacante
 * nao ganha a informacao "essa conta existe e esta sendo protegida".
 */

const MAX_FAILURES = 5;
const FAILURE_WINDOW_MS = 15 * 60 * 1000; // 15 min
const LOCK_MS = 15 * 60 * 1000; // 15 min travada depois de estourar
const MAX_ENTRIES = 5000; // teto de memoria

interface Attempt {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
}

const globalForLockout = globalThis as unknown as {
  __veterinariaLoginLockout?: Map<string, Attempt>;
};

const attempts: Map<string, Attempt> =
  globalForLockout.__veterinariaLoginLockout ?? new Map<string, Attempt>();
globalForLockout.__veterinariaLoginLockout = attempts;

/** Normaliza o e-mail pra chave (mesma regra do login: sem espacos, minusculo). */
function keyFor(email: string): string {
  return email.trim().toLowerCase();
}

/** Remove entradas vencidas quando o mapa cresce demais (poda simples). */
function pruneIfNeeded(now: number): void {
  if (attempts.size < MAX_ENTRIES) return;
  for (const [key, attempt] of attempts) {
    const expired =
      attempt.lockedUntil <= now && now - attempt.firstFailureAt > FAILURE_WINDOW_MS;
    if (expired) attempts.delete(key);
  }
  // Se mesmo assim estourou (muitas travas ativas ao mesmo tempo), zera tudo.
  if (attempts.size >= MAX_ENTRIES) attempts.clear();
}

/**
 * Chamada ANTES de conferir a senha. Se a conta estiver travada, devolve
 * quantos segundos faltam; senao, null (pode tentar).
 */
export function checkLockout(email: string, now: number = Date.now()): number | null {
  const attempt = attempts.get(keyFor(email));
  if (!attempt) return null;
  if (attempt.lockedUntil > now) {
    return Math.ceil((attempt.lockedUntil - now) / 1000);
  }
  return null;
}

/**
 * Registra uma tentativa ERRADA. Renova a trava se ja estava travada, e
 * trava quando passa de MAX_FAILURES dentro da janela.
 */
export function recordFailure(email: string, now: number = Date.now()): void {
  pruneIfNeeded(now);
  const key = keyFor(email);
  const current = attempts.get(key);

  // Ja travada: cada nova tentativa renova o prazo.
  if (current && current.lockedUntil > now) {
    current.lockedUntil = now + LOCK_MS;
    current.failures += 1;
    return;
  }

  // Janela expirada (ou primeira falha): recomeca a contagem.
  if (!current || now - current.firstFailureAt > FAILURE_WINDOW_MS) {
    attempts.set(key, { failures: 1, firstFailureAt: now, lockedUntil: 0 });
    return;
  }

  current.failures += 1;
  if (current.failures >= MAX_FAILURES) {
    current.lockedUntil = now + LOCK_MS;
  }
}

/** Chamada quando o login DA CERTO: zera a contagem daquela conta. */
export function clearFailures(email: string): void {
  attempts.delete(keyFor(email));
}

/** So pra teste automatizado - zera o estado entre casos. */
export function _resetAll(): void {
  attempts.clear();
}

export const LOCKOUT_CONFIG = { MAX_FAILURES, FAILURE_WINDOW_MS, LOCK_MS };
