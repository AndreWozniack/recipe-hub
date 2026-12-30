import type { FirebaseApp } from "firebase/app";
import { AppCheck, getToken, initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

let settings: { app: FirebaseApp; siteKey: string } | undefined;
let appCheck: AppCheck | undefined;

/** Sem a chave do reCAPTCHA cadastrada, o App Check fica desligado. */
export function initAppCheck(app: FirebaseApp, siteKey: string): void {
  if (siteKey) settings = { app, siteKey };
}

// Só no primeiro pedido à API: visitante não carrega o reCAPTCHA nem gasta a cota grátis dele.
function start(): AppCheck | undefined {
  if (appCheck || !settings) return appCheck;
  // Em desenvolvimento o console mostra um token de depuração para cadastrar no Firebase.
  if (import.meta.env.DEV) {
    Object.assign(globalThis, { FIREBASE_APPCHECK_DEBUG_TOKEN: true });
  }
  appCheck = initializeAppCheck(settings.app, {
    provider: new ReCaptchaEnterpriseProvider(settings.siteKey),
    // Renova sob demanda, quando houver pedido.
    isTokenAutoRefreshEnabled: false,
  });
  return appCheck;
}

/** Prova de que o pedido saiu do nosso site. Se o reCAPTCHA falhar, a API decide. */
export async function appCheckHeader(): Promise<Record<string, string>> {
  try {
    const instance = start();
    return instance ? { "X-Firebase-AppCheck": (await getToken(instance)).token } : {};
  } catch (error) {
    console.error("[app-check]", error);
    return {};
  }
}
