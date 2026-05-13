import { useState, useEffect } from 'react';
import { useGraphStore } from '../stores/graphStore';
import { open } from '@tauri-apps/plugin-dialog';

const RECENT_KEY = 'arkive-recent-vaults';

function getRecentVaults(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

export function addRecentVault(path: string) {
  const recent = getRecentVaults().filter((p) => p !== path);
  recent.unshift(path);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 10)));
}

export function WelcomeScreen() {
  const openVault = useGraphStore((s) => s.openVault);
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRecent(getRecentVaults());
  }, []);

  const handleOpen = async (path?: string) => {
    setLoading(true);
    try {
      let vaultPath = path;
      if (!vaultPath) {
        const selected = await open({ directory: true, multiple: false, title: 'Open Vault' });
        if (!selected) { setLoading(false); return; }
        vaultPath = selected as string;
      }
      addRecentVault(vaultPath);
      await openVault(vaultPath);
    } catch (err) {
      console.error('Failed to open vault:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-content">
        <div className="welcome-logo">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="20" fill="#6366f1" opacity="0.1"/>
            <circle cx="24" cy="18" r="4" fill="#6366f1"/>
            <circle cx="16" cy="30" r="3" fill="#818cf8"/>
            <circle cx="32" cy="30" r="3" fill="#818cf8"/>
            <path d="M24 22L16 28M24 22L32 28M16 30L32 30" stroke="#6366f1" strokeWidth="1.5" opacity="0.5"/>
          </svg>
        </div>
        <h1 className="welcome-title">Arkive</h1>
        <p className="welcome-subtitle">Knowledge graph & canvas workspace</p>

        <button
          className="welcome-btn primary"
          onClick={() => handleOpen()}
          disabled={loading}
        >
          {loading ? 'Opening...' : 'Open Vault'}
        </button>

        {recent.length > 0 && (
          <div className="welcome-recent">
            <span className="welcome-recent-label">Recent</span>
            {recent.map((path) => (
              <button
                key={path}
                className="welcome-btn recent"
                onClick={() => handleOpen(path)}
                disabled={loading}
              >
                <span className="welcome-recent-icon">📁</span>
                <span className="welcome-recent-name">{path.split('/').pop()}</span>
                <span className="welcome-recent-path">{path}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
