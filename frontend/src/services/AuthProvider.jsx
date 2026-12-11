import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "./api";
import AuthContext from "./auth-context";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  updateCurrentUser,
} from "./auth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status !== 401) {
          setAuthError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    setAuthError("");
    try {
      const currentUser = await loginRequest(email, password);
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      setAuthError(getErrorMessage(error));
      throw error;
    }
  }

  async function register(name, email, password) {
    setAuthError("");
    try {
      const currentUser = await registerRequest(name, email, password);
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      setAuthError(getErrorMessage(error));
      throw error;
    }
  }

  async function logout() {
    await logoutRequest();
    setUser(null);
    setAuthError("");
  }

  async function saveProfile(profile) {
    const updatedUser = await updateCurrentUser(profile);
    setUser(updatedUser);
    return updatedUser;
  }

  const value = useMemo(
    () => ({ user, loading, authError, login, register, logout, saveProfile }),
    [user, loading, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
