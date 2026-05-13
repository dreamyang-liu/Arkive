import { useState, useEffect, useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.min.css';
import { useGraphStore } from '../../stores/graphStore';
import { useUIStore } from '../../stores/uiStore';
import { readTextFile, writeTextFile } from '../../services/fileService';
import type { AppNodeData } from '../../models/graph';

export function NodeModal() {
  const selectedNodeId = useUIStore((s) => s.selectedNodeId);
  const selectNode = useUIStore((s) => s.selectNode);
  const nodes = useGraphStore((s) => s.nodes);
  const vaultPath = useGraphStore((s) => s.vaultPath);
  const updateNodeContent = useGraphStore((s) => s.updateNodeContent);
  const updateNodeData = useGraphStore((s) => s.updateNodeData);

  const [content, setContent] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [size, setSize] = useState({ w: 900, h: 650 });
  const modalRef = useRef<HTMLDivElement>(null);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = size.w;
    const startH = size.h;

    const onMove = (ev: MouseEvent) => {
      const newW = Math.max(400, Math.min(startW + (ev.clientX - startX), window.innerWidth * 0.95));
      const newH = Math.max(280, Math.min(startH + (ev.clientY - startY), window.innerHeight * 0.9));
      setSize({ w: newW, h: newH });
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [size]);

  const node = nodes.find((n) => n.id === selectedNodeId);
  const nodeData = node?.data as unknown as AppNodeData | undefined;

  useEffect(() => {
    if (!nodeData) return;
    setIsEditing(false);
    // Set default size based on type
    if (nodeData.type === 'markdown' || nodeData.type === 'html' || nodeData.type === 'web') {
      setSize({ w: 1100, h: 720 });
    } else if (nodeData.type === 'text') {
      setSize({ w: 650, h: 450 });
    } else {
      setSize({ w: 800, h: 550 });
    }

    const filePath = (nodeData as any).filePath;
    if (filePath && vaultPath && (nodeData.type === 'markdown' || nodeData.type === 'html')) {
      const fullPath = filePath.startsWith('/') ? filePath : `${vaultPath}/${filePath}`;
      readTextFile(fullPath)
        .then((text) => { setContent(text); })
        .catch(() => { setContent((nodeData as any).content || ''); });
    } else {
      setContent((nodeData as any).content || (nodeData as any).url || '');
    }
  }, [selectedNodeId, nodeData?.type]);

  const handleSave = useCallback(() => {
    if (!selectedNodeId || !nodeData) return;
    updateNodeContent(selectedNodeId, content);

    const filePath = (nodeData as any).filePath;
    if (filePath && vaultPath && (nodeData.type === 'markdown' || nodeData.type === 'html')) {
      const fullPath = filePath.startsWith('/') ? filePath : `${vaultPath}/${filePath}`;
      writeTextFile(fullPath, content).catch(console.error);
    }
    setIsEditing(false);
  }, [selectedNodeId, content, nodeData, vaultPath, updateNodeContent]);

  const handleClose = () => {
    if (isEditing) handleSave();
    selectNode(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') handleClose();
  };

  if (!selectedNodeId || !nodeData) return null;

  const type = nodeData.type;
  const label = (nodeData as any).label || 'Untitled';

  return (
    <div className="node-modal-overlay" onClick={handleClose} onKeyDown={handleKeyDown}>
      <div className="node-modal" ref={modalRef} style={{ width: size.w, height: size.h }} onClick={(e) => e.stopPropagation()}>
        {/* Resize handle */}
        <div className="node-modal-resize" onMouseDown={handleResizeStart}>
          <svg viewBox="0 0 12 12" fill="none">
            <path d="M11 1L1 11M11 5L5 11M11 9L9 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        {/* Header */}
        <div className="node-modal-header">
          <input
            className="node-modal-title nodrag"
            value={label}
            onChange={(e) => updateNodeData(selectedNodeId, { label: e.target.value } as any)}
            spellCheck={false}
          />
          <div className="node-modal-actions">
            {(type === 'markdown' || type === 'text' || type === 'html') && (
              <button
                className="node-modal-btn"
                onClick={() => { if (isEditing) handleSave(); else setIsEditing(true); }}
              >
                {isEditing ? 'Preview' : 'Edit'}
              </button>
            )}
            <button className="node-modal-btn node-modal-close" onClick={handleClose}>
              {'×'}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="node-modal-body">
          {type === 'markdown' && (
            isEditing ? (
              <textarea
                className="node-modal-editor"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                autoFocus
                spellCheck={false}
              />
            ) : (
              <div className="prose node-modal-prose">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex, rehypeHighlight]}>{content || '*Empty*'}</ReactMarkdown>
              </div>
            )
          )}

          {type === 'text' && (
            isEditing ? (
              <textarea
                className="node-modal-editor"
                style={{ fontFamily: '-apple-system, sans-serif', fontSize: '14px' }}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                autoFocus
                placeholder="Start typing..."
              />
            ) : (
              <div className="node-modal-text">
                {content || <span style={{ color: '#9ca3af' }}>Empty — click Edit to write</span>}
              </div>
            )
          )}

          {type === 'html' && (
            isEditing ? (
              <textarea
                className="node-modal-editor"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                autoFocus
                spellCheck={false}
              />
            ) : (
              <iframe
                srcDoc={content}
                sandbox="allow-scripts allow-forms allow-popups"
                className="node-modal-iframe"
                title={`modal-${selectedNodeId}`}
              />
            )
          )}

          {type === 'web' && (
            <iframe
              src={(nodeData as any).url || ''}
              sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
              className="node-modal-iframe"
              title={`modal-web-${selectedNodeId}`}
            />
          )}

          {type === 'image' && (
            <div className="node-modal-image">
              <img
                src={`asset://localhost/${vaultPath}/${(nodeData as any).imagePath}`}
                alt={label}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
