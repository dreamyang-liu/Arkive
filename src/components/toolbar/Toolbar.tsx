import { useState } from 'react';
import { useGraphStore } from '../../stores/graphStore';
import { useUIStore, type ToolMode } from '../../stores/uiStore';
import { MermaidDialog } from './MermaidDialog';

function SidebarToggle() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  return (
    <button
      onClick={toggleSidebar}
      className="sidebar-toggle-btn"
      title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="0.5" y="1" width="3.5" height="12" rx="1" fill={sidebarOpen ? '#6366f1' : '#6b7280'} opacity="0.7"/>
        <rect x="5" y="1" width="8.5" height="12" rx="1" stroke={sidebarOpen ? '#6366f1' : '#6b7280'} strokeWidth="1.2" fill="none"/>
      </svg>
    </button>
  );
}

export function Toolbar() {
  const addNode = useGraphStore((s) => s.addNode);
  const layoutMode = useGraphStore((s) => s.layoutMode);
  const toggleLayoutMode = useGraphStore((s) => s.toggleLayoutMode);
  const toolMode = useUIStore((s) => s.toolMode);
  const setToolMode = useUIStore((s) => s.setToolMode);

  const [showMermaid, setShowMermaid] = useState(false);

  const isDrawing = ['rect', 'rounded', 'circle', 'diamond', 'text'].includes(toolMode);

  return (
    <>
      <SidebarToggle />
      <div className="toolbar-float">
        {/* Tools */}
        <div className="toolbar-group">
          <ToolBtn
            active={toolMode === 'select'}
            onClick={() => setToolMode('select')}
            title="Select (V)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 2L3 13L6.5 9.5L9.5 14L11 13L8 8.5L12 8L3 2Z" fill="currentColor"/>
            </svg>
          </ToolBtn>
          <ToolBtn
            active={toolMode === 'lasso'}
            onClick={() => setToolMode('lasso')}
            title="Lasso (L)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="3" y="3" width="10" height="10" rx="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" fill="none"/>
            </svg>
          </ToolBtn>
          <ToolBtn
            active={toolMode === 'pan'}
            onClick={() => setToolMode('pan')}
            title="Hand (H)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 2V10M8 2L5.5 4.5M8 2L10.5 4.5M4 8H12M4 8L6 5.5M4 8L6 10.5M12 8L10 5.5M12 8L10 10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </ToolBtn>
          <ToolBtn
            active={toolMode === 'line'}
            onClick={() => setToolMode('line')}
            title="Line / Arrow (C)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 13L13 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M13 3L9 3.5M13 3L12.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </ToolBtn>
        </div>

        <div className="toolbar-sep" />

        {/* Shapes */}
        <div className="toolbar-group">
          <ToolBtn active={toolMode === 'rect'} onClick={() => setToolMode('rect')} title="Rectangle (R)">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="3.5" width="12" height="9" rx="1" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </ToolBtn>
          <ToolBtn active={toolMode === 'rounded'} onClick={() => setToolMode('rounded')} title="Rounded (U)">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="3.5" width="12" height="9" rx="3" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </ToolBtn>
          <ToolBtn active={toolMode === 'circle'} onClick={() => setToolMode('circle')} title="Circle (O)">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </ToolBtn>
          <ToolBtn active={toolMode === 'diamond'} onClick={() => setToolMode('diamond')} title="Diamond (D)">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 2L14 8L8 14L2 8Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            </svg>
          </ToolBtn>
          <ToolBtn active={toolMode === 'text'} onClick={() => setToolMode('text')} title="Text (T)">
            <span style={{ fontSize: 14, fontWeight: 700 }}>A</span>
          </ToolBtn>
        </div>

        <div className="toolbar-sep" />

        {/* Actions */}
        <div className="toolbar-group">
          <ToolBtn onClick={() => setShowMermaid(true)} title="Import Mermaid">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="4" cy="4" r="2" fill="currentColor" opacity="0.6"/>
              <circle cx="12" cy="4" r="2" fill="currentColor" opacity="0.6"/>
              <circle cx="8" cy="12" r="2" fill="currentColor" opacity="0.6"/>
              <path d="M4 5.5L8 10.5M12 5.5L8 10.5" stroke="currentColor" strokeWidth="1.2"/>
            </svg>
          </ToolBtn>
          <ToolBtn
            active={layoutMode === 'force'}
            onClick={toggleLayoutMode}
            title={layoutMode === 'force' ? 'Free layout' : 'Force layout'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="2" fill="currentColor"/>
              <circle cx="4" cy="4" r="1.5" stroke="currentColor" strokeWidth="1"/>
              <circle cx="12" cy="4" r="1.5" stroke="currentColor" strokeWidth="1"/>
              <circle cx="4" cy="12" r="1.5" stroke="currentColor" strokeWidth="1"/>
              <circle cx="12" cy="12" r="1.5" stroke="currentColor" strokeWidth="1"/>
              <path d="M5.2 5.2L6.8 6.8M10.8 5.2L9.2 6.8M5.2 10.8L6.8 9.2M10.8 10.8L9.2 9.2" stroke="currentColor" strokeWidth="0.8"/>
            </svg>
          </ToolBtn>
        </div>
      </div>

      {showMermaid && <MermaidDialog onClose={() => setShowMermaid(false)} />}
    </>
  );
}

function ToolBtn({ children, active, onClick, title }: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      className={`toolbar-tool ${active ? 'active' : ''}`}
      onClick={onClick}
      title={title}
    >
      {children}
    </button>
  );
}
