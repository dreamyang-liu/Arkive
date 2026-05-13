import type { Node, Edge } from '@xyflow/react';

// === Persisted Data Types (stored in graph.json) ===

export type NodeType = 'markdown' | 'text' | 'image' | 'html' | 'web' | 'shape';
export type ShapeKind = 'rect' | 'rounded' | 'circle' | 'diamond' | 'hexagon' | 'pill';
export type EdgeType = 'manual' | 'auto';
export type LayoutMode = 'free' | 'force';

export type EdgeLineStyle = 'solid' | 'dashed' | 'dotted';
export type EdgeArrow = 'none' | 'end' | 'start' | 'both';

export type EdgeCurveType = 'smoothstep' | 'default' | 'straight' | 'step';

export interface EdgeStyleData {
  type: EdgeType;
  lineStyle?: EdgeLineStyle;
  color?: string;
  width?: number;
  arrow?: EdgeArrow;
  curveType?: EdgeCurveType;
}

export interface NodeData {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  size: { width: number; height: number };
  filePath?: string;
  content?: string;
  imagePath?: string;
  url?: string;
  label?: string;
  metadata?: Record<string, unknown>;
}

export interface EdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  type: EdgeType;
  lineStyle?: EdgeLineStyle;
  color?: string;
  width?: number;
}

export interface GraphManifest {
  version: 1;
  nodes: NodeData[];
  edges: EdgeData[];
  viewport: { x: number; y: number; zoom: number };
  layoutMode: LayoutMode;
}

// === XYFlow Node Data (used at runtime) ===

export interface MarkdownNodeData {
  type: 'markdown';
  filePath: string;
  content: string;
  label: string;
  width: number;
  height: number;
  [key: string]: unknown;
}

export interface TextNodeData {
  type: 'text';
  content: string;
  label: string;
  width: number;
  height: number;
  [key: string]: unknown;
}

export interface ImageNodeData {
  type: 'image';
  imagePath: string;
  label: string;
  width: number;
  height: number;
  [key: string]: unknown;
}

export interface HtmlNodeData {
  type: 'html';
  filePath: string;
  content: string;
  label: string;
  width: number;
  height: number;
  sandboxed: boolean;
  [key: string]: unknown;
}

export interface WebNodeData {
  type: 'web';
  url: string;
  label: string;
  width: number;
  height: number;
  [key: string]: unknown;
}

export type FontFamily = 'system' | 'inter' | 'mono' | 'handwriting' | 'serif';

export interface ShapeNodeData {
  type: 'shape';
  shapeKind: ShapeKind;
  label: string;
  content: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  width: number;
  height: number;
  fontFamily?: FontFamily;
  fontSize?: number;
  sketch?: boolean;
  [key: string]: unknown;
}

export type AppNodeData = MarkdownNodeData | TextNodeData | ImageNodeData | HtmlNodeData | WebNodeData | ShapeNodeData;
export type AppNode = Node<AppNodeData>;
export type AppEdge = Edge & { data?: EdgeStyleData };

// === File System Types ===

export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  extension: string | null;
}

// === Default values ===

export const DEFAULT_NODE_SIZE = { width: 160, height: 70 };

export const EDGE_COLORS = [
  '#94a3b8', // gray (default)
  '#6366f1', // indigo
  '#ef4444', // red
  '#f59e0b', // amber
  '#10b981', // green
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#ec4899', // pink
];

export const EMPTY_MANIFEST: GraphManifest = {
  version: 1,
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  layoutMode: 'free',
};
