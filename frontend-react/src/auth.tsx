import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi, tokenKey } from "./api";
import { AuthContext, type AuthValue } from "./auth-context";
import type { CurrentUser, Role } from "./types";
function toCurrentUser(data: { username: string; authorities: string[] }): CurrentUser {
  const authorities = data.authorities || [];
  const role: Role | null = authorities.includes("ROLE_ADMIN") ? "ADMIN"
    : authorities.includes("ROLE_INSTRUCTOR") ? "INSTRUCTOR"
      : authorities.includes("ROLE_STUDENT") ? "STUDENT" : null;
  return { username: data.username, authorities, role };
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem(tokenKey)));
  const signOut = useCallback(() => {
    sessionStorage.removeItem(tokenKey);
    setUser(null);
    setLoading(false);
  }, []);
  useEffect(() => {
    let active = true;
    if (!sessionStorage.getItem(tokenKey)) return () => { active = false; };
    authApi.me()
      .then((data) => { if (active) setUser(toCurrentUser(data)); })
      .catch(() => { if (active) signOut(); })
      .finally(() => { if (active) setLoading(false); });
    const expire = () => { if (active) signOut(); };
    window.addEventListener("courseway:unauthorized", expire);
    return () => { active = false; window.removeEventListener("courseway:unauthorized", expire); };
  }, [signOut]);
  const signIn = useCallback(async (username: string, password: string) => {
    const result = await authApi.login(username, password);
    sessionStorage.setItem(tokenKey, result.token);
    try { setUser(toCurrentUser(await authApi.me())); }
    catch (error) { sessionStorage.removeItem(tokenKey); throw error; }
  }, []);
  const value: AuthValue = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}