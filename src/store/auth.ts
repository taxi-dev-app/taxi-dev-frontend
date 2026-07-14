import { create } from 'zustand';

export interface AdminUser {
  name: string;
  email?: string;
  phone?: string;
  role: string;
}

interface AuthState {
  token: string | null;
  user: AdminUser | null;
  expiresAt: number | null; // Unix timestamp (ms)
  loading: boolean;
  error: string | null;
  setToken: (token: string | null) => void;
  setUser: (user: AdminUser | null) => void;
  setExpiresAt: (ts: number | null) => void;
  setLoading: (value: boolean) => void;
  setError: (message: string | null) => void;
  isSessionValid: () => boolean;
  logout: () => void;
}

function readLocalStorage<T>(key: string, parse = false): T | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  if (parse) {
    try { return JSON.parse(raw) as T; } catch { return null; }
  }
  return raw as unknown as T;
}

// Read stored expiry and discard everything if already expired
const storedExpiry = readLocalStorage<number>('admin_expires_at');
const isExpired = storedExpiry !== null && Date.now() > storedExpiry;
if (isExpired && typeof window !== 'undefined') {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  localStorage.removeItem('admin_expires_at');
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: isExpired ? null : readLocalStorage<string>('admin_token'),
  user: isExpired ? null : readLocalStorage<AdminUser>('admin_user', true),
  expiresAt: isExpired ? null : storedExpiry,
  loading: false,
  error: null,

  setToken: (token) => set(() => {
    if (typeof window !== 'undefined') {
      if (token) localStorage.setItem('admin_token', token);
      else localStorage.removeItem('admin_token');
    }
    return { token };
  }),

  setUser: (user) => set(() => {
    if (typeof window !== 'undefined') {
      if (user) localStorage.setItem('admin_user', JSON.stringify(user));
      else localStorage.removeItem('admin_user');
    }
    return { user };
  }),

  setExpiresAt: (ts) => set(() => {
    if (typeof window !== 'undefined') {
      if (ts) localStorage.setItem('admin_expires_at', String(ts));
      else localStorage.removeItem('admin_expires_at');
    }
    return { expiresAt: ts };
  }),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  /** Returns true only if there is a token, role is admin/superadmin, and session has not expired. */
  isSessionValid: () => {
    const { token, user, expiresAt } = get();
    if (!token || !user) return false;
    if (!user.role) return false;
    if (expiresAt !== null && Date.now() > expiresAt) return false;
    return true;
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      localStorage.removeItem('admin_expires_at');
    }
    set({ token: null, user: null, expiresAt: null });
  },
}));
