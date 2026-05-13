import { useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import { watchDirectory, unwatchDirectory } from '../services/fileService';
import { useGraphStore } from '../stores/graphStore';
import { readTextFile } from '../services/fileService';

export function useFileWatcher() {
  const vaultPath = useGraphStore((s) => s.vaultPath);
  const nodes = useGraphStore((s) => s.nodes);
  const updateNodeContent = useGraphStore((s) => s.updateNodeContent);

  useEffect(() => {
    if (!vaultPath) return;

    // Start watching
    watchDirectory(vaultPath).catch(console.error);

    // Listen for file change events
    const unlisten = listen<string>('file-changed', async (event) => {
      const changedPath = event.payload;
      const relativePath = changedPath.replace(vaultPath + '/', '');

      // Find nodes that reference this file
      for (const node of nodes) {
        const data = node.data as any;
        if (data.filePath === relativePath || data.filePath === changedPath) {
          try {
            const content = await readTextFile(changedPath);
            updateNodeContent(node.id, content);
          } catch (err) {
            console.error('Failed to reload file:', err);
          }
        }
      }
    });

    return () => {
      unlisten.then((fn) => fn());
      unwatchDirectory().catch(console.error);
    };
  }, [vaultPath]);
}
