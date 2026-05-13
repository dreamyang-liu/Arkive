import { memo, useState, useCallback, useEffect } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import type { TextNodeData } from '../../models/graph';
import { useGraphStore } from '../../stores/graphStore';

function TextNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as TextNodeData;
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(nodeData.content || '');
  const updateNodeContent = useGraphStore((s) => s.updateNodeContent);

  // Sync local state when store data changes externally
  useEffect(() => {
    if (!isEditing && nodeData.content !== undefined) {
      setText(nodeData.content);
    }
  }, [nodeData.content, isEditing]);

  const handleSave = useCallback(() => {
    setIsEditing(false);
    updateNodeContent(id, text);
  }, [id, text, updateNodeContent]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSave();
      }
      e.stopPropagation();
    },
    [handleSave]
  );

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={150}
        minHeight={80}
        lineStyle={{ borderColor: '#d97706', borderWidth: 1 }}
        handleStyle={{ background: '#d97706', width: 8, height: 8, borderRadius: 2 }}
      />
      <div className="node-card">
        <Handle type="target" position={Position.Top} className="!bg-amber-500 !w-2.5 !h-2.5" />

        <div className="node-header" style={{ background: '#fffbeb', color: '#92400e' }}>
          <span className="node-badge" style={{ background: '#fef3c7', color: '#d97706' }}>TXT</span>
          <span className="node-title">
            {nodeData.label || 'Note'}
          </span>
          <button
            className="edit-toggle nodrag"
            style={{ background: isEditing ? '#fef3c7' : 'transparent', color: '#d97706' }}
            onClick={(e) => { e.stopPropagation(); if (isEditing) handleSave(); else setIsEditing(true); }}

          >
            {isEditing ? 'Done' : 'Edit'}
          </button>
        </div>

        <div className={`node-body ${isEditing ? 'nodrag nowheel' : ''}`} onDoubleClick={() => !isEditing && setIsEditing(true)}>
          {isEditing ? (
            <textarea
              className="code-editor nodrag nowheel"
              style={{ fontFamily: '-apple-system, sans-serif', fontSize: '13px' }}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
  
              autoFocus
              placeholder="Start typing..."
            />
          ) : (
            <div style={{ padding: '12px 14px', fontSize: '13px', lineHeight: '1.6', color: '#374151', whiteSpace: 'pre-wrap' }}>
              {text || <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Double-click to edit...</span>}
            </div>
          )}
        </div>

        <Handle type="source" position={Position.Bottom} className="!bg-amber-500 !w-2.5 !h-2.5" />
        <Handle type="source" position={Position.Right} id="right" className="!bg-amber-500 !w-2.5 !h-2.5" />
        <Handle type="target" position={Position.Left} id="left" className="!bg-amber-500 !w-2.5 !h-2.5" />
      </div>
    </>
  );
}

export const TextNode = memo(TextNodeComponent);
