/**
 * Auto-teste da trava de login por conta (src/lib/loginLockout.ts).
 *
 * NAO toca no banco nem na rede - exercita so a logica em memoria, com o
 * "agora" (now) controlado, pra ser rapido e deterministico. Rode local:
 *
 *   npx tsx scripts/testLoginLockout.ts
 *
 * Sai com codigo 0 se tudo passar, 1 se algum caso falhar.
 */
import {
  checkLockout,
  clearFailures,
  recordFailure,
  _resetAll,
  LOCKOUT_CONFIG,
} from "../src/lib/loginLockout";

let passed = 0;
let failed = 0;

function check(label: string, condition: boolean) {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${label}`);
  } else {
    failed += 1;
    console.log(`  FALHOU  ${label}`);
  }
}

const { MAX_FAILURES, FAILURE_WINDOW_MS, LOCK_MS } = LOCKOUT_CONFIG;
const EMAIL = "giardellivet123@gmail.com";
const t0 = 1_000_000;

// 1. Conta nova nao esta travada.
_resetAll();
check("conta sem tentativas nao esta travada", checkLockout(EMAIL, t0) === null);

// 2. Abaixo do limite ainda pode tentar.
_resetAll();
for (let i = 0; i < MAX_FAILURES - 1; i++) recordFailure(EMAIL, t0 + i);
check(`${MAX_FAILURES - 1} erros (1 abaixo do limite) nao trava`, checkLockout(EMAIL, t0 + 100) === null);

// 3. No limite, trava.
recordFailure(EMAIL, t0 + 100);
const remaining = checkLockout(EMAIL, t0 + 101);
check(`${MAX_FAILURES} erros travam a conta`, remaining !== null && remaining > 0);

// 4. A trava some sozinha depois de LOCK_MS.
check("destravada depois de LOCK_MS", checkLockout(EMAIL, t0 + 101 + LOCK_MS + 1) === null);

// 5. Um acerto no meio zera o contador.
_resetAll();
for (let i = 0; i < MAX_FAILURES - 1; i++) recordFailure(EMAIL, t0 + i);
clearFailures(EMAIL);
for (let i = 0; i < MAX_FAILURES - 1; i++) recordFailure(EMAIL, t0 + 1000 + i);
check("acerto zera a contagem (nao trava logo depois)", checkLockout(EMAIL, t0 + 2000) === null);

// 6. Erros espalhados alem da janela nao acumulam.
_resetAll();
recordFailure(EMAIL, t0);
recordFailure(EMAIL, t0 + FAILURE_WINDOW_MS + 1); // janela nova
for (let i = 0; i < MAX_FAILURES - 2; i++) recordFailure(EMAIL, t0 + FAILURE_WINDOW_MS + 2 + i);
check("erros fora da janela nao somam", checkLockout(EMAIL, t0 + FAILURE_WINDOW_MS + 100) === null);

// 7. Contas diferentes sao independentes.
_resetAll();
for (let i = 0; i < MAX_FAILURES; i++) recordFailure("a@x.com", t0 + i);
check("travar uma conta nao trava outra", checkLockout("b@x.com", t0 + 100) === null);

// 8. Chave normaliza e-mail (maiuscula/espaco): mesma conta.
_resetAll();
for (let i = 0; i < MAX_FAILURES; i++) recordFailure("  Fulano@Clinica.com ", t0 + i);
check("e-mail com espaco/maiuscula conta como a mesma conta", checkLockout("fulano@clinica.com", t0 + 100) !== null);

console.log(`\n${passed} passaram, ${failed} falharam`);
process.exit(failed === 0 ? 0 : 1);
