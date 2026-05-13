import { useEffect } from 'react';
import { useGraphStore } from '../stores/graphStore';

export function useAutoLinks() {
  const nodes = useGraphStore((s) => s.nodes);
  const recomputeAutoEdges = useGraphStore((s) => s.recomputeAutoEdges);

  useEffect(() => {
    // Recompute auto edges whenever nodes change
    // (debounced via React's batching)
    const hasMarkdown = nodes.some((n) => (n.data as any).type === 'markdown');
    if (hasMarkdown) {
      recomputeAutoEdges();
    }
  }, [nodes.length]); // Only recompute when node count changes
}
