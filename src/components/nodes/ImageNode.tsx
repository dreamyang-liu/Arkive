import { memo } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import type { ImageNodeData } from '../../models/graph';
import { useGraphStore } from '../../stores/graphStore';

function ImageNodeComponent({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ImageNodeData;
  const vaultPath = useGraphStore((s) => s.vaultPath);

  const imageSrc = nodeData.imagePath
    ? nodeData.imagePath.startsWith('/')
      ? `asset://localhost/${nodeData.imagePath}`
      : `asset://localhost/${vaultPath}/${nodeData.imagePath}`
    : '';

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={100}
        minHeight={100}
        lineStyle={{ borderColor: '#059669', borderWidth: 1 }}
        handleStyle={{ background: '#059669', width: 8, height: 8, borderRadius: 2 }}
      />
      <div className="node-card">
        <Handle type="target" position={Position.Top} className="!bg-emerald-500 !w-2.5 !h-2.5" />

        <div className="node-header" style={{ background: '#ecfdf5', color: '#065f46' }}>
          <span className="node-badge" style={{ background: '#d1fae5', color: '#059669' }}>IMG</span>
          <span className="node-title">
            {nodeData.label || nodeData.imagePath?.split('/').pop() || 'Image'}
          </span>
        </div>

        <div className="node-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={nodeData.label || 'Image'}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 6 }}
            />
          ) : (
            <div style={{ color: '#9ca3af', fontSize: 13 }}>No image loaded</div>
          )}
        </div>

        <Handle type="source" position={Position.Bottom} className="!bg-emerald-500 !w-2.5 !h-2.5" />
        <Handle type="source" position={Position.Right} id="right" className="!bg-emerald-500 !w-2.5 !h-2.5" />
        <Handle type="target" position={Position.Left} id="left" className="!bg-emerald-500 !w-2.5 !h-2.5" />
      </div>
    </>
  );
}

export const ImageNode = memo(ImageNodeComponent);
