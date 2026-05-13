import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  suppressErrorRendering: true,
});

interface ParsedNode {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rounded' | 'rect' | 'circle' | 'diamond' | 'hexagon';
  fill: string;
  stroke: string;
}

interface ParsedEdge {
  source: string;
  target: string;
  label?: string;
}

export interface MermaidParseResult {
  nodes: ParsedNode[];
  edges: ParsedEdge[];
}

export async function parseMermaid(code: string): Promise<MermaidParseResult> {
  // Detect diagram type
  const trimmed = code.trim();
  if (trimmed.startsWith('mindmap')) {
    return parseMindmap(code);
  }
  if (trimmed.startsWith('stateDiagram') || trimmed.startsWith('stateDiagram-v2')) {
    return parseStateDiagram(code);
  }

  // Parse structure from source code (much more reliable than SVG parsing)
  const { nodeMap, edges } = parseStructureFromSource(code);

  // Convert to node array
  const nodeIds = Array.from(nodeMap.keys());
  const nodes: ParsedNode[] = [];

  // Determine layout direction from code
  const isHorizontal = /graph\s+(LR|RL)/i.test(code);

  // Build adjacency for topological layout
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  nodeIds.forEach((id) => { inDegree.set(id, 0); children.set(id, []); });
  for (const edge of edges) {
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    const ch = children.get(edge.source) || [];
    ch.push(edge.target);
    children.set(edge.source, ch);
  }

  // Topological sort into layers
  const layers: string[][] = [];
  const visited = new Set<string>();
  let current = nodeIds.filter((id) => (inDegree.get(id) || 0) === 0);

  while (current.length > 0) {
    layers.push(current);
    current.forEach((id) => visited.add(id));
    const next: string[] = [];
    for (const id of current) {
      for (const child of (children.get(id) || [])) {
        if (!visited.has(child) && !next.includes(child)) {
          // Check all parents are visited
          const allParentsVisited = edges
            .filter((e) => e.target === child)
            .every((e) => visited.has(e.source));
          if (allParentsVisited) {
            next.push(child);
          }
        }
      }
    }
    // Add any remaining unvisited nodes
    if (next.length === 0) {
      const remaining = nodeIds.filter((id) => !visited.has(id));
      if (remaining.length > 0) {
        next.push(remaining[0]);
      }
    }
    current = next;
  }

  // Assign positions based on layer layout
  const nodeSpacingX = isHorizontal ? 220 : 180;
  const nodeSpacingY = isHorizontal ? 100 : 140;

  for (let layerIdx = 0; layerIdx < layers.length; layerIdx++) {
    const layer = layers[layerIdx];
    const layerWidth = layer.length * (isHorizontal ? nodeSpacingY : nodeSpacingX);
    const startOffset = -layerWidth / 2;

    for (let nodeIdx = 0; nodeIdx < layer.length; nodeIdx++) {
      const id = layer[nodeIdx];
      const info = nodeMap.get(id)!;
      const w = Math.max(info.label.length * 10 + 40, 100);
      const h = 50;

      let x: number, y: number;
      if (isHorizontal) {
        x = layerIdx * nodeSpacingX;
        y = startOffset + nodeIdx * nodeSpacingY;
      } else {
        x = startOffset + nodeIdx * nodeSpacingX;
        y = layerIdx * nodeSpacingY;
      }

      nodes.push({
        id,
        label: info.label,
        x,
        y,
        width: w,
        height: h,
        shape: info.shape,
        fill: '#e0e7ff',
        stroke: '#6366f1',
      });
    }
  }

  return { nodes, edges };
}

interface NodeInfo {
  label: string;
  shape: 'rounded' | 'rect' | 'circle' | 'diamond' | 'hexagon';
}

