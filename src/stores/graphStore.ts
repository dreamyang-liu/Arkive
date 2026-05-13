import { create } from 'zustand';
import {
  applyNodeChanges,
  applyEdgeChanges,
  type NodeChange,
  type EdgeChange,
  type Connection,
  addEdge,
  MarkerType,
} from '@xyflow/react';
import type { AppNode, AppEdge, LayoutMode, AppNodeData, EdgeStyleData } from '../models/graph';
import { DEFAULT_NODE_SIZE } from '../models/graph';
import { loadManifest, saveManifest, manifestToFlow, flowToManifest } from '../services/graphSerializer';
import { computeAutoEdges } from '../services/linkParser';
import { layoutEngine } from '../services/layoutEngine';

interface GraphState {
  nodes: AppNode[];
  edges: AppEdge[];
  viewport: { x: number; y: number; zoom: number };
  layoutMode: LayoutMode;
  vaultPath: string | null;
  isDirty: boolean;

  // Actions
  onNodesChange: (changes: NodeChange<AppNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<AppEdge>[]) => void;
  onConnect: (connection: Connection) => void;
  setViewport: (viewport: { x: number; y: number; zoom: number }) => void;

  addNode: (data: Partial<AppNodeData> & { type: AppNodeData['type'] }, position?: { x: number; y: number }) => string;
  removeNode: (id: string) => void;
  updateNodeData: (id: string, data: Partial<AppNodeData>) => void;
  updateNodeContent: (id: string, content: string) => void;

  setLayoutMode: (mode: LayoutMode) => void;
  toggleLayoutMode: () => void;

  addManualEdge: (source: string, target: string, options?: { label?: string; curveType?: string }) => void;
  addManyEdges: (edges: { source: string; target: string; label?: string; curveType?: string }[]) => void;
  updateEdgeStyle: (edgeId: string, style: Partial<Omit<EdgeStyleData, 'type'>>) => void;
  updateEdgeLabel: (edgeId: string, label: string) => void;

  openVault: (path: string) => Promise<void>;
  save: () => Promise<void>;
  recomputeAutoEdges: () => void;
}

// Debounced auto-save (2 seconds after last change)
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
function debouncedAutoSave() {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    const state = useGraphStore.getState();
    if (state.isDirty && state.vaultPath) {
      state.save();
    }
  }, 2000);
}

