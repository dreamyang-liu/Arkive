import { ReactFlowProvider } from '@xyflow/react';
import { Canvas } from './components/canvas/Canvas';
import { Sidebar } from './components/sidebar/Sidebar';
import { Toolbar } from './components/toolbar/Toolbar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useFileWatcher } from './hooks/useFileWatcher';
import { useAutoLinks } from './hooks/useAutoLinks';
import { useGraphStore } from './stores/graphStore';

function AppContent() {
  useFileWatcher();
  useAutoLinks();
  const vaultPath = useGraphStore((s) => s.vaultPath);

  if (!vaultPath) {
    return <WelcomeScreen />;
  }

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', overflow: 'hidden', background: 'var(--bg-canvas)' }}>
      <Sidebar />
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas />
        <Toolbar />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <AppContent />
    </ReactFlowProvider>
  );
}