function parseStructureFromSource(code: string): { nodeMap: Map<string, NodeInfo>; edges: ParsedEdge[] } {
  const nodeMap = new Map<string, NodeInfo>();
  const edges: ParsedEdge[] = [];
  const lines = code.split('\n');

  // First pass: find node definitions with shapes
  // A[label] = rect, A(label) = rounded, A{label} = diamond, A((label)) = circle, A{{label}} = hexagon
  const nodeDefRegex = /(\w+)\s*(\[([^\]]+)\]|\(([^)]+)\)|\{([^}]+)\}|\(\(([^)]+)\)\)|\{\{([^}]+)\}\})/g;

  for (const line of lines) {
    let match;
    const tempLine = line;
    nodeDefRegex.lastIndex = 0;
    while ((match = nodeDefRegex.exec(tempLine)) !== null) {
      const id = match[1];
      if (id === 'graph' || id === 'flowchart' || id === 'subgraph' || id === 'end') continue;

      let label = '';
      let shape: NodeInfo['shape'] = 'rounded';

      if (match[3]) { label = match[3]; shape = 'rect'; }      // [label]
      else if (match[4]) { label = match[4]; shape = 'rounded'; } // (label)
      else if (match[5]) { label = match[5]; shape = 'diamond'; } // {label}
      else if (match[6]) { label = match[6]; shape = 'circle'; }  // ((label))
      else if (match[7]) { label = match[7]; shape = 'hexagon'; } // {{label}}

      nodeMap.set(id, { label, shape });
    }
  }

  // Second pass: find edges
  // Node references can include shape defs: A[label], B{label}, C(label), D((label)), E{{label}}
  const nodeRef = String.raw`(\w+)(?:\[[^\]]*\]|\([^)]*\)|\{\{[^}]*\}\}|\{[^}]*\})*`;
  const edgePattern = new RegExp(
    nodeRef + String.raw`\s*(-->|---|-\.->|==>|--[>x]|-.->|~~~)\s*(?:\|([^|]*)\|\s*)?` + nodeRef,
    'g'
  );

  for (const line of lines) {
    let match;
    edgePattern.lastIndex = 0;
    while ((match = edgePattern.exec(line)) !== null) {
      const source = match[1];
      const label = match[3]?.trim() || undefined;
      const target = match[4];

      if (!source || !target) continue;
      if (source === 'graph' || source === 'flowchart') continue;

      // Register nodes that appear in edges but weren't defined with shapes
      if (!nodeMap.has(source)) {
        nodeMap.set(source, { label: source, shape: 'rounded' });
      }
      if (!nodeMap.has(target)) {
        nodeMap.set(target, { label: target, shape: 'rounded' });
      }

      edges.push({ source, target, label });
    }
  }

  return { nodeMap, edges };
}

// === Mindmap parser ===

interface MindmapNode {
  id: string;
  label: string;
  depth: number;
  shape: ParsedNode['shape'];
  children: MindmapNode[];
  parent?: MindmapNode;
}

function parseMindmap(code: string): MermaidParseResult {
  const lines = code.split('\n');
  const nodes: ParsedNode[] = [];
  const edges: ParsedEdge[] = [];

  // Parse indentation-based tree structure
  const tree: MindmapNode[] = [];
  const stack: MindmapNode[] = [];
  let nodeCounter = 0;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\t/g, '  '); // normalize tabs to spaces
    if (!line.trim() || line.trim() === 'mindmap') continue;

    // Calculate indentation depth
    const indent = line.length - line.trimStart().length;
    const content = line.trim();

    // Parse shape and label from content
    // Patterns: id((label)), id(label), id[label], id{{label}}, or just plain text
    // Also handles: ((label)), (label), [label] without id prefix
    let label = content;
    let shape: ParsedNode['shape'] = 'rounded';

    // Try matching id + shape pattern first: root((Project)), A[Text], B(Round)
    const idShapeMatch = content.match(/^(\w+)\(\((.+)\)\)$/) ||   // id((label)) circle
                          content.match(/^(\w+)\{\{(.+)\}\}$/) ||   // id{{label}} hexagon
                          content.match(/^(\w+)\[(.+)\]$/) ||       // id[label] rect
                          content.match(/^(\w+)\((.+)\)$/);         // id(label) rounded

    if (idShapeMatch) {
      const shapeStr = content.slice(idShapeMatch[1].length);
      label = idShapeMatch[2];
      if (shapeStr.startsWith('((')) shape = 'circle';
      else if (shapeStr.startsWith('{{')) shape = 'hexagon';
      else if (shapeStr.startsWith('[')) shape = 'rect';
      else if (shapeStr.startsWith('(')) shape = 'rounded';
    } else if (content.startsWith('((') && content.endsWith('))')) {
      label = content.slice(2, -2);
      shape = 'circle';
    } else if (content.startsWith('(') && content.endsWith(')') && !content.startsWith('((')) {
      label = content.slice(1, -1);
      shape = 'rounded';
    } else if (content.startsWith('[') && content.endsWith(']')) {
      label = content.slice(1, -1);
      shape = 'rect';
    } else if (content.startsWith('{{') && content.endsWith('}}')) {
      label = content.slice(2, -2);
      shape = 'hexagon';
    } else if (content.startsWith(')') && content.endsWith('(')) {
      label = content.slice(1, -1);
      shape = 'rounded';
    }

    const id = `mm-${nodeCounter++}`;
    const node: MindmapNode = { id, label, depth: indent, shape, children: [] };

    // Find parent by walking up the stack
    while (stack.length > 0 && stack[stack.length - 1].depth >= indent) {
      stack.pop();
    }

    if (stack.length > 0) {
      const parent = stack[stack.length - 1];
      node.parent = parent;
      parent.children.push(node);
    } else {
      tree.push(node);
    }

    stack.push(node);
  }

  // Layout the tree radially / hierarchically
  layoutMindmapTree(tree, nodes, edges);

  console.log('[Mermaid] Parsed mindmap:', nodes.length, 'nodes,', edges.length, 'edges');
  console.log('[Mermaid] Edges:', edges.map(e => `${e.source} → ${e.target}`));

  return { nodes, edges };
}

