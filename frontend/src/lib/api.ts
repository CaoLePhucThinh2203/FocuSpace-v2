/** Gọi API backend (docs/API.md). Tự làm mới access token một lần khi gặp 401. */
const BASE = import.meta.env.VITE_API_URL ?? "/api/v1";

export interface User { id: string; email: string; displayName: string; createdAt: string }
export interface Session { accessToken: string; expiresIn: number; user: User }
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public body?: unknown) { super(message); }
}

const DEFAULT_ERROR = "Có lỗi, hãy thử lại.";

let accessToken: string | null = null;
/* H12 — Tuấn Hưng (Lighthouse "Đã ghi lỗi vào console"): đánh dấu máy này đang có phiên đăng nhập.
   Khách chưa từng đăng nhập thì không gọi /auth/refresh, tránh lỗi 401 in ra console mỗi lần mở trang. */
const SESSION_HINT = "focuspace.session";
function hasSessionHint() { try { return localStorage.getItem(SESSION_HINT) === "1"; } catch { return true; } }
export const setAccessToken = (t: string | null) => {
  accessToken = t;
  try { if (t) localStorage.setItem(SESSION_HINT, "1"); else localStorage.removeItem(SESSION_HINT); } catch { /* bị chặn lưu cục bộ: bỏ qua */ }
};

async function raw<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  let res: Response;
  try {
    res = await fetch(BASE + path, { ...init, headers, credentials: "include" });
  } catch {
    throw new ApiError(0, "NETWORK", "Không kết nối được máy chủ.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body?.error?.code ?? "ERROR", body?.error?.message ?? DEFAULT_ERROR, body);
  return body as T;
}

let refreshing: Promise<Session | null> | null = null;
export function refreshSession(): Promise<Session | null> {
  if (!accessToken && !hasSessionHint()) return Promise.resolve(null);   // khách: không có phiên để làm mới
  refreshing ??= raw<Session>("/auth/refresh", { method: "POST" })
    .then((s) => { setAccessToken(s.accessToken); return s; })
    .catch(() => { setAccessToken(null); return null; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await raw<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.code === "UNAUTHENTICATED" && accessToken !== null) {
      if (await refreshSession()) return raw<T>(path, init);
    }
    throw e;
  }
}

/** Câu báo lỗi cho người dùng: lỗi từ API thì dùng câu của server, còn lại báo chung. */
export const errorMessage = (err: unknown): string => (err instanceof ApiError ? err.message : DEFAULT_ERROR);

export const json = (body: unknown) => JSON.stringify(body);
