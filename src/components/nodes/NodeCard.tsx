import { memo } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import type { AppNodeData } from '../../models/graph';
import { useUIStore } from '../../stores/uiStore';

const TYPE_STYLES: Record<string, { bg: string; accent: string; badge: string }> = {
  markdown: { bg: '#f8f9ff', accent: '#6366f1', badge: 'MD' },
  text: { bg: '#fffbeb', accent: '#d97706', badge: 'TXT' },
  html: { bg: '#faf5ff', accent: '#7c3aed', badge: 'HTML' },
  web: { bg: '#ecfeff', accent: '#0891b2', badge: 'WEB' },
  image: { bg: '#ecfdf5', accent: '#059669', badge: 'IMG' },
  shape: { bg: '#eef2ff', accent: '#6366f1', badge: '' },
};

function NodeCardComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as AppNodeData;
  const selectNode = useUIStore((s) => s.selectNode);
  const style = TYPE_STYLES[nodeData.type] || TYPE_STYLES.text;

  const label = (nodeData as any).label || '';
  const content = (nodeData as any).content || '';
  const preview = content.replace(/[#*_`>\[\]]/g, '').slice(0, 80);

  const handleOpen = () => {
    selectNode(id);
  };

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={50}
        lineStyle={{ borderColor: style.accent, borderWidth: 1 }}
        handleStyle={{ background: style.accent, width: 8, height: 8, borderRadius: 2 }}
      />

      <div
        className="node-compact"
        style={{ '--node-accent': style.accent, '--node-bg': style.bg } as any}
        onDoubleClick={handleOpen}
      >
        {style.badge && (
          <span className="node-compact-badge" style={{ background: style.bg, color: style.accent }}>
            {style.badge}
          </span>
        )}
        <span className="node-compact-label">{label || 'Untitled'}</span>
        {preview && (
          <span className="node-compact-preview">{preview}</span>
        )}
      </div>

      {/* Invisible center handles for edge connections */}
      <Handle type="source" position={Position.Top} id="source" style={{ opacity: 0, pointerEvents: 'none', width: 1, height: 1, left: '50%', top: '50%' }} />
      <Handle type="target" position={Position.Top} id="target" style={{ opacity: 0, pointerEvents: 'none', width: 1, height: 1, left: '50%', top: '50%' }} />
    </>
  );
}

export const NodeCard = memo(NodeCardComponent);
