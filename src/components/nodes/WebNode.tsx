import { memo, useState, useCallback } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import type { WebNodeData } from '../../models/graph';
import { useGraphStore } from '../../stores/graphStore';

function WebNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as WebNodeData;
  const [url, setUrl] = useState(nodeData.url || '');
  const [isEditing, setIsEditing] = useState(!nodeData.url);
  const updateNodeData = useGraphStore((s) => s.updateNodeData);

  const handleLoad = useCallback(() => {
    let finalUrl = url.trim();
    if (finalUrl && !finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
      setUrl(finalUrl);
    }
    setIsEditing(false);
    updateNodeData(id, { url: finalUrl, label: finalUrl } as any);
  }, [id, url, updateNodeData]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleLoad();
      }
      if (e.key === 'Escape') {
        setIsEditing(false);
      }
      e.stopPropagation();
    },
    [handleLoad]
  );

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={250}
        minHeight={150}
        lineStyle={{ borderColor: '#0891b2', borderWidth: 1 }}
        handleStyle={{ background: '#0891b2', width: 8, height: 8, borderRadius: 2 }}
      />
      <div className="node-card">
        <Handle type="target" position={Position.Top} className="!bg-cyan-600 !w-2.5 !h-2.5" />

        <div className="node-header" style={{ background: '#ecfeff', color: '#155e75' }}>
          <span className="node-badge" style={{ background: '#cffafe', color: '#0891b2' }}>WEB</span>
          {isEditing ? (
            <input
              type="text"
              className="nodrag"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter URL..."
              autoFocus
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 11,
                fontWeight: 500,
                color: '#155e75',
                minWidth: 0,
              }}
            />
          ) : (
            <span className="node-title" style={{ fontSize: 10 }}>
              {nodeData.url || url || 'No URL'}
            </span>
          )}
          <button
            className="edit-toggle nodrag"
            style={{ background: isEditing ? '#cffafe' : 'transparent', color: '#0891b2' }}
            onClick={(e) => { e.stopPropagation(); if (isEditing) handleLoad(); else setIsEditing(true); }}

          >
            {isEditing ? 'Load' : 'URL'}
          </button>
        </div>

        <div className="node-body">
          {(nodeData.url || (!isEditing && url)) ? (
            <iframe
              src={nodeData.url || url}
              sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
              style={{ width: '100%', height: '100%', border: 'none', borderRadius: '0 0 12px 12px' }}
              title={`web-node-${id}`}
            />
          ) : (
            <div style={{ padding: 20, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
              Enter a URL to preview a webpage
            </div>
          )}
        </div>

        <Handle type="source" position={Position.Bottom} className="!bg-cyan-600 !w-2.5 !h-2.5" />
        <Handle type="source" position={Position.Right} id="right" className="!bg-cyan-600 !w-2.5 !h-2.5" />
        <Handle type="target" position={Position.Left} id="left" className="!bg-cyan-600 !w-2.5 !h-2.5" />
      </div>
    </>
  );
}

export const WebNode = memo(WebNodeComponent);
