import { memo, useEffect, useState, useCallback } from 'react';
import { Handle, Position, NodeResizer, type NodeProps } from '@xyflow/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { MarkdownNodeData } from '../../models/graph';
import { readTextFile, writeTextFile } from '../../services/fileService';
import { useGraphStore } from '../../stores/graphStore';

function MarkdownNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as MarkdownNodeData;
  const [content, setContent] = useState(nodeData.content || '');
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
          setContent(text);
          updateNodeContent(id, text);
          setLoaded(true);
        })
        .catch((err) => {
          setContent(`> Error: ${err}`);
          setLoaded(true);
        });
    }
  }, [nodeData.filePath, vaultPath, loaded]);

  const handleSave = useCallback(() => {
    setIsEditing(false);
    updateNodeContent(id, content);
    if (nodeData.filePath && vaultPath) {
      const fullPath = nodeData.filePath.startsWith('/')
        ? nodeData.filePath
        : `${vaultPath}/${nodeData.filePath}`;
      writeTextFile(fullPath, content).catch(console.error);
    }
  }, [id, content, nodeData.filePath, vaultPath, updateNodeContent]);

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
        lineStyle={{ borderColor: '#6366f1', borderWidth: 1 }}
        handleStyle={{ background: '#6366f1', width: 8, height: 8, borderRadius: 2 }}
      />
      <div className="node-card">
        <Handle type="target" position={Position.Top} className="!bg-indigo-500 !w-2.5 !h-2.5" />

        <div className="node-header" style={{ background: '#f8f9ff', color: '#4338ca' }}>
          <span className="node-badge" style={{ background: '#eef2ff', color: '#6366f1' }}>MD</span>
          <span className="node-title">
            {nodeData.label || nodeData.filePath?.split('/').pop() || 'Markdown'}
          </span>
          <button
            className="edit-toggle nodrag"
            style={{ background: isEditing ? '#e0e7ff' : 'transparent', color: '#6366f1' }}
            onClick={(e) => { e.stopPropagation(); if (isEditing) handleSave(); else setIsEditing(true); }}

          >
            {isEditing ? 'Preview' : 'Edit'}
          </button>
        </div>

        <div className={`node-body ${isEditing ? 'nodrag nowheel' : ''}`} onDoubleClick={() => !isEditing && setIsEditing(true)}>
          {isEditing ? (
            <textarea
              className="code-editor nodrag nowheel"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
  
              autoFocus
              spellCheck={false}
            />
          ) : (
            <div className="prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || '*Empty — double-click to edit*'}</ReactMarkdown>
            </div>
          )}
        </div>

        <Handle type="source" position={Position.Bottom} className="!bg-indigo-500 !w-2.5 !h-2.5" />
        <Handle type="source" position={Position.Right} id="right" className="!bg-indigo-500 !w-2.5 !h-2.5" />
        <Handle type="target" position={Position.Left} id="left" className="!bg-indigo-500 !w-2.5 !h-2.5" />
      </div>
    </>
  );
}

export const MarkdownNode = memo(MarkdownNodeComponent);
