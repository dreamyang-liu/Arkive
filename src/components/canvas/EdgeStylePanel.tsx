import { useState } from 'react';
import { useGraphStore } from '../../stores/graphStore';
import { EDGE_COLORS, type EdgeLineStyle, type EdgeArrow, type EdgeCurveType } from '../../models/graph';

interface EdgeStylePanelProps {
  edgeId: string;
  onClose: () => void;
}

export function EdgeStylePanel({ edgeId, onClose }: EdgeStylePanelProps) {
  const edges = useGraphStore((s) => s.edges);
  const updateEdgeStyle = useGraphStore((s) => s.updateEdgeStyle);
  const updateEdgeLabel = useGraphStore((s) => s.updateEdgeLabel);

  const edge = edges.find((e) => e.id === edgeId);
  const [labelText, setLabelText] = useState((edge?.label as string) || '');
  if (!edge) return null;

  const currentStyle = edge.data || { type: 'manual' as const };
  const lineStyle = currentStyle.lineStyle || 'solid';
  const color = currentStyle.color || '#94a3b8';
  const width = currentStyle.width || 2;
  const arrow = currentStyle.arrow || 'end';
  const curveType = currentStyle.curveType || (edge.type as EdgeCurveType) || 'smoothstep';

  return (
    <div className="props-panel">
      {/* Curve */}
      <div className="props-section">
        <span className="props-label">Curve</span>
        <div className="props-row" style={{ flexWrap: 'wrap', gap: 4 }}>
          {([['smoothstep', 'Smooth'], ['default', 'Bezier'], ['straight', 'Line'], ['step', 'Step']] as [EdgeCurveType, string][]).map(([c, label]) => (
            <button
              key={c}
              className="props-btn"
              onClick={() => updateEdgeStyle(edgeId, { curveType: c })}
              style={{
                background: curveType === c ? '#6366f1' : undefined,
                color: curveType === c ? 'white' : undefined,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Style */}
      <div className="props-section">
        <span className="props-label">Style</span>
        <div className="props-row" style={{ gap: 4 }}>
          {(['solid', 'dashed', 'dotted'] as EdgeLineStyle[]).map((s) => (
            <button
              key={s}
              className="props-btn"
              onClick={() => updateEdgeStyle(edgeId, { lineStyle: s })}
              style={{
                background: lineStyle === s ? '#6366f1' : undefined,
                color: lineStyle === s ? 'white' : undefined,
                flex: 1,
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="props-section">
        <span className="props-label">Color</span>
        <div className="props-row" style={{ flexWrap: 'wrap', gap: 3 }}>
          {EDGE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => updateEdgeStyle(edgeId, { color: c })}
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: c,
                border: color === c ? '2px solid var(--text-primary)' : '2px solid transparent',
                cursor: 'pointer',
                padding: 0,
              }}
            />
          ))}
        </div>
      </div>

      {/* Width */}
      <div className="props-section">
        <span className="props-label">Width</span>
        <div className="props-row">
          <input
            type="range"
            min="1" max="6" step="0.5"
            value={width}
            onChange={(e) => updateEdgeStyle(edgeId, { width: parseFloat(e.target.value) })}
            className="props-range"
          />
          <span className="props-value">{width}px</span>
        </div>
      </div>

      {/* Arrow */}
      <div className="props-section">
        <span className="props-label">Arrow</span>
        <div className="props-row" style={{ gap: 4 }}>
          {([['none', 'None'], ['end', '\u2192'], ['start', '\u2190'], ['both', '\u2194']] as [EdgeArrow, string][]).map(([a, sym]) => (
            <button
              key={a}
              className="props-btn"
              onClick={() => updateEdgeStyle(edgeId, { arrow: a })}
              style={{
                background: arrow === a ? '#6366f1' : undefined,
                color: arrow === a ? 'white' : undefined,
                flex: 1,
              }}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Label */}
      <div className="props-section">
        <span className="props-label">Label</span>
        <div className="props-row">
          <input
            type="text"
            value={labelText}
            onChange={(e) => setLabelText(e.target.value)}
            onBlur={() => updateEdgeLabel(edgeId, labelText)}
            onKeyDown={(e) => { if (e.key === 'Enter') updateEdgeLabel(edgeId, labelText); }}
            placeholder="Edge label..."
            style={{
              flex: 1,
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              fontSize: 11,
              outline: 'none',
            }}
          />
        </div>
      </div>
    </div>
  );
}
