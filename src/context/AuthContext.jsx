import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import * as api from "../api/client";

WebBrowser.maybeCompleteAuthSession();

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsAge, setNeedsAge] = useState(false);
  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [authSheetMode, setAuthSheetMode] = useState("login");

  const refreshUser = useCallback(async () => {
    try {
      if (!api.getAccessToken() && !(await api.refreshAccessToken())) {
        setUser(null);
        return;
      }
      const me = await api.getMe();
      setUser(me.data);
    } catch (err) {
      if (api.isAgeRequiredError(err)) {
        setNeedsAge(true);
      } else {
        await api.setTokens("", "");
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await api.initApiStorage();
        await refreshUser();
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser]);

  const requestAuth = (mode = "login") => {
    setAuthSheetMode(mode);
    setAuthSheetOpen(true);
  };

  const closeAuthModal = () => setAuthSheetOpen(false);

  const login = async (email, password) => {
    const data = await api.login(email, password);
    const me = await api.getMe();
    setUser(me.data);
    closeAuthModal();
    return data;
  };

  const signup = async (name, email, password, age) => {
    const data = await api.signup(name, email, password, age);
    const me = await api.getMe();
    setUser(me.data);
    closeAuthModal();
    return data;
  };

  const startGoogleLogin = async () => {
    const redirectUri = Linking.createURL("auth/callback");
    const authUrl = api.getGoogleLoginUrl(redirectUri);
    const res = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
    if (res.type === "success" && res.url) {
      const parsed = Linking.parse(res.url);
      const code = parsed.queryParams?.code;
      const provider = parsed.queryParams?.provider || "google";
      if (!code) {
        throw new Error("No authentication code returned from Google.");
      }
      await api.exchangeOAuthCode(String(code), String(provider));
      await refreshUser();
      closeAuthModal();
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  };

  const deleteAccount = async () => {
    try {
      await api.deleteUserAccount();
    } finally {
      await api.setTokens("", "");
      setUser(null);
    }
  };

  const completeAgeVerification = async (age) => {
    await api.completeAuth(age);
    setNeedsAge(false);
    await refreshUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        needsAge,
        setNeedsAge,
        authSheetOpen,
        authSheetMode,
        setAuthSheetMode,
        requestAuth,
        closeAuthModal,
        login,
        signup,
        logout,
        deleteAccount,
        refreshUser,
        completeAgeVerification,
        startGoogleLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
