import type { AppNode, AppEdge } from '../models/graph';

const WIKI_LINK_REGEX = /\[\[([^\]]+)\]\]/g;

export function parseWikiLinks(content: string): string[] {
  const links: string[] = [];
  let match;
  while ((match = WIKI_LINK_REGEX.exec(content)) !== null) {
    links.push(match[1].trim());
  }
  return links;
}

export function resolveLinksToEdges(
  sourceNodeId: string,
  links: string[],
  allNodes: AppNode[]
): AppEdge[] {
  const edges: AppEdge[] = [];

  for (const link of links) {
    // Try to find a node whose label or filePath stem matches the link
    const targetNode = allNodes.find((node) => {
      const data = node.data as any;
      const label = data.label?.toLowerCase();
      const filePathStem = data.filePath
        ?.split('/')
        .pop()
        ?.replace(/\.[^.]+$/, '')
        ?.toLowerCase();
      const linkLower = link.toLowerCase();
      return label === linkLower || filePathStem === linkLower;
    });

    if (targetNode && targetNode.id !== sourceNodeId) {
      edges.push({
        id: `auto-${sourceNodeId}-${targetNode.id}`,
        source: sourceNodeId,
        target: targetNode.id,
        animated: true,
        style: { strokeDasharray: '5,5', stroke: '#888' },
        data: { type: 'auto' as const },
      });
    }
  }

  return edges;
}

export function computeAutoEdges(nodes: AppNode[]): AppEdge[] {
  const allAutoEdges: AppEdge[] = [];

  for (const node of nodes) {
    const data = node.data as any;
    if (data.type === 'markdown' && data.content) {
      const links = parseWikiLinks(data.content);
      const edges = resolveLinksToEdges(node.id, links, nodes);
      allAutoEdges.push(...edges);
    }
  }

  // Deduplicate by id
  const seen = new Set<string>();
  return allAutoEdges.filter((edge) => {
    if (seen.has(edge.id)) return false;
    seen.add(edge.id);
    return true;
  });
}
