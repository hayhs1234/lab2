const TOKEN_STORAGE_KEY = "roombook_auth_token";
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new ApiError(response.status, data.error ?? "Có lỗi xảy ra khi kết nối máy chủ.");
  }

  return data as T;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getTodayVnDate(): string {
  const shifted = new Date(Date.now() + VN_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftVnDate(dateStr: string, deltaDays: number): string {
  const base = new Date(`${dateStr}T00:00:00+07:00`);
  const shifted = new Date(base.getTime() + deltaDays * 24 * 60 * 60 * 1000 + VN_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatVnTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() + VN_OFFSET_MS);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatVnDateLabel(isoOrDate: string): string {
  const datePart = isoOrDate.includes("T") ? isoOrDate.slice(0, 10) : isoOrDate;
  const date = new Date(`${datePart}T00:00:00+07:00`);
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function buildVnIso(dateStr: string, hhmm: string): string {
  return `${dateStr}T${hhmm}:00+07:00`;
}

// 07:00 .. 21:00 in 30-min increments
export const TIME_SLOTS_30M: string[] = (() => {
  const list: string[] = [];
  for (let m = 7 * 60; m <= 21 * 60; m += 30) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    list.push(`${hh}:${mm}`);
  }
  return list;
})();