function layoutMindmapTree(
  roots: MindmapNode[],
  outNodes: ParsedNode[],
  outEdges: ParsedEdge[]
) {
  if (roots.length === 0) return;

  const root = roots[0];
  const hSpacing = 200;
  const vSpacing = 70;

  // Count leaf nodes in a subtree for height calculation
  function countLeaves(node: MindmapNode): number {
    if (node.children.length === 0) return 1;
    return node.children.reduce((sum, c) => sum + countLeaves(c), 0);
  }

  function layoutSubtree(
    node: MindmapNode,
    x: number,
    yCenter: number,
    direction: 1 | -1, // 1 = right, -1 = left
    level: number
  ): void {
    const fill = level === 0 ? '#dbeafe' : level === 1 ? '#e0e7ff' : level === 2 ? '#f0fdf4' : '#f9fafb';
    const stroke = level === 0 ? '#3b82f6' : level === 1 ? '#6366f1' : level === 2 ? '#10b981' : '#9ca3af';
    const w = Math.max(node.label.length * 9 + 30, 90);
    const h = 40;

    outNodes.push({
      id: node.id,
      label: node.label,
      x,
      y: yCenter,
      width: w,
      height: h,
      shape: level === 0 ? 'circle' : node.shape,
      fill,
      stroke,
    });

    if (node.parent) {
      outEdges.push({ source: node.parent.id, target: node.id });
    }

    if (node.children.length === 0) return;

    // Calculate total height needed
    const totalLeaves = node.children.reduce((sum, c) => sum + countLeaves(c), 0);
    const totalHeight = totalLeaves * vSpacing;
    let currentY = yCenter - totalHeight / 2;

    for (const child of node.children) {
      const childLeaves = countLeaves(child);
      const childHeight = childLeaves * vSpacing;
      const childYCenter = currentY + childHeight / 2;

      layoutSubtree(child, x + hSpacing * direction, childYCenter, direction, level + 1);
      currentY += childHeight;
    }
  }

  // Place root at center, split children left and right
  const rootW = Math.max(root.label.length * 9 + 30, 90);
  outNodes.push({
    id: root.id,
    label: root.label,
    x: 0,
    y: 0,
    width: rootW,
    height: 50,
    shape: 'circle',
    fill: '#dbeafe',
    stroke: '#3b82f6',
  });

  // Split children into left and right halves
  const half = Math.ceil(root.children.length / 2);
  const rightChildren = root.children.slice(0, half);
  const leftChildren = root.children.slice(half);

  // Layout right side
  const rightLeaves = rightChildren.reduce((sum, c) => sum + countLeaves(c), 0);
  const rightHeight = rightLeaves * vSpacing;
  let rY = -rightHeight / 2;
  for (const child of rightChildren) {
    child.parent = root;
    const leaves = countLeaves(child);
    const h = leaves * vSpacing;
    layoutSubtree(child, hSpacing, rY + h / 2, 1, 1);
    rY += h;
  }

  // Layout left side
  const leftLeaves = leftChildren.reduce((sum, c) => sum + countLeaves(c), 0);
  const leftHeight = leftLeaves * vSpacing;
  let lY = -leftHeight / 2;
  for (const child of leftChildren) {
    child.parent = root;
    const leaves = countLeaves(child);
    const h = leaves * vSpacing;
    layoutSubtree(child, -hSpacing, lY + h / 2, -1, 1);
    lY += h;
  }
}