export const useGraphStore = create<GraphState>((set, get) => ({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  layoutMode: 'free',
  vaultPath: null,
  isDirty: false,

  onNodesChange: (changes) => {
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes),
      isDirty: true,
    }));
    debouncedAutoSave();
  },

  onEdgesChange: (changes) => {
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
      isDirty: true,
    }));
    debouncedAutoSave();
  },

  onConnect: (connection) => {
    const newEdge: AppEdge = {
      ...connection,
      id: `edge-${connection.source}-${connection.target}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'smoothstep',
      data: { type: 'manual' },
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: '#94a3b8' },
      reconnectable: true,
    } as AppEdge;
    set((state) => ({
      edges: addEdge(newEdge, state.edges),
      isDirty: true,
    }));
  },

  setViewport: (viewport) => {
    set({ viewport });
  },

  addNode: (data, position) => {
    const id = `node-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const pos = position || { x: Math.random() * 500, y: Math.random() * 500 };

    const nodeData: AppNodeData = {
      label: 'New Node',
      content: '',
      filePath: '',
      imagePath: '',
      width: DEFAULT_NODE_SIZE.width,
      height: DEFAULT_NODE_SIZE.height,
      sandboxed: true,
      ...data,
    } as AppNodeData;

    const newNode: AppNode = {
      id,
      type: data.type,
      position: pos,
      data: nodeData,
      style: { width: nodeData.width, height: nodeData.height },
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
      isDirty: true,
    }));

    return id;
  },

  removeNode: (id) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      isDirty: true,
    }));
  },

  updateNodeData: (id, data) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, ...data } as AppNodeData }
          : node
      ),
      isDirty: true,
    }));
  },

  updateNodeContent: (id, content) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, content } as AppNodeData }
          : node
      ),
      isDirty: true,
    }));
    // Recompute auto edges after content change
    get().recomputeAutoEdges();
  },

  setLayoutMode: (mode) => {
    const state = get();
    if (mode === 'force' && state.layoutMode !== 'force') {
      layoutEngine.start(state.nodes, state.edges, (positions) => {
        set((s) => ({
          nodes: s.nodes.map((node) => {
            const pos = positions.get(node.id);
            return pos ? { ...node, position: pos } : node;
          }),
        }));
      });
    } else if (mode === 'free' && state.layoutMode !== 'free') {
      layoutEngine.stop();
    }
    set({ layoutMode: mode, isDirty: true });
  },

  toggleLayoutMode: () => {
    const { layoutMode, setLayoutMode } = get();
    setLayoutMode(layoutMode === 'free' ? 'force' : 'free');
  },

  addManualEdge: (source, target, options) => {
    const newEdge: AppEdge = {
      id: `edge-${source}-${target}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      source,
      target,
      type: (options?.curveType as any) || 'straight',
      label: options?.label,
      data: { type: 'manual' },
      style: { stroke: '#94a3b8', strokeWidth: 1.5 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
    } as AppEdge;
    set((state) => ({
      edges: addEdge(newEdge, state.edges),
      isDirty: true,
    }));
  },

  addManyEdges: (edgeDefs) => {
    const newEdges: AppEdge[] = edgeDefs.map((def, i) => ({
      id: `edge-${def.source}-${def.target}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      source: def.source,
      target: def.target,
      type: (def.curveType as any) || 'straight',
      label: def.label,
      data: { type: 'manual' as const },
      style: { stroke: '#94a3b8', strokeWidth: 1.5 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
    } as AppEdge));

    set((s) => ({
      edges: [...s.edges, ...newEdges],
      isDirty: true,
    }));
  },

  updateEdgeStyle: (edgeId, style) => {
    set((state) => ({
      edges: state.edges.map((edge) => {
        if (edge.id !== edgeId) return edge;
        const newData: EdgeStyleData = { ...edge.data, type: edge.data?.type || 'manual', ...style };
        const strokeDasharray =
          newData.lineStyle === 'dashed' ? '8,4' :
          newData.lineStyle === 'dotted' ? '2,3' :
          undefined;
        const color = newData.color || '#94a3b8';
        const arrow = newData.arrow || 'end';
        const marker = { type: MarkerType.ArrowClosed, width: 16, height: 16, color };
        return {
          ...edge,
          type: newData.curveType || edge.type || 'smoothstep',
          data: newData,
          style: {
            stroke: color,
            strokeWidth: newData.width || 2,
            strokeDasharray,
          },
          markerEnd: (arrow === 'end' || arrow === 'both') ? marker : undefined,
          markerStart: (arrow === 'start' || arrow === 'both') ? marker : undefined,
          animated: false,
          reconnectable: true,
        } as AppEdge;
      }),
      isDirty: true,
    }));
  },

  updateEdgeLabel: (edgeId, label) => {
    set((state) => ({
      edges: state.edges.map((edge) =>
        edge.id === edgeId ? { ...edge, label: label || undefined } : edge
      ),
      isDirty: true,
    }));
  },

  openVault: async (path) => {
    const manifest = await loadManifest(path);
    const { nodes, edges } = manifestToFlow(manifest);

    set({
      vaultPath: path,
      nodes,
      edges,
      viewport: manifest.viewport,
      layoutMode: manifest.layoutMode,
      isDirty: false,
    });
  },

  save: async () => {
    const { vaultPath, nodes, edges, viewport, layoutMode } = get();
    if (!vaultPath) return;

    const manifest = flowToManifest(nodes, edges, viewport, layoutMode);
    await saveManifest(vaultPath, manifest);
    set({ isDirty: false });
  },

  recomputeAutoEdges: () => {
    const { nodes, edges } = get();
    const autoEdges = computeAutoEdges(nodes);
    // Keep manual edges, replace auto edges
    const manualEdges = edges.filter((e) => e.data?.type !== 'auto');
    set({ edges: [...manualEdges, ...autoEdges] });
  },
}));
