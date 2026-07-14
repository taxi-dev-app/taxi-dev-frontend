import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  title: string;
  message?: string;
  type?: ToastType;
  duration?: number;
  isDismissing?: boolean;
}

interface UIState {
  // Sidebar State
  sidebarCollapsed: boolean;
  sidebarMobileOpen: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setSidebarMobileOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  // Modal State
  activeModal: string | null;
  modalData: any;
  openModal: (modalId: string, data?: any) => void;
  closeModal: () => void;

  // Toast State
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id' | 'isDismissing'>) => void;
  dismissToast: (id: string) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  // Sidebar
  sidebarCollapsed: false,
  sidebarMobileOpen: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setSidebarMobileOpen: (open) => set({ sidebarMobileOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  // Modals
  activeModal: null,
  modalData: null,
  openModal: (modalId, data = null) => set({ activeModal: modalId, modalData: data }),
  closeModal: () => set({ activeModal: null, modalData: null }),

  // Toasts
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({ toasts: [...state.toasts, { id, ...toast }] }));
    
    // Auto-remove toast after duration (default: 3 seconds)
    const duration = toast.duration || 3000;
    if (duration !== Infinity) {
      setTimeout(() => {
        useUIStore.getState().dismissToast(id);
      }, duration);
    }
  },
  dismissToast: (id) => set((state) => ({
    toasts: state.toasts.map((t) => t.id === id ? { ...t, isDismissing: true } : t)
  })),
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