// === State Diagram parser ===

function parseStateDiagram(code: string): MermaidParseResult {
  const lines = code.split('\n');
  const nodeMap = new Map<string, { label: string; shape: ParsedNode['shape'] }>();
  const edges: ParsedEdge[] = [];

  // State diagram patterns:
  // [*] --> State1  (start)
  // State1 --> State2 : label
  // State1 --> [*]  (end)
  // state "Description" as s1

  const stateDefRegex = /state\s+"([^"]+)"\s+as\s+(\w+)/;
  const transitionRegex = /(\[?\*?\]?|\w+)\s*-->\s*(\[?\*?\]?|\w+)(?:\s*:\s*(.+))?/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('stateDiagram') || trimmed.startsWith('direction')) continue;

    // Check for state definition
    const defMatch = trimmed.match(stateDefRegex);
    if (defMatch) {
      nodeMap.set(defMatch[2], { label: defMatch[1], shape: 'rounded' });
      continue;
    }

    // Check for transition
    const transMatch = trimmed.match(transitionRegex);
    if (transMatch) {
      let source = transMatch[1];
      let target = transMatch[2];
      const label = transMatch[3]?.trim() || undefined;

      // Handle [*] for start/end states
      if (source === '[*]') {
        source = '__start__';
        if (!nodeMap.has(source)) {
          nodeMap.set(source, { label: '●', shape: 'circle' });
        }
      }
      if (target === '[*]') {
        target = '__end__';
        if (!nodeMap.has(target)) {
          nodeMap.set(target, { label: '◎', shape: 'circle' });
        }
      }

      // Register states
      if (!nodeMap.has(source)) {
        nodeMap.set(source, { label: source, shape: 'rounded' });
      }
      if (!nodeMap.has(target)) {
        nodeMap.set(target, { label: target, shape: 'rounded' });
      }

      edges.push({ source, target, label });
    }
  }

  // Layout using same topological approach as flowchart
  const nodeIds = Array.from(nodeMap.keys());
  const nodes: ParsedNode[] = [];

  // Build layers
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  nodeIds.forEach((id) => { inDegree.set(id, 0); children.set(id, []); });
  for (const edge of edges) {
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    const ch = children.get(edge.source) || [];
    ch.push(edge.target);
    children.set(edge.source, ch);
  }

  const layers: string[][] = [];
  const visited = new Set<string>();
  let current = nodeIds.filter((id) => (inDegree.get(id) || 0) === 0);

  while (current.length > 0) {
    layers.push(current);
    current.forEach((id) => visited.add(id));
    const next: string[] = [];
    for (const id of current) {
      for (const child of (children.get(id) || [])) {
        if (!visited.has(child) && !next.includes(child)) {
          const allParentsVisited = edges
            .filter((e) => e.target === child)
            .every((e) => visited.has(e.source));
          if (allParentsVisited) next.push(child);
        }
      }
    }
    if (next.length === 0) {
      const remaining = nodeIds.filter((id) => !visited.has(id));
      if (remaining.length > 0) next.push(remaining[0]);
    }
    current = next;
  }

  // Position nodes
  const spacingX = 180;
  const spacingY = 120;

  for (let layerIdx = 0; layerIdx < layers.length; layerIdx++) {
    const layer = layers[layerIdx];
    const layerWidth = layer.length * spacingX;
    const startOffset = -layerWidth / 2;

    for (let nodeIdx = 0; nodeIdx < layer.length; nodeIdx++) {
      const id = layer[nodeIdx];
      const info = nodeMap.get(id)!;
      const isSpecial = id === '__start__' || id === '__end__';
      const w = isSpecial ? 40 : Math.max(info.label.length * 10 + 30, 100);
      const h = isSpecial ? 40 : 44;

      nodes.push({
        id,
        label: info.label,
        x: startOffset + nodeIdx * spacingX,
        y: layerIdx * spacingY,
        width: w,
        height: h,
        shape: info.shape,
        fill: isSpecial ? '#1f2937' : '#dbeafe',
        stroke: isSpecial ? '#1f2937' : '#3b82f6',
      });
    }
  }

  return { nodes, edges };
}
