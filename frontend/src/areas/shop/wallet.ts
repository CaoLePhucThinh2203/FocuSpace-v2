import { api, json } from "../../lib/api";

/**
 * Ví coin và đồ đã mua (Tính năng N, API 4.15–4.16). Danh sách đồ đã mua được nhớ ở LocalStorage
 * để khay trong Căn phòng biết món nào mở khóa cả khi mất mạng; số dư luôn hỏi server.
 */
export interface Wallet { balance: number; owned: string[] }

const OWNED_KEY = "focuspace.owned";

export function readOwned(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(OWNED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((c): c is string => typeof c === "string") : [];
  } catch { return []; }
}
function remember(w: Wallet): Wallet {
  try { localStorage.setItem(OWNED_KEY, JSON.stringify(w.owned)); } catch { /* bị chặn lưu */ }
  return w;
}
/** Đăng xuất: đồ đã mua thuộc tài khoản, máy này khóa lại. */
export function clearOwned(): void { try { localStorage.removeItem(OWNED_KEY); } catch { /* bị chặn lưu */ } }

export const fetchWallet = async (): Promise<Wallet> => remember(await api<Wallet>("/me/wallet"));
export const buyItem = async (code: string): Promise<Wallet> => remember(await api<Wallet>("/me/items", { method: "POST", body: json({ code }) }));
