import { memo, useState, useCallback, useEffect, useRef } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import rough from 'roughjs';
import type { ShapeNodeData, ShapeKind } from '../../models/graph';
import { useGraphStore } from '../../stores/graphStore';
import { getFontCSS } from '../canvas/PropertiesPanel';


function getClipPath(kind: ShapeKind): string {
  switch (kind) {
    case 'diamond': return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    case 'hexagon': return 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
    default: return 'none';
  }
}

function getBorderRadius(kind: ShapeKind): string {
  switch (kind) {
    case 'circle': return '50%';
    case 'rounded': return '16px';
    case 'pill': return '999px';
    case 'rect': return '4px';
    default: return '0px';
  }
}

function ShapeNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as ShapeNodeData;
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(nodeData.content || '');
  const updateNodeData = useGraphStore((s) => s.updateNodeData);
  const updateNodeContent = useGraphStore((s) => s.updateNodeContent);

  const shapeKind = nodeData.shapeKind || 'rounded';
  const fill = nodeData.fill || '#e0e7ff';
  const stroke = nodeData.stroke || '#6366f1';
  const strokeWidth = nodeData.strokeWidth || 2;
  const opacity = nodeData.opacity ?? 1;
  const fontFamily = getFontCSS(nodeData.fontFamily);
  const fontSize = nodeData.fontSize || 13;
  const isSketch = nodeData.sketch || false;
  const svgRef = useRef<SVGSVGElement>(null);

  const handleSave = useCallback(() => {
    setIsEditing(false);
    updateNodeContent(id, text);
  }, [id, text, updateNodeContent]);

  // Rough.js sketch rendering — draws both fill and border as one shape
  useEffect(() => {
    if (!isSketch || !svgRef.current) return;
    const svg = svgRef.current;
    svg.innerHTML = '';
    const rc = rough.svg(svg);
    const w = svg.clientWidth || 140;
    const h = svg.clientHeight || 80;
    const pad = strokeWidth + 3;

    const hasFill = fill && fill !== 'transparent' && fill !== 'none';
    const opts = {
      fill: hasFill ? fill : 'none',
      fillStyle: 'solid' as const,
      stroke,
      strokeWidth,
      roughness: 1.5,
    };

    let shape;
    switch (shapeKind) {
      case 'circle':
      case 'pill':
        shape = rc.ellipse(w / 2, h / 2, w - pad * 2, h - pad * 2, opts);
        break;
      case 'diamond':
        shape = rc.polygon([[w / 2, pad], [w - pad, h / 2], [w / 2, h - pad], [pad, h / 2]], opts);
        break;
      case 'hexagon':
        const hx = w * 0.25;
        shape = rc.polygon([[hx, pad], [w - hx, pad], [w - pad, h / 2], [w - hx, h - pad], [hx, h - pad], [pad, h / 2]], opts);
        break;
      case 'rounded':
        shape = rc.rectangle(pad, pad, w - pad * 2, h - pad * 2, { ...opts, roughness: 1.2 });
        break;
      default:
        shape = rc.rectangle(pad, pad, w - pad * 2, h - pad * 2, opts);
        break;
    }
    svg.appendChild(shape);
  }, [isSketch, shapeKind, fill, stroke, strokeWidth]);

  const clipPath = getClipPath(shapeKind);
  const borderRadius = getBorderRadius(shapeKind);
  const needsClip = clipPath !== 'none';

  // Determine text color based on fill luminance
  function getTextColor(bg: string): string {
    if (bg === 'transparent' || bg === 'none' || !bg) {
      return 'var(--text-primary)';
    }
    const c = bg.replace('#', '');
    if (c.length !== 6) return 'var(--text-primary)';
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    return lum > 128 ? '#000000' : '#ffffff';
  }
  const textColor = getTextColor(fill);

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={30}
        minHeight={30}
        lineStyle={{ border: 'none' }}
        handleStyle={{ background: stroke, width: 6, height: 6, borderRadius: 1, border: '1.5px solid white', opacity: 0.8 }}
      />

      <div
        style={{
          width: '100%',
          height: '100%',
          minWidth: 0,
          minHeight: 0,
          overflow: 'hidden',
          background: isSketch ? 'transparent' : fill,
          border: isSketch ? 'none' : (needsClip ? 'none' : `${strokeWidth}px solid ${stroke}`),
          borderRadius: isSketch ? 0 : (needsClip ? 0 : borderRadius),
          clipPath: (!isSketch && needsClip) ? clipPath : undefined,
          opacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          cursor: 'default',
          transition: 'opacity 0.15s',
        }}
        onDoubleClick={() => setIsEditing(true)}
      >
        {/* Sketch SVG overlay */}
        {isSketch && (
          <svg
            ref={svgRef}
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          />
        )}

        {!isSketch && needsClip && (
          <div style={{
            position: 'absolute', inset: 0,
            clipPath,
            border: `${strokeWidth}px solid ${stroke}`,
            pointerEvents: 'none',
          }} />
        )}

        {isEditing ? (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={handleSave}
            onKeyDown={(e) => { if (e.key === 'Escape') handleSave(); e.stopPropagation(); }}

            autoFocus
            style={{
              width: '80%',
              height: '60%',
              resize: 'none',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              textAlign: 'center',
              fontSize,
              fontFamily,
              fontWeight: 500,
              color: textColor,
            }}
          />
        ) : (
          <span style={{
            fontSize,
            fontFamily,
            fontWeight: 600,
            color: textColor,
            textAlign: 'center',
            padding: '4px 8px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
            zIndex: 1,
            position: 'relative',
          }}>
            {text || nodeData.label || ''}
          </span>
        )}

      </div>

      {/* Invisible center handles for edge connections */}
      <Handle type="source" position={Position.Top} id="source" style={{ opacity: 0, pointerEvents: 'none', width: 1, height: 1, left: '50%', top: '50%' }} />
      <Handle type="target" position={Position.Top} id="target" style={{ opacity: 0, pointerEvents: 'none', width: 1, height: 1, left: '50%', top: '50%' }} />
    </>
  );
}

export const ShapeNode = memo(ShapeNodeComponent);
