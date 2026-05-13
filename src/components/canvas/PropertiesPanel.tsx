import { useGraphStore } from '../../stores/graphStore';
import type { ShapeNodeData, FontFamily } from '../../models/graph';

const FONTS: { id: FontFamily; label: string; css: string }[] = [
  { id: 'system', label: 'System', css: '-apple-system, BlinkMacSystemFont, sans-serif' },
  { id: 'inter', label: 'Inter', css: "'Inter', sans-serif" },
  { id: 'mono', label: 'Mono', css: "'JetBrains Mono', monospace" },
  { id: 'handwriting', label: 'Hand', css: "'Caveat', cursive" },
  { id: 'serif', label: 'Grotesk', css: "'Space Grotesk', sans-serif" },
];

export function getFontCSS(id?: FontFamily): string {
  return FONTS.find((f) => f.id === id)?.css || FONTS[0].css;
}

export function PropertiesPanel() {
  const nodes = useGraphStore((s) => s.nodes);
  const updateNodeData = useGraphStore((s) => s.updateNodeData);

  const selectedNodes = nodes.filter((n) => n.selected);
  if (selectedNodes.length !== 1) return null;

  const node = selectedNodes[0];
  const data = node.data as unknown as ShapeNodeData;

  if (data.type !== 'shape') return null;

  const fill = data.fill || '#ffffff';
  const stroke = data.stroke || '#6366f1';
  const strokeWidth = data.strokeWidth || 2;
  const opacity = data.opacity ?? 1;
  const fontFamily = data.fontFamily || 'system';
  const fontSize = data.fontSize || 13;
  const sketch = data.sketch || false;

  const update = (partial: Record<string, any>) => {
    updateNodeData(node.id, partial as any);
  };

  return (
    <div className="props-panel">
      {/* Fill */}
      <div className="props-section">
        <span className="props-label">Fill</span>
        <div className="props-row">
          <input
            type="color"
            value={fill === 'transparent' ? '#ffffff' : fill}
            onChange={(e) => update({ fill: e.target.value })}
            className="props-color"
          />
          <button
            className="props-btn"
            onClick={() => update({ fill: fill === 'transparent' ? '#ffffff' : 'transparent' })}
          >
            {fill === 'transparent' ? 'None' : 'Clear'}
          </button>
        </div>
      </div>

      {/* Border */}
      <div className="props-section">
        <span className="props-label">Border</span>
        <div className="props-row">
          <input
            type="color"
            value={stroke === 'transparent' ? '#000000' : stroke}
            onChange={(e) => update({ stroke: e.target.value })}
            className="props-color"
          />
          <input
            type="range"
            min="0" max="8" step="1"
            value={strokeWidth}
            onChange={(e) => update({ strokeWidth: parseInt(e.target.value) })}
            className="props-range"
          />
          <span className="props-value">{strokeWidth}</span>
        </div>
      </div>

      {/* Opacity */}
      <div className="props-section">
        <span className="props-label">Opacity</span>
        <div className="props-row">
          <input
            type="range"
            min="0.1" max="1" step="0.05"
            value={opacity}
            onChange={(e) => update({ opacity: parseFloat(e.target.value) })}
            className="props-range"
            style={{ flex: 1 }}
          />
          <span className="props-value">{Math.round(opacity * 100)}%</span>
        </div>
      </div>

      {/* Shape */}
      <div className="props-section">
        <span className="props-label">Shape</span>
        <div className="props-row" style={{ flexWrap: 'wrap', gap: 4 }}>
          {(['rect', 'rounded', 'circle', 'diamond', 'hexagon', 'pill'] as const).map((s) => (
            <button
              key={s}
              className="props-btn"
              onClick={() => update({ shapeKind: s })}
              style={{
                background: data.shapeKind === s ? '#6366f1' : undefined,
                color: data.shapeKind === s ? 'white' : undefined,
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Sketch mode */}
      <div className="props-section">
        <span className="props-label">Style</span>
        <div className="props-row" style={{ gap: 4 }}>
          <button
            className="props-btn"
            onClick={() => update({ sketch: false })}
            style={{ flex: 1, background: !sketch ? '#6366f1' : undefined, color: !sketch ? 'white' : undefined }}
          >
            Clean
          </button>
          <button
            className="props-btn"
            onClick={() => update({ sketch: true })}
            style={{ flex: 1, background: sketch ? '#6366f1' : undefined, color: sketch ? 'white' : undefined }}
          >
            Sketch
          </button>
        </div>
      </div>

      {/* Font */}
      <div className="props-section">
        <span className="props-label">Font</span>
        <div className="props-row" style={{ flexWrap: 'wrap', gap: 4 }}>
          {FONTS.map((f) => (
            <button
              key={f.id}
              className="props-btn"
              onClick={() => update({ fontFamily: f.id })}
              style={{
                fontFamily: f.css,
                background: fontFamily === f.id ? '#6366f1' : undefined,
                color: fontFamily === f.id ? 'white' : undefined,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Font size */}
      <div className="props-section">
        <span className="props-label">Size</span>
        <div className="props-row">
          <input
            type="range"
            min="10" max="32" step="1"
            value={fontSize}
            onChange={(e) => update({ fontSize: parseInt(e.target.value) })}
            className="props-range"
          />
          <span className="props-value">{fontSize}px</span>
        </div>
      </div>
    </div>
  );
}
