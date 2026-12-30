import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { appCheckHeader } from "@/lib/appCheck";

/** Headers das chamadas à API de IA, que exige o token do usuário logado. */
export async function aiHeaders(): Promise<Record<string, string>> {
  const user = getAuth(getApp()).currentUser;
  if (!user) {
    throw new Error("Entre na sua conta para usar a IA.");
  }
  // O token guardado só passa a dizer "e-mail confirmado" depois de renovado.
  const stale = user.emailVerified && !(await user.getIdTokenResult()).claims.email_verified;
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${await user.getIdToken(stale)}`,
    ...(await appCheckHeader()),
  };
}
