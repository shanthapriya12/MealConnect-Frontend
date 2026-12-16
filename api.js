const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export function getAccessToken() {
  return localStorage.getItem("access");
}

export async function apiRequest(path, options = {}) {
  const token = getAccessToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : response;

  if (!response.ok) {
    const detail = data?.detail || Object.values(data || {}).flat().join(" ") || "Request failed.";
    throw new Error(detail);
  }
  return data;
}

export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  return data?.results || [];
}
