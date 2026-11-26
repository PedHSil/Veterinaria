// Em dev local, chama o back-end direto na porta 3333 (dois servidores,
// duas origens). Em producao (Netlify), front e back ficam servidos do
// mesmo dominio - o front chama "/api/..." e o netlify.toml redireciona
// isso pra Netlify Function (ver server/netlify/functions/api.ts). Nesse
// caso nao definimos VITE_API_URL, entao o path relativo "/api" e usado.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3333" : "/api");

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

/**
 * Disparado quando a API responde 401 numa rota que nao e de login (sessao
 * expirada depois das 8h, logout em outra aba, senha trocada por um admin).
 * Antes a tela continuava "logada", so com as buscas falhando uma a uma; o
 * AuthProvider escuta esse evento e manda pro login.
 */
export const UNAUTHORIZED_EVENT = "veterinaria:unauthorized";

function notifyUnauthorized(path: string, status: number) {
  if (status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...((options.headers as Record<string, string>) ?? {}),
  };

  // "include": manda o cookie httpOnly de autenticacao mesmo o front (porta
  // 5173) e o back (porta 3333) sendo origens diferentes. O token nao fica
  // mais acessivel via JS (nem localStorage) - so o navegador guarda e
  // envia o cookie sozinho, o que reduz bastante o risco de um XSS futuro
  // conseguir roubar a sessao de alguem.
  const response = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include" });

  if (response.status === 204) {
    return undefined as T;
  }

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : undefined;

  if (!response.ok) {
    notifyUnauthorized(path, response.status);
    const message = (data && (data.error as string)) || `Erro ${response.status} ao chamar ${path}`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

async function requestBlob(path: string): Promise<Blob> {
  const response = await fetch(`${API_URL}${path}`, { credentials: "include" });

  if (!response.ok) {
    notifyUnauthorized(path, response.status);
    let message = `Erro ${response.status} ao chamar ${path}`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // resposta nao era JSON (ex: PDF gerado com sucesso mas erro de rede no meio)
    }
    throw new ApiError(response.status, message);
  }

  return response.blob();
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  getBlob: (path: string) => requestBlob(path),
};
