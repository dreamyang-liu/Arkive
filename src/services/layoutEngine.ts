import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  type Simulation,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from 'd3-force';
import type { AppNode, AppEdge } from '../models/graph';

interface ForceNode extends SimulationNodeDatum {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ForceLink extends SimulationLinkDatum<ForceNode> {
  source: string | ForceNode;
  target: string | ForceNode;
}

export class LayoutEngine {
  private simulation: Simulation<ForceNode, ForceLink> | null = null;
  private onTick: ((nodes: Map<string, { x: number; y: number }>) => void) | null = null;

  start(
    nodes: AppNode[],
    edges: AppEdge[],
    onTick: (positions: Map<string, { x: number; y: number }>) => void
  ) {
    this.onTick = onTick;

    const forceNodes: ForceNode[] = nodes.map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      width: (n.data as any).width || 300,
      height: (n.data as any).height || 200,
    }));

    const forceLinks: ForceLink[] = edges.map((e) => ({
      source: e.source,
      target: e.target,
    }));

    this.simulation = forceSimulation<ForceNode, ForceLink>(forceNodes)
      .force(
        'link',
        forceLink<ForceNode, ForceLink>(forceLinks)
          .id((d) => d.id)
          .distance(250)
      )
      .force('charge', forceManyBody().strength(-800))
      .force('center', forceCenter(0, 0))
      .force(
        'collision',
        forceCollide<ForceNode>().radius((d) => Math.max(d.width, d.height) / 2 + 20)
      )
      .alphaDecay(0.02)
      .on('tick', () => {
        if (!this.onTick) return;
        const positions = new Map<string, { x: number; y: number }>();
        for (const node of forceNodes) {
          positions.set(node.id, { x: node.x, y: node.y });
        }
        this.onTick(positions);
      });
  }

  stop() {
    if (this.simulation) {
      this.simulation.stop();
      this.simulation = null;
    }
    this.onTick = null;
  }

  reheat() {
    if (this.simulation) {
      this.simulation.alpha(0.3).restart();
    }
  }

  isRunning(): boolean {
    return this.simulation !== null;
  }
}

export const layoutEngine = new LayoutEngine();
