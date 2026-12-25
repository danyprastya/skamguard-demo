/**
 * Authentication context — provides auth state to the entire app.
 * Supports email/password, Google sign-in, and anonymous (guest) access.
 *
 * DEMO MODE: When NEXT_PUBLIC_FIREBASE_API_KEY is absent, seamlessly
 * simulates sign-in, registration, Google sign-in, and sign-out using
 * localStorage so the Header avatar dropdown and AuthModal work 1:1
 * with the production UI without throwing Firebase errors.
 *
 * @module context/AuthContext
 */

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  signInAnonymously,
  GoogleAuthProvider,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/config";

const DEMO_USER_STORAGE_KEY = "skamguard_demo_user";

interface AuthContextValue {
  /** Current Firebase user, null if not loaded yet */
  user: User | null;
  /** True while checking initial auth state */
  isLoading: boolean;
  /** True if user is logged in with a real (non-anonymous) account */
  isAuthenticated: boolean;
  /** True if user is on a guest (anonymous) session */
  isGuest: boolean;
  /** Sign in with email + password */
  signInWithEmail: (email: string, password: string) => Promise<void>;
  /** Register with email + password */
  registerWithEmail: (email: string, password: string) => Promise<void>;
  /** Sign in with Google popup */
  signInWithGoogle: () => Promise<void>;
  /** Sign out */
  signOut: () => Promise<void>;
  /** Auth error message, if any */
  error: string | null;
  /** Clear error */
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const googleProvider = new GoogleAuthProvider();

/** Build a lightweight User-compatible object for demo mode */
function createDemoUser(params: { email: string; displayName: string }): User {
  return {
    uid: `demo-${params.email}`,
    email: params.email,
    displayName: params.displayName,
    photoURL: null,
    isAnonymous: false,
    emailVerified: true,
    phoneNumber: null,
    providerId: "firebase",
    metadata: {},
    providerData: [],
    refreshToken: "demo-refresh-token",
    tenantId: null,
    delete: async () => {},
    getIdToken: async () => "demo-id-token",
    getIdTokenResult: async () => ({
      token: "demo-id-token",
      authTime: new Date().toISOString(),
      issuedAtTime: new Date().toISOString(),
      expirationTime: new Date(Date.now() + 3600_000).toISOString(),
      signInProvider: "password",
      signInSecondFactor: null,
      claims: {},
    }),
    reload: async () => {},
    toJSON: () => ({ uid: `demo-${params.email}`, email: params.email, displayName: params.displayName }),
  } as unknown as User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isFirebaseConfigured = Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);

  useEffect(() => {
    // Demo mode: restore simulated user from localStorage if signed in, otherwise guest
    if (!isFirebaseConfigured) {
      try {
        const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { email: string; displayName: string };
          setUser(createDemoUser(parsed));
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
      setIsLoading(false);
      return;
    }

    try {
      const auth = getFirebaseAuth();
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setUser(firebaseUser);
          setIsLoading(false);
        } else {
          try {
            await signInAnonymously(auth);
          } catch {
            setUser(null);
            setIsLoading(false);
          }
        }
      });
      return unsubscribe;
    } catch {
      setIsLoading(false);
      return () => {};
    }
  }, [isFirebaseConfigured]);

  async function signInWithEmail(email: string, password: string) {
    setError(null);
    if (!isFirebaseConfigured) {
      if (!email.includes("@")) {
        setError("Invalid email address.");
        throw new Error("auth/invalid-email");
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        throw new Error("auth/weak-password");
      }
      await new Promise((r) => setTimeout(r, 450));
      const displayName = email.split("@")[0] || "Demo User";
      const demoProfile = { email, displayName };
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoProfile));
      setUser(createDemoUser(demoProfile));
      return;
    }

    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Sign in failed";
      setError(mapFirebaseError(message));
      throw err;
    }
  }

  async function registerWithEmail(email: string, password: string) {
    setError(null);
    if (!isFirebaseConfigured) {
      await signInWithEmail(email, password);
      return;
    }

    try {
      const auth = getFirebaseAuth();
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed";
      setError(mapFirebaseError(message));
      throw err;
    }
  }

  async function signInWithGoogle() {
    setError(null);
    if (!isFirebaseConfigured) {
      await new Promise((r) => setTimeout(r, 500));
      const demoProfile = { email: "demo@skamguard.my", displayName: "Demo User" };
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoProfile));
      setUser(createDemoUser(demoProfile));
      return;
    }

    try {
      const auth = getFirebaseAuth();
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Google sign in failed";
      setError(mapFirebaseError(message));
      throw err;
    }
  }

  async function signOut() {
    if (!isFirebaseConfigured) {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
      setUser(null);
      return;
    }

    try {
      const auth = getFirebaseAuth();
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn("Sign out error:", err);
    }
  }

  function clearError() {
    setError(null);
  }

  const isAuthenticated = !!user && !user.isAnonymous;
  const isGuest = !!user && user.isAnonymous;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        isGuest,
        signInWithEmail,
        registerWithEmail,
        signInWithGoogle,
        signOut,
        error,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

/** Map Firebase error codes to user-friendly messages */
function mapFirebaseError(message: string): string {
  if (message.includes("auth/email-already-in-use")) return "Email already registered. Try signing in.";
  if (message.includes("auth/invalid-email")) return "Invalid email address.";
  if (message.includes("auth/weak-password")) return "Password must be at least 6 characters.";
  if (message.includes("auth/user-not-found")) return "No account found with this email.";
  if (message.includes("auth/wrong-password")) return "Incorrect password.";
  if (message.includes("auth/invalid-credential")) return "Invalid email or password.";
  if (message.includes("auth/too-many-requests")) return "Too many attempts. Please try again later.";
  if (message.includes("auth/popup-closed-by-user")) return "Sign in cancelled.";
  return "Authentication failed. Please try again.";
}
