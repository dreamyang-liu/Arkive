import { useState } from 'react';
import { parseMermaid } from '../../services/mermaidParser';
import { useGraphStore } from '../../stores/graphStore';

interface MermaidDialogProps {
  onClose: () => void;
}

const EXAMPLES: Record<string, string> = {
  flowchart: `graph TD
    A[Start] --> B{Decision}
    B -->|Yes| C[Do Something]
    B -->|No| D[Do Other Thing]
    C --> E[End]
    D --> E`,
  mindmap: `mindmap
  root((Project))
    Design
      UI/UX
      Wireframes
      Prototypes
    Development
      Frontend
        React
        TypeScript
      Backend
        API
        Database
    Testing
      Unit Tests
      Integration`,
  'LR flow': `graph LR
    A[Input] --> B[Process]
    B --> C[Output]
    B --> D[Log]
    D --> E[Storage]`,
  'state': `stateDiagram-v2
    [*] --> Idle
    Idle --> Loading : fetch
    Loading --> Success : resolve
    Loading --> Error : reject
    Success --> Idle : reset
    Error --> Loading : retry
    Error --> Idle : dismiss
    Success --> [*]`,
};

export function MermaidDialog({ onClose }: MermaidDialogProps) {
  const [code, setCode] = useState(EXAMPLES.flowchart);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const addNode = useGraphStore((s) => s.addNode);
  const addManyEdges = useGraphStore((s) => s.addManyEdges);

  const handleImport = async () => {
    setError('');
    setLoading(true);

    try {
      const result = await parseMermaid(code);

      if (result.nodes.length === 0) {
        setError('No nodes found in diagram');
        setLoading(false);
        return;
      }

      // Calculate offset to place near center
      const offsetX = 200;
      const offsetY = 100;

      // Create nodes on canvas
      const idMap = new Map<string, string>(); // mermaid id -> canvas node id

      for (const node of result.nodes) {
        const canvasId = addNode(
          {
            type: 'shape',
            shapeKind: node.shape,
            label: node.label,
            content: node.label,
            fill: node.fill,
            stroke: node.stroke,
            strokeWidth: 2,
            opacity: 1,
            width: node.width,
            height: node.height,
          } as any,
          { x: node.x + offsetX, y: node.y + offsetY }
        );
        idMap.set(node.id, canvasId);
      }

      // Create all edges in one batch
      const isMindmap = code.trim().startsWith('mindmap');
      const curveType = isMindmap ? 'default' : 'smoothstep';
      const edgeDefs = result.edges
        .map((edge) => {
          const sourceId = idMap.get(edge.source);
          const targetId = idMap.get(edge.target);
          if (sourceId && targetId) {
            return { source: sourceId, target: targetId, label: edge.label, curveType };
          }
          return null;
        })
        .filter((e): e is NonNullable<typeof e> => e !== null);

      console.log('[Mermaid] Creating', edgeDefs.length, 'edges, idMap size:', idMap.size);
      addManyEdges(edgeDefs);

      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to parse mermaid diagram');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-surface, white)',
          borderRadius: 16,
          padding: 24,
          width: 520,
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          border: '1px solid var(--border, #e5e7eb)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Import Mermaid Diagram</h2>
          <button
            onClick={onClose}
            style={{
              width: 28, height: 28, borderRadius: 8, border: 'none',
              background: 'var(--border, #f3f4f6)', cursor: 'pointer',
              fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {'×'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted, #9ca3af)' }}>Examples:</span>
          {Object.keys(EXAMPLES).map((key) => (
            <button
              key={key}
              onClick={() => setCode(EXAMPLES[key])}
              style={{
                padding: '3px 8px',
                borderRadius: 5,
                border: '1px solid var(--border, #e5e7eb)',
                background: code === EXAMPLES[key] ? '#eef2ff' : 'transparent',
                fontSize: 11,
                cursor: 'pointer',
                color: 'var(--text-secondary, #6b7280)',
              }}
            >
              {key}
            </button>
          ))}
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          style={{
            width: '100%',
            height: 200,
            borderRadius: 10,
            border: '1px solid var(--border, #e5e7eb)',
            padding: 12,
            fontFamily: "'SF Mono', Menlo, monospace",
            fontSize: 12,
            lineHeight: 1.5,
            resize: 'vertical',
            outline: 'none',
            background: 'var(--bg-elevated, #fafafa)',
            color: 'var(--text-primary, #1f2937)',
          }}
        />

        {error && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fef2f2', color: '#dc2626', fontSize: 12 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border, #e5e7eb)',
              background: 'transparent', cursor: 'pointer', fontSize: 13, fontWeight: 500,
              color: 'var(--text-secondary, #6b7280)',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={loading || !code.trim()}
            style={{
              padding: '8px 16px', borderRadius: 8, border: 'none',
              background: loading ? '#94a3b8' : '#4f46e5', color: 'white',
              cursor: loading ? 'wait' : 'pointer', fontSize: 13, fontWeight: 500,
            }}
          >
            {loading ? 'Parsing...' : 'Import to Canvas'}
          </button>
        </div>
      </div>
    </div>
  );
}
