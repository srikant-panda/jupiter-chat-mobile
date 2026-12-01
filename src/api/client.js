import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEYS = {
  ACCESS_TOKEN: "jupiter-chat.accessToken",
  REFRESH_TOKEN: "jupiter-chat.refreshToken",
  CUSTOM_API_URL: "jupiter-chat.customApiUrl",
};

const DEFAULT_API_URL = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || "http://10.0.2.2:3000/api"
).replace(/\/$/, "");

let accessToken = "";
let refreshToken = "";
let customApiUrl = "";

export async function initApiStorage() {
  try {
    const [storedAccess, storedRefresh, storedUrl] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
      AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
      AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_API_URL),
    ]);
    accessToken = storedAccess || "";
    refreshToken = storedRefresh || "";
    customApiUrl = (storedUrl || "").trim().replace(/\/$/, "");
  } catch {}
}

export function getApiBaseUrl() {
  return customApiUrl || DEFAULT_API_URL;
}

export async function setCustomApiUrl(url) {
  const clean = (url || "").trim().replace(/\/$/, "");
  customApiUrl = clean;
  if (clean) {
    await AsyncStorage.setItem(STORAGE_KEYS.CUSTOM_API_URL, clean);
  } else {
    await AsyncStorage.removeItem(STORAGE_KEYS.CUSTOM_API_URL);
  }
}

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => refreshToken;

export async function setTokens(nextAccess, nextRefresh) {
  accessToken = nextAccess || "";
  if (nextRefresh !== undefined) {
    refreshToken = nextRefresh || "";
  }
  const ops = [];
  if (accessToken) {
    ops.push(AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken));
  } else {
    ops.push(AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN));
  }
  if (nextRefresh !== undefined) {
    if (refreshToken) {
      ops.push(AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken));
    } else {
      ops.push(AsyncStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN));
    }
  }
  await Promise.all(ops).catch(() => {});
}

export async function setAccessToken(t) {
  await setTokens(t, t ? undefined : "");
}

const stripBearer = (v) =>
  String(v || "")
    .replace(/^Bearer\s+/i, "")
    .trim();

