"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {useAccount, useDisconnect, useSignMessage} from "wagmi";
import {
  AuthUser,
  clearAuthSession,
  defaultUsername,
  fetchAuthMessage,
  getAuthToken,
  getAuthUser,
  getOrCreateEnvelopeKey,
  isAbortError,
  loginWithWallet,
} from "@/lib/api";

export const WALLET_DISCONNECTED_EVENT = "envelope:wallet-disconnected";

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  ready: boolean;
  signingIn: boolean;
  error: string | null;
  ensureAuth: () => Promise<AuthUser>;
  /** Clear last sign-in failure so ensureAuth may run again. */
  clearAuthError: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function sessionMatchesWallet(address: string): {
  user: AuthUser;
  token: string;
} | null {
  const token = getAuthToken();
  const user = getAuthUser();
  if (!token || !user) return null;
  if (user.wallet.toLowerCase() !== address.toLowerCase()) return null;
  return {user, token};
}

export function AuthProvider({children}: {children: ReactNode}) {
  const {address, isConnected} = useAccount();
  const {signMessageAsync} = useSignMessage();
  const {disconnectAsync} = useDisconnect();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signedOutRef = useRef(false);
  const authGenRef = useRef(0);
  /** Single in-flight login so MetaMask is only prompted once. */
  const inflightRef = useRef<Promise<AuthUser> | null>(null);
  /** Block auto-retry storms after a failed login for this wallet. */
  const failedWalletRef = useRef<string | null>(null);
  const errorRef = useRef<string | null>(null);

  useEffect(() => {
    const t = getAuthToken();
    const u = getAuthUser();
    if (t && u) {
      setToken(t);
      setUser(u);
    }
    setReady(true);
  }, []);

  // Clear session when wallet address changes (or after intentional sign-out)
  useEffect(() => {
    if (!ready) return;
    if (!isConnected || !address) {
      if (signedOutRef.current) {
        clearAuthSession();
        setUser(null);
        setToken(null);
      }
      return;
    }
    signedOutRef.current = false;
    if (failedWalletRef.current && failedWalletRef.current !== address.toLowerCase()) {
      failedWalletRef.current = null;
      errorRef.current = null;
      setError(null);
    }
    if (user && user.wallet.toLowerCase() !== address.toLowerCase()) {
      clearAuthSession();
      setUser(null);
      setToken(null);
      inflightRef.current = null;
      failedWalletRef.current = null;
      errorRef.current = null;
      setError(null);
    }
  }, [address, isConnected, ready, user]);

  const clearAuthError = useCallback(() => {
    failedWalletRef.current = null;
    errorRef.current = null;
    setError(null);
  }, []);

  const ensureAuth = useCallback(async () => {
    if (signedOutRef.current) throw new Error("Signed out");
    if (!address) throw new Error("Connect a wallet first");

    if (user && token && user.wallet.toLowerCase() === address.toLowerCase()) {
      return user;
    }

    const stored = sessionMatchesWallet(address);
    if (stored) {
      setUser(stored.user);
      setToken(stored.token);
      failedWalletRef.current = null;
      errorRef.current = null;
      setError(null);
      return stored.user;
    }

    if (inflightRef.current) {
      return inflightRef.current;
    }

    if (failedWalletRef.current === address.toLowerCase()) {
      throw new Error(errorRef.current || "Sign-in failed — reconnect or refresh to retry");
    }

    const gen = ++authGenRef.current;
    setSigningIn(true);
    errorRef.current = null;
    setError(null);

    const promise = (async (): Promise<AuthUser> => {
      try {
        const username = defaultUsername(address);
        const envelopePublicKey = getOrCreateEnvelopeKey(address);
        const message = await fetchAuthMessage({
          wallet: address,
          username,
          envelopePublicKey,
        });
        if (signedOutRef.current || gen !== authGenRef.current) {
          throw new Error("Signed out");
        }
        const signature = await signMessageAsync({message});
        if (signedOutRef.current || gen !== authGenRef.current) {
          throw new Error("Signed out");
        }
        const {token: nextToken, user: nextUser} = await loginWithWallet({
          wallet: address,
          username,
          envelopePublicKey,
          signature,
        });
        if (signedOutRef.current || gen !== authGenRef.current) {
          throw new Error("Signed out");
        }
        failedWalletRef.current = null;
        errorRef.current = null;
        setToken(nextToken);
        setUser(nextUser);
        return nextUser;
      } catch (err) {
        if (isAbortError(err)) throw err;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg !== "Signed out") {
          failedWalletRef.current = address.toLowerCase();
          errorRef.current = msg;
          setError(msg);
        }
        throw err;
      } finally {
        if (gen === authGenRef.current) {
          setSigningIn(false);
          inflightRef.current = null;
        }
      }
    })();

    inflightRef.current = promise;
    return promise;
  }, [address, signMessageAsync, token, user]);

  const signOut = useCallback(async () => {
    signedOutRef.current = true;
    authGenRef.current += 1;
    inflightRef.current = null;
    failedWalletRef.current = null;
    errorRef.current = null;
    setSigningIn(false);
    setError(null);
    clearAuthSession();
    setUser(null);
    setToken(null);

    if (typeof window !== "undefined") {
      sessionStorage.setItem("envelope.manual-disconnect", "1");
      window.dispatchEvent(new Event(WALLET_DISCONNECTED_EVENT));
      try {
        localStorage.removeItem("wagmi.store");
        localStorage.removeItem("wagmi.recentConnectorId");
      } catch {
        /* ignore */
      }
      document
        .querySelectorAll("wcm-modal, w3m-modal, wcm-overlay, [id^='w3m-'], [class*='WalletConnect']")
        .forEach((el) => {
          try {
            el.remove();
          } catch {
            /* ignore */
          }
        });
    }

    try {
      await disconnectAsync();
    } catch {
      /* ignore */
    }
  }, [disconnectAsync]);

  const value = useMemo(
    () => ({user, token, ready, signingIn, error, ensureAuth, clearAuthError, signOut}),
    [user, token, ready, signingIn, error, ensureAuth, clearAuthError, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
