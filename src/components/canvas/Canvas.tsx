import { useCallback, useState, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type NodeTypes,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  ConnectionMode,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { NodeCard } from '../nodes/NodeCard';
import { ShapeNode } from '../nodes/ShapeNode';
import { CanvasControls } from './CanvasControls';
import { EdgeStylePanel } from './EdgeStylePanel';
import { NodeModal } from './NodeModal';
import { PropertiesPanel } from './PropertiesPanel';
import { useGraphStore } from '../../stores/graphStore';
import { useUIStore } from '../../stores/uiStore';

const nodeTypes: NodeTypes = {
  markdown: NodeCard as any,
  text: NodeCard as any,
  html: NodeCard as any,
  image: NodeCard as any,
  web: NodeCard as any,
  shape: ShapeNode as any,
};

// Custom minimap node with rounded shape
function MiniMapNode({ x, y, width, height, color }: any) {
  const rx = Math.min(width, height) * 0.3;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={rx}
      ry={rx}
      fill={color}
      stroke={color}
      strokeWidth={0.5}
      strokeOpacity={0.6}
      fillOpacity={0.85}
    />
  );
}

export function Canvas() {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const onNodesChange = useGraphStore((s) => s.onNodesChange);
  const onEdgesChange = useGraphStore((s) => s.onEdgesChange);
  const onConnect = useGraphStore((s) => s.onConnect);
  const setViewport = useGraphStore((s) => s.setViewport);
  const addNode = useGraphStore((s) => s.addNode);
  const toolMode = useUIStore((s) => s.toolMode);
  const setToolMode = useUIStore((s) => s.setToolMode);

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const drawStartRef = useRef<{ x: number; y: number } | null>(null);
  const [lineSource, setLineSource] = useState<string | null>(null);

  const isDrawingTool = ['rect', 'rounded', 'circle', 'diamond', 'text'].includes(toolMode);

  const handleEdgeClick = useCallback((_: any, edge: any) => {
    setSelectedEdgeId(edge.id);
  }, []);

  const handlePaneClick = useCallback((event: any) => {
    setSelectedEdgeId(null);

    // If drawing tool is active, create shape at click position
    if (isDrawingTool) {
      const bounds = event.target.closest('.react-flow')?.getBoundingClientRect();
      if (!bounds) return;

      // Use screenToFlowPosition if available, otherwise approximate
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;

      if (toolMode === 'text') {
        addNode({
          type: 'shape', shapeKind: 'rect', label: '', content: 'Text',
          fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1,
          width: 150, height: 40,
        } as any, { x, y });
      } else {
        addNode({
          type: 'shape', shapeKind: toolMode, label: '', content: '',
          fill: '#ffffff', stroke: '#6366f1', strokeWidth: 2, opacity: 1,
          width: 140, height: toolMode === 'circle' ? 140 : 80,
        } as any, { x, y });
      }

      // Switch back to select after placing
      setToolMode('select');
    }
  }, [isDrawingTool, toolMode, addNode]);

  const addManualEdge = useGraphStore((s) => s.addManualEdge);

  const handleNodeClick = useCallback((_: any, node: any) => {
    if (toolMode !== 'line') return;

    setLineSource((prev) => {
      if (!prev) {
        return node.id;
      } else {
        if (prev !== node.id) {
          addManualEdge(prev, node.id, { curveType: 'straight' });
        }
        return null;
      }
    });
  }, [toolMode, addManualEdge]);

  const handleReconnect = useCallback((oldEdge: any, newConnection: any) => {
    onEdgesChange([{ id: oldEdge.id, type: 'remove' }]);
    onConnect(newConnection);
  }, [onEdgesChange, onConnect]);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const reactFlowBounds = event.currentTarget.getBoundingClientRect();
      const dataStr = event.dataTransfer.getData('application/xhtml-node');

      if (dataStr) {
        const data = JSON.parse(dataStr);
        const position = {
          x: event.clientX - reactFlowBounds.left,
          y: event.clientY - reactFlowBounds.top,
        };
        addNode(data, position);
      }
    },
    [addNode]
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleMoveEnd = useCallback(
    (_: any, viewport: { x: number; y: number; zoom: number }) => {
      setViewport(viewport);
    },
    [setViewport]
  );

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange as OnNodesChange}
        onEdgesChange={onEdgesChange as OnEdgesChange}
        onConnect={onConnect as OnConnect}
        onEdgeClick={handleEdgeClick}
        onNodeClick={handleNodeClick}
        onReconnect={handleReconnect}
        onPaneClick={handlePaneClick}
        onMoveEnd={handleMoveEnd}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ maxZoom: 1, padding: 0.3 }}
        snapToGrid={false}
        nodeDragThreshold={2}
        deleteKeyCode={['Backspace', 'Delete']}
        selectionOnDrag={toolMode === 'lasso'}
        panOnDrag={toolMode === 'pan'}
        panOnScroll
        selectionKeyCode={toolMode === 'lasso' ? null : 'Shift'}
        nodesDraggable={toolMode === 'select' || toolMode === 'lasso'}
        elementsSelectable={toolMode !== 'pan'}
        zoomOnPinch
        minZoom={0.1}
        maxZoom={3}
        connectionLineStyle={{ stroke: '#6366f1', strokeWidth: 2.5 }}
        defaultEdgeOptions={{
          type: 'straight',
          style: { stroke: '#94a3b8', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: '#94a3b8' },
        }}
        style={{ background: 'var(--bg-canvas)' }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={2}
          color="var(--dot-color)"
        />
        <Controls
          position="bottom-right"
          showInteractive={false}
        />
        <MiniMap
          position="bottom-left"
          style={{
            width: 180,
            height: 120,
            borderRadius: 12,
            overflow: 'hidden',
            border: '1px solid #e5e7eb',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
          nodeComponent={MiniMapNode}
          nodeColor={(n) => {
            switch ((n.data as any)?.type) {
              case 'markdown': return '#6366f1';
              case 'text': return '#f59e0b';
              case 'html': return '#8b5cf6';
              case 'image': return '#10b981';
              case 'web': return '#0891b2';
              default: return '#94a3b8';
            }
          }}
          nodeStrokeWidth={0}
          maskColor="rgba(99, 102, 241, 0.05)"
          maskStrokeColor="#6366f1"
          maskStrokeWidth={1}
          pannable
          zoomable
          inversePan
        />
      </ReactFlow>
      <CanvasControls />
      {selectedEdgeId && (
        <EdgeStylePanel edgeId={selectedEdgeId} onClose={() => setSelectedEdgeId(null)} />
      )}
      <PropertiesPanel />
      <NodeModal />
    </div>
  );
}
