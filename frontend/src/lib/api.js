import { getActingEmployee } from "@/lib/itEmployees";
const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const KEY = "service_request_token";

export const getToken = () => localStorage.getItem(KEY);
export const saveToken = (token) => (token ? localStorage.setItem(KEY, token) : localStorage.removeItem(KEY));

export async function api(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const headers = {
    Accept: "application/json",
    ...(options.body && !isForm ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const acting = getActingEmployee(); // only honoured by the server for the shared Super Admin account
  if (token && acting) headers["X-IT-Employee"] = encodeURIComponent(acting);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 && token && path !== "/login") window.dispatchEvent(new Event("auth:expired"));
  if (!response.ok) {
    const errors = payload.errors ? Object.values(payload.errors).flat().join(" ") : "";
    throw new Error(errors || payload.message || `Request failed (${response.status})`);
  }
  return payload;
}

export async function apiBlob(path) {
  const token = getToken();
  const response = await fetch(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`, { headers: { Accept: '*/*', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  if (!response.ok) throw new Error(response.status === 403 ? 'You do not have permission to view this attachment.' : `Attachment request failed (${response.status})`);
  return response.blob();
}
