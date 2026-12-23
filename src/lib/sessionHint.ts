// Marca de "há alguém logado", lida antes do Firebase responder. O script do index.html usa a mesma chave.
export const SESSION_KEY = "hubReceitas.session";

export function setSessionHint(on: boolean): void {
  try {
    if (on) localStorage.setItem(SESSION_KEY, "1");
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Armazenamento bloqueado: só perde a otimização.
  }
}

export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}
