import { create } from 'zustand';

export type ToolMode = 'select' | 'lasso' | 'pan' | 'line' | 'rect' | 'rounded' | 'circle' | 'diamond' | 'text';

interface UIState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  selectedNodeId: string | null;
  isEditing: boolean;
  toolMode: ToolMode;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  selectNode: (id: string | null) => void;
  setEditing: (editing: boolean) => void;
  setToolMode: (mode: ToolMode) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  sidebarWidth: 260,
  selectedNodeId: null,
  isEditing: false,
  toolMode: 'select',

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  selectNode: (id) => set({ selectedNodeId: id }),
  setEditing: (editing) => set({ isEditing: editing }),
  setToolMode: (mode) => set({ toolMode: mode }),
}));