const uncachedUrl = (path) => {
  const base = getApiBaseUrl();
  return `${base}${path}${path.includes("?") ? "&" : "?"}_=${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
};

async function parseResponseBody(r) {
  const t = await r.text();
  if (!t) return {};
  try {
    return JSON.parse(t);
  } catch {
    return { message: t };
  }
}

async function raw(path, opts = {}) {
  const base = getApiBaseUrl();
  const headers = {
    "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
    Pragma: "no-cache",
    ...(opts.headers || {}),
  };
  if (opts.body !== undefined && !(opts.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (opts.useRefreshToken && refreshToken) {
    headers["x-refresh-token"] = refreshToken;
  }

  const method = (opts.method || "GET").toUpperCase();
  const url =
    method === "GET" || method === "HEAD" ? uncachedUrl(path) : `${base}${path}`;

  const response = await fetch(url, {
    ...opts,
    method,
    headers,
  });
  return { response, data: await parseResponseBody(response) };
}

export function isAgeRequiredError(error) {
  if (!error) return false;
  if (error.status === 422) return true;
  const msg = String(error.message || "").toLowerCase();
  return (
    msg.includes("age is required") ||
    msg.includes("set your age") ||
    msg.includes("provide age")
  );
}

let refreshPromise = null;
async function doRefreshAccessToken() {
  if (!refreshToken) return false;
  try {
    const { response, data } = await raw("/auth/refresh", {
      method: "POST",
      useRefreshToken: true,
    });
    const t = stripBearer(
      response.headers.get("Authorization") || data?.token || data?.accessToken
    );
    if (t) {
      await setTokens(t);
      return true;
    }
    if (!response.ok) {
      if (
        response.status === 422 ||
        isAgeRequiredError({ status: response.status, message: data?.message })
      ) {
        const err = new Error(data?.message || "Age is required.");
        err.status = 422;
        throw err;
      }
      await setTokens("", "");
      return false;
    }
    await setTokens("", "");
    return false;
  } catch (err) {
    if (isAgeRequiredError(err)) throw err;
    await setTokens("", "");
    return false;
  }
}

export async function refreshAccessToken() {
  refreshPromise ||= doRefreshAccessToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function request(path, opts = {}, retry = true) {
  const r = await raw(path, opts);
  if (r.response.status === 401 && retry && !path.startsWith("/auth/refresh")) {
    const ok = await refreshAccessToken();
    if (ok) return request(path, opts, false);
  }
  if (!r.response.ok) {
    const e = new Error(
      r.data?.message ||
        r.data?.errors?.map?.((x) => x.message).join(" ") ||
        `Request failed (${r.response.status})`
    );
    e.status = r.response.status;
    e.payload = r.data;
    throw e;
  }
  return r.data;
}

export async function login(email, password) {
  const { response, data } = await raw("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    const e = new Error(data?.message || `Login failed (${response.status})`);
    e.payload = data;
    throw e;
  }
  const nextAccess = stripBearer(
    response.headers.get("Authorization") || data?.accessToken || data?.token
  );
  if (!nextAccess) {
    throw new Error("Login succeeded but no Authorization token was returned.");
  }
  await setTokens(nextAccess, data?.refreshToken || refreshToken);
  return data;
}

export async function signup(name, email, password, age) {
  const { response, data } = await raw("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name, email, password, age: Number(age) }),
  });
  if (!response.ok) {
    const e = new Error(data?.message || `Signup failed (${response.status})`);
    e.payload = data;
    throw e;
  }
  const nextAccess = stripBearer(
    response.headers.get("Authorization") || data?.accessToken || data?.token
  );
  if (!nextAccess) {
    throw new Error("Signup succeeded but no Authorization token was returned.");
  }
  await setTokens(nextAccess, data?.refreshToken || refreshToken);
  return data;
}

export async function logout() {
  try {
    if (refreshToken || accessToken) {
      await raw("/auth/logout", { method: "POST", useRefreshToken: true });
    }
  } finally {
    await setTokens("", "");
  }
}

export function getGoogleLoginUrl(redirectUrl) {
  const base = getApiBaseUrl();
  return `${base}/auth/login/google?redirect_url=${encodeURIComponent(redirectUrl)}`;
}

export async function exchangeOAuthCode(code, provider = "google") {
  const { response, data } = await raw("/auth/mobile/code", {
    method: "POST",
    body: JSON.stringify({ code, provider }),
  });
  if (!response.ok) {
    const e = new Error(data?.message || `Code exchange failed (${response.status})`);
    e.status = response.status;
    e.payload = data;
    throw e;
  }
  const nextAccess = stripBearer(
    response.headers.get("Authorization") ||
      data?.accessToken ||
      data?.access_token ||
      data?.token
  );
  const nextRefresh = data?.refreshToken || data?.refresh_token;
  if (nextAccess || nextRefresh) {
    await setTokens(nextAccess, nextRefresh);
  }
  return data;
}

export async function completeAuth(age) {
  return request("/auth/completeAuth", {
    method: "PUT",
    body: JSON.stringify({ age: Number(age) }),
  });
}

export async function getMe() {
  return request("/user/get-me");
}

export async function deleteUserAccount() {
  return request("/user/", { method: "DELETE" });
}

export async function getRecentChats() {
  const d = await request("/chat/getRecentChat");
  return Array.isArray(d?.chats) ? d.chats : [];
}

export async function getMessages(id) {
  const d = await request(`/message/${id}`);
  return Array.isArray(d?.data) ? d.data : [];
}

export async function deleteChat(id) {
  return request(`/chat/${id}`, { method: "DELETE" });
}

export async function getModels() {
  return request("/models");
}

export const updateProfile = (values) =>
  request("/user/profile", { method: "PATCH", body: JSON.stringify(values) });
export const createShare = (id) =>
  request(`/share/chat/${encodeURIComponent(id)}`, { method: "POST" });
export const listShares = () => request("/share");
export const revokeShare = (token) =>
  request(`/share/${encodeURIComponent(token)}`, { method: "DELETE" });

export async function getSharedChat(token) {
  const base = getApiBaseUrl();
  const response = await fetch(`${base}/share/${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  const data = await parseResponseBody(response);
  if (!response.ok) throw new Error(data.message || "This share link is unavailable.");
  return data;
}

export function shareUrl(token) {
  const configured = process.env.EXPO_PUBLIC_SHARE_URL?.trim();
  if (!configured) {
    throw new Error(
      "Set EXPO_PUBLIC_SHARE_URL to your public web app URL to share from the mobile app."
    );
  }
  const url = new URL(configured);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("The share URL must use HTTPS or HTTP.");
  }
  return `${configured.replace(/\/$/, "")}/share/${encodeURIComponent(token)}`;
}

