const DEFAULT_API_URL = "http://localhost:8182/api/v1";

export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
  return url.replace(/\/$/, "");
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function getAuthHeaders(json = true): HeadersInit {
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("jwt_token");
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function raiseForStatus(res: Response): Promise<never> {
  let message = `Erreur HTTP ${res.status}`;
  let code: string | undefined;
  try {
    const data = await res.json();
    message = data?.message || data?.error || message;
    code = data?.code;
  } catch {
    code = undefined;
  }
  throw new ApiError(message, res.status, code);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, options);
  if (!res.ok) return raiseForStatus(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { headers: getAuthHeaders(false) });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    headers: getAuthHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiDelete<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "DELETE", headers: getAuthHeaders(false) });
}

export async function apiGetBlob(path: string): Promise<Blob> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, { headers: getAuthHeaders(false) });
  if (!res.ok) return raiseForStatus(res);
  return res.blob();
}
