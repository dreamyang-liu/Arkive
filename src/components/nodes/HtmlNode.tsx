import { memo, useEffect, useState, useCallback } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import type { HtmlNodeData } from '../../models/graph';
import { readTextFile, writeTextFile } from '../../services/fileService';
import { useGraphStore } from '../../stores/graphStore';

function HtmlNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as HtmlNodeData;
  const [htmlContent, setHtmlContent] = useState(nodeData.content || '');
  const [isEditing, setIsEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const vaultPath = useGraphStore((s) => s.vaultPath);
  const updateNodeContent = useGraphStore((s) => s.updateNodeContent);

  useEffect(() => {
    if (nodeData.filePath && vaultPath && !loaded) {
      const fullPath = nodeData.filePath.startsWith('/')
        ? nodeData.filePath
        : `${vaultPath}/${nodeData.filePath}`;

      readTextFile(fullPath)
        .then((text) => {
          setHtmlContent(text);
          setLoaded(true);
        })
        .catch((err) => {
          setHtmlContent(`<p style="color:red;">Error loading: ${err}</p>`);
          setLoaded(true);
        });
    }
  }, [nodeData.filePath, vaultPath, loaded]);

  const handleSave = useCallback(() => {
    setIsEditing(false);
    updateNodeContent(id, htmlContent);
    if (nodeData.filePath && vaultPath) {
      const fullPath = nodeData.filePath.startsWith('/')
        ? nodeData.filePath
        : `${vaultPath}/${nodeData.filePath}`;
      writeTextFile(fullPath, htmlContent).catch(console.error);
    }
  }, [id, htmlContent, nodeData.filePath, vaultPath, updateNodeContent]);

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
        minWidth={200}
        minHeight={120}
        lineStyle={{ borderColor: '#7c3aed', borderWidth: 1 }}
        handleStyle={{ background: '#7c3aed', width: 8, height: 8, borderRadius: 2 }}
      />
      <div className="node-card">
        <Handle type="target" position={Position.Top} className="!bg-violet-500 !w-2.5 !h-2.5" />

        <div className="node-header" style={{ background: '#faf5ff', color: '#6b21a8' }}>
          <span className="node-badge" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
            HTML
          </span>
          <span className="node-title">
            {nodeData.label || nodeData.filePath?.split('/').pop() || 'Interactive'}
          </span>
          <button
            className="edit-toggle nodrag"
            style={{ background: isEditing ? '#f3e8ff' : 'transparent', color: '#7c3aed' }}
            onClick={(e) => { e.stopPropagation(); if (isEditing) handleSave(); else setIsEditing(true); }}

          >
            {isEditing ? 'Run' : 'Source'}
          </button>
        </div>

        <div className={`node-body ${isEditing ? 'nodrag nowheel' : ''}`}>
          {isEditing ? (
            <textarea
              className="code-editor nodrag nowheel"
              value={htmlContent}
              onChange={(e) => setHtmlContent(e.target.value)}
              onKeyDown={handleKeyDown}
  
              autoFocus
              spellCheck={false}
            />
          ) : (
            <iframe
              srcDoc={htmlContent}
              sandbox="allow-scripts allow-forms allow-popups"
              className="nodrag nowheel"
              style={{ width: '100%', height: '100%', border: 'none', borderRadius: '0 0 12px 12px' }}
              title={`html-node-${id}`}
            />
          )}
        </div>

        <Handle type="source" position={Position.Bottom} className="!bg-violet-500 !w-2.5 !h-2.5" />
        <Handle type="source" position={Position.Right} id="right" className="!bg-violet-500 !w-2.5 !h-2.5" />
        <Handle type="target" position={Position.Left} id="left" className="!bg-violet-500 !w-2.5 !h-2.5" />
      </div>
    </>
  );
}

export const HtmlNode = memo(HtmlNodeComponent);
