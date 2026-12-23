import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

/** Headers das chamadas à API de IA, que exige o token do usuário logado. */
export async function aiHeaders(): Promise<Record<string, string>> {
  const user = getAuth(getApp()).currentUser;
  if (!user) {
    throw new Error("Entre na sua conta para usar a IA.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${await user.getIdToken()}`,
  };
}
