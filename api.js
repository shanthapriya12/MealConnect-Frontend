const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "access";
const REFRESH_TOKEN_KEY = "refresh";

export class ApiError extends Error {
  constructor(message, statusCode, data) {
    super(message);
    this.name = "ApiError";
    this.status = statusCode;
    this.data = data;
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function storeTokens(tokens) {
  if (tokens.access) localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  if (tokens.refresh) localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
}

function getErrorMessage(data, fallback) {
  if (typeof data === "string" && data.trim()) return data;
  if (data?.detail) return data.detail;
  if (data?.message) return data.message;

  if (data && typeof data === "object") {
    const firstError = Object.values(data).flat(Infinity).find(
      (value) => typeof value === "string" && value.trim()
    );
    if (firstError) return firstError;
  }

  return fallback;
}

async function readResponse(response) {
  if (response.status === 204) return null;

  const responseText = await response.text();
  if (!responseText) return null;

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

let refreshPromise;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refresh) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/accounts/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      const data = await readResponse(response);
      if (!response.ok || !data?.access) {
        clearAuthTokens();
        return false;
      }

      storeTokens(data);
      return true;
    } catch {
      clearAuthTokens();
      return false;
    } finally {
      refreshPromise = undefined;
    }
  })();

  return refreshPromise;
}

export async function apiRequest(
  path,
  { method = "GET", body, headers = {}, auth = true, retry = true, responseType = "json" } = {}
) {
  const requestHeaders = { Accept: "application/json", ...headers };
  let requestBody = body;

  if (body !== undefined && !(body instanceof FormData) && typeof body !== "string") {
    requestHeaders["Content-Type"] = requestHeaders["Content-Type"] || "application/json";
    requestBody = JSON.stringify(body);
  }

  if (auth && getAccessToken()) {
    requestHeaders.Authorization = `Bearer ${getAccessToken()}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/${String(path).replace(/^\/+/, "")}`,
    { method, headers: requestHeaders, body: requestBody }
  );

  if (response.status === 401 && auth && retry && await refreshAccessToken()) {
    return apiRequest(path, { method, body, headers, auth, retry: false, responseType });
  }

  const data = response.ok && responseType === "blob"
    ? await response.blob()
    : await readResponse(response);

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(data, `Request failed (${response.status}).`),
      response.status,
      data
    );
  }

  return data;
}

export async function loginWithEmail(email, password) {
  const tokens = await apiRequest("accounts/login/", {
    method: "POST",
    body: { email, password },
    auth: false,
  });

  if (!tokens?.access || !tokens?.refresh) {
    throw new ApiError("The server did not return valid login tokens.", 500, tokens);
  }

  storeTokens(tokens);
  return tokens;
}

export function registerAccount(account) {
  return apiRequest("accounts/register/", {
    method: "POST",
    body: account,
    auth: false,
  });
}

export function fetchProfile() {
  return apiRequest("accounts/profile/");
}

export function apiBlob(path, options = {}) {
  return apiRequest(path, { ...options, responseType: "blob" });
}

export async function apiList(path) {
  const items = [];
  const apiRoot = new URL(API_BASE_URL);
  const apiPathPrefix = apiRoot.pathname.replace(/\/$/, "");
  let page = await apiRequest(path);

  while (page) {
    if (Array.isArray(page)) return [...items, ...page];
    if (Array.isArray(page.results)) items.push(...page.results);
    if (!page.next) break;

    const nextUrl = new URL(page.next, `${API_BASE_URL}/`);
    const endpoint = `${nextUrl.pathname.slice(apiPathPrefix.length)}${nextUrl.search}`;
    page = await apiRequest(endpoint);
  }

  return items;
}

export async function logoutSession() {
  try {
    if (getAccessToken()) {
      await apiRequest("accounts/logout/", { method: "POST" });
    }
  } finally {
    clearAuthTokens();
  }
}