/**
 * Incremental SSE client using XMLHttpRequest so streaming works reliably
 * on React Native Android (Hermes / OkHttp) without ReadableStream polyfills.
 */
export async function streamMessage({
  content,
  chatId,
  model,
  webSearch = false,
  onEvent,
  temporary = false,
  history = [],
  signal,
}) {
  function attempt(retry = true) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        const abortErr = new Error("Aborted");
        abortErr.name = "AbortError";
        reject(abortErr);
        return;
      }

      const base = getApiBaseUrl();
      const path = chatId ? `/message/${chatId}/stream` : `/message/stream`;
      const url = `${base}${path}?_=${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const xhr = new XMLHttpRequest();
      let processedLen = 0;
      let sseBuffer = "";
      let settled = false;

      const emitFrame = (rawEvent) => {
        const lines = rawEvent.split("\n");
        let event = "message";
        let data = "";
        for (const line of lines) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          else if (line.startsWith("data:")) data += line.slice(5).trimStart();
        }
        if (!data) return;
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = { text: data };
        }
        onEvent(event, parsed);
      };

      const flushChunk = (isFinal = false) => {
        const full = xhr.responseText || "";
        if (full.length > processedLen) {
          sseBuffer += full.slice(processedLen);
          processedLen = full.length;
          const parts = sseBuffer.split(/\r?\n\r?\n/);
          sseBuffer = parts.pop() || "";
          for (const part of parts) {
            if (part.trim()) emitFrame(part);
          }
        }
        if (isFinal && sseBuffer.trim()) {
          emitFrame(sseBuffer);
          sseBuffer = "";
        }
      };

      const onAbort = () => {
        xhr.abort();
        if (!settled) {
          settled = true;
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          reject(abortErr);
        }
      };

      if (signal) {
        signal.addEventListener("abort", onAbort, { once: true });
      }

      const cleanup = () => {
        if (signal) signal.removeEventListener("abort", onAbort);
      };

      xhr.open("POST", url, true);
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Accept", "text/event-stream");
      xhr.setRequestHeader("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate");
      if (accessToken) {
        xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
      }

      xhr.onprogress = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          flushChunk(false);
        }
      };

      xhr.onload = async () => {
        cleanup();
        if (settled) return;

        if (xhr.status === 401 && retry) {
          try {
            const ok = await refreshAccessToken();
            if (ok) {
              settled = true;
              resolve(attempt(false));
              return;
            }
          } catch (refreshErr) {
            settled = true;
            reject(refreshErr);
            return;
          }
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          settled = true;
          let errPayload = {};
          try {
            errPayload = JSON.parse(xhr.responseText || "{}");
          } catch {}
          const err = new Error(errPayload?.message || `Stream failed (${xhr.status})`);
          err.status = xhr.status;
          err.payload = errPayload;
          reject(err);
          return;
        }

        flushChunk(true);
        settled = true;
        resolve();
      };

      xhr.onerror = () => {
        cleanup();
        if (!settled) {
          settled = true;
          reject(new Error("Network error while streaming response."));
        }
      };

      xhr.send(
        JSON.stringify({
          content,
          model,
          webSearch: Boolean(webSearch),
          ...(temporary ? { temporary, history } : {}),
        })
      );
    });
  }

  return attempt(true);
}
