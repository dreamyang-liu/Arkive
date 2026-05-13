import { useState } from 'react';
import { useGraphStore } from '../../stores/graphStore';
import { useUIStore } from '../../stores/uiStore';
import { FileTree } from './FileTree';
import { open } from '@tauri-apps/plugin-dialog';
import { addRecentVault } from '../WelcomeScreen';

export function Sidebar() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const vaultPath = useGraphStore((s) => s.vaultPath);
  const openVault = useGraphStore((s) => s.openVault);
  const [loading, setLoading] = useState(false);

  const handleOpenVault = async () => {
    setLoading(true);
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: 'Select Vault Folder',
      });
      if (selected) {
        addRecentVault(selected as string);
        await openVault(selected as string);
      }
    } catch (err) {
      console.error('Failed to open vault:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!sidebarOpen) return null;

  return (
    <div style={{
      width: 240,
      background: 'var(--bg-surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      height: '100%',
      overflow: 'hidden',
    }}>
      <div style={{ padding: 10, borderBottom: '1px solid var(--border)' }}>
        <button
          onClick={handleOpenVault}
          disabled={loading}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            fontSize: 12,
            fontWeight: 500,
            cursor: loading ? 'wait' : 'pointer',
            transition: 'background 0.12s',
          }}
        >
          {loading ? 'Opening...' : vaultPath ? 'Switch Vault' : 'Open Vault'}
        </button>
        {vaultPath && (
          <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={vaultPath}>
            {vaultPath.split('/').pop()}
          </div>
        )}
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        {vaultPath ? (
          <FileTree vaultPath={vaultPath} />
        ) : (
          <div style={{ padding: 16, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
            Open a vault to browse files
          </div>
        )}
      </div>
    </div>
  );
}
