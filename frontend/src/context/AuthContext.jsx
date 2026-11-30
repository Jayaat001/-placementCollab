import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { setUnauthorizedHandler } from "../services/api";
import { getMe } from "../services/authService";
import { STORAGE_KEYS, readJSON, removeKey, writeJSON } from "../utils/storage";

const AuthContext = createContext(null);

export { dashboardPathFor } from "../utils/routes";

const readUser = () => {
  const u = readJSON(STORAGE_KEYS.user, null);
  return u && typeof u === "object" && u.role ? u : null;
};

const readToken = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.token) || null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children, refreshOnMount = true }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => (readUser() ? readToken() : null));
  const [user, setUser] = useState(() => (readToken() ? readUser() : null));

  const login = useCallback((userData, authToken) => {
    writeJSON(STORAGE_KEYS.user, userData);
    try {
      localStorage.setItem(STORAGE_KEYS.token, authToken);
    } catch {
      /* ignore */
    }
    setUser(userData);
    setToken(authToken);
  }, []);

  const logout = useCallback(() => {
    removeKey(STORAGE_KEYS.user);
    removeKey(STORAGE_KEYS.token);
    setUser(null);
    setToken(null);
  }, []);

  /** Merge fields into the stored user (e.g. after a profile/avatar update). */
  const updateUser = useCallback((changes) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...changes };
      writeJSON(STORAGE_KEYS.user, next);
      return next;
    });
  }, []);

  // A 401 from any API call clears the session and returns to /login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setToken(null);
      navigate("/login", { replace: true, state: { sessionExpired: true } });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  // Refresh the cached user from /auth/me once per session start.
  useEffect(() => {
    if (!refreshOnMount || !token) return;
    let active = true;
    getMe()
      .then((fresh) => {
        if (active && fresh && fresh.role) {
          writeJSON(STORAGE_KEYS.user, fresh);
          setUser(fresh);
        }
      })
      .catch(() => {
        /* network errors keep the cached user; 401 is handled by the interceptor */
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshOnMount, token]);

  const value = useMemo(
    () => ({
      user,
      token,
      role: user?.role ?? null,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      updateUser,
    }),
    [user, token, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
