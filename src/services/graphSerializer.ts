import { readTextFile, writeTextFile, fileExists } from './fileService';
import type { GraphManifest, NodeData, EdgeData, AppNode, AppEdge } from '../models/graph';
import { EMPTY_MANIFEST, DEFAULT_NODE_SIZE } from '../models/graph';

const MANIFEST_DIR = '.xhtml';
const MANIFEST_FILE = 'graph.json';

function getManifestPath(vaultPath: string): string {
  return `${vaultPath}/${MANIFEST_DIR}/${MANIFEST_FILE}`;
}

export async function loadManifest(vaultPath: string): Promise<GraphManifest> {
  const manifestPath = getManifestPath(vaultPath);
  const exists = await fileExists(manifestPath);

  if (!exists) {
    return { ...EMPTY_MANIFEST };
  }

  const content = await readTextFile(manifestPath);
  return JSON.parse(content) as GraphManifest;
}

export async function saveManifest(vaultPath: string, manifest: GraphManifest): Promise<void> {
  const manifestPath = getManifestPath(vaultPath);
  const content = JSON.stringify(manifest, null, 2);
  await writeTextFile(manifestPath, content);
}

export function manifestToFlow(manifest: GraphManifest): { nodes: AppNode[]; edges: AppEdge[] } {
  const nodes: AppNode[] = manifest.nodes.map((nd: NodeData) => ({
    id: nd.id,
    type: nd.type,
    position: nd.position,
    data: {
      type: nd.type,
      filePath: nd.filePath || '',
      content: nd.content || '',
      imagePath: nd.imagePath || '',
      label: nd.label || nd.filePath?.split('/').pop() || 'Node',
      width: nd.size.width,
      height: nd.size.height,
      sandboxed: true,
    } as any,
    style: { width: nd.size.width, height: nd.size.height },
  }));

  const edges: AppEdge[] = manifest.edges.map((ed: EdgeData) => ({
    id: ed.id,
    source: ed.source,
    target: ed.target,
    label: ed.label,
    animated: ed.type === 'auto',
    style: ed.type === 'auto' ? { strokeDasharray: '5,5', stroke: '#888' } : { stroke: '#555' },
    data: { type: ed.type },
  }));

  return { nodes, edges };
}

export function flowToManifest(
  nodes: AppNode[],
  edges: AppEdge[],
  viewport: { x: number; y: number; zoom: number },
  layoutMode: 'free' | 'force'
): GraphManifest {
  const manifestNodes: NodeData[] = nodes.map((node) => ({
    id: node.id,
    type: (node.data as any).type || 'text',
    position: node.position,
    size: {
      width: (node.data as any).width || DEFAULT_NODE_SIZE.width,
      height: (node.data as any).height || DEFAULT_NODE_SIZE.height,
    },
    filePath: (node.data as any).filePath || undefined,
    content: (node.data as any).content || undefined,
    imagePath: (node.data as any).imagePath || undefined,
    label: (node.data as any).label || undefined,
  }));

  const manifestEdges: EdgeData[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label as string | undefined,
    type: edge.data?.type || 'manual',
  }));

  return {
    version: 1,
    nodes: manifestNodes,
    edges: manifestEdges,
    viewport,
    layoutMode,
  };
}
