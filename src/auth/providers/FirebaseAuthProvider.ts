import { FirebaseApp } from "firebase/app";
import {
  getAuth,
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  User as FirebaseUser,
} from "firebase/auth";
import { IAuthProvider, AuthUser, AuthConfig } from "../types";
import { getOrCreateFirebaseApp } from "@/lib/firebase";

function mapFirebaseUser(user: FirebaseUser | null): AuthUser | null {
  if (!user) return null;
  return {
    id: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
  };
}

export class FirebaseAuthProvider implements IAuthProvider {
  private app: FirebaseApp;
  private auth: Auth;
  private googleProvider: GoogleAuthProvider;

  constructor(config: AuthConfig) {
    if (!config.firebaseConfig) {
      throw new Error("Firebase configuration is required");
    }

    this.app = getOrCreateFirebaseApp(config.firebaseConfig);
    this.auth = getAuth(this.app);
    this.auth.languageCode = "pt-BR"; // idioma dos e-mails enviados pelo Firebase
    this.googleProvider = new GoogleAuthProvider();
  }

  getCurrentUser(): AuthUser | null {
    return mapFirebaseUser(this.auth.currentUser);
  }

  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void {
    return firebaseOnAuthStateChanged(this.auth, (user) => {
      callback(mapFirebaseUser(user));
    });
  }

  async signInWithGoogle(): Promise<AuthUser> {
    const result = await signInWithPopup(this.auth, this.googleProvider);
    const user = mapFirebaseUser(result.user);
    if (!user) throw new Error("Failed to sign in with Google");
    return user;
  }

  async signInWithEmail(email: string, password: string): Promise<AuthUser> {
    const result = await signInWithEmailAndPassword(this.auth, email, password);
    const user = mapFirebaseUser(result.user);
    if (!user) throw new Error("Failed to sign in");
    return user;
  }

  async signUpWithEmail(email: string, password: string): Promise<AuthUser> {
    const result = await createUserWithEmailAndPassword(
      this.auth,
      email,
      password,
    );
    // Falha no envio não desfaz o cadastro: o aviso no topo deixa reenviar.
    await sendEmailVerification(result.user).catch((error) => console.error(error));
    const user = mapFirebaseUser(result.user);
    if (!user) throw new Error("Failed to sign up");
    return user;
  }

  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(this.auth, email);
  }

  async signOut(): Promise<void> {
    await firebaseSignOut(this.auth);
  }
}
