import { useCallback, useEffect, useMemo, useState } from "react";
import { api, tokenStorage } from "../lib/api.js";
import { AuthContext } from "./authContext.js";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStorage.get());
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(() => Boolean(tokenStorage.get()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    if (!token || user) return undefined;

    let cancelled = false;
    const controller = new AbortController();

    async function validateSession() {
      try {
        const data = await api.auth.me(token, controller.signal);
        if (!cancelled) {
          setUser(data.user);
          setInitializing(false);
        }
      } catch (error) {
        if (!cancelled && error?.name !== "AbortError") {
          clearSession();
          setInitializing(false);
        }
      }
    }

    validateSession();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token, user, clearSession]);

  const establishSession = useCallback((data) => {
    tokenStorage.set(data.token);
    setToken(data.token);
    setUser(data.user);
    setInitializing(false);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await api.auth.login(credentials);
      establishSession(data);
      return data.user;
    },
    [establishSession],
  );

  const register = useCallback(
    async (credentials) => {
      const data = await api.auth.register(credentials);
      establishSession(data);
      return data.user;
    },
    [establishSession],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      initializing,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout: clearSession,
    }),
    [token, user, initializing, login, register, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
