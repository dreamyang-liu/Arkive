import { useEffect, useState } from 'react';
import { listDirectory } from '../../services/fileService';
import { useGraphStore } from '../../stores/graphStore';
import type { FileEntry } from '../../models/graph';

interface FileTreeProps {
  vaultPath: string;
}

export function FileTree({ vaultPath }: FileTreeProps) {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [children, setChildren] = useState<Record<string, FileEntry[]>>({});
  const addNode = useGraphStore((s) => s.addNode);

  useEffect(() => {
    listDirectory(vaultPath).then(setEntries).catch(console.error);
  }, [vaultPath]);

  const toggleDir = async (path: string) => {
    const next = new Set(expanded);
    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
      if (!children[path]) {
        const dirEntries = await listDirectory(path);
        setChildren((prev) => ({ ...prev, [path]: dirEntries }));
      }
    }
    setExpanded(next);
  };

  const handleFileClick = (entry: FileEntry) => {
    const relativePath = entry.path.replace(vaultPath + '/', '');
    const ext = entry.extension?.toLowerCase();

    if (ext === 'md' || ext === 'markdown') {
      addNode({
        type: 'markdown',
        filePath: relativePath,
        label: entry.name.replace(/\.[^.]+$/, ''),
      } as any);
    } else if (ext === 'html' || ext === 'htm') {
      addNode({
        type: 'html',
        filePath: relativePath,
        label: entry.name.replace(/\.[^.]+$/, ''),
        sandboxed: true,
      } as any);
    } else if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext || '')) {
      addNode({
        type: 'image',
        imagePath: relativePath,
        label: entry.name,
      } as any);
    } else {
      addNode({
        type: 'text',
        content: `File: ${entry.name}`,
        label: entry.name,
      } as any);
    }
  };

  const renderEntry = (entry: FileEntry, depth: number = 0) => {
    const isExpanded = expanded.has(entry.path);
    const paddingLeft = 12 + depth * 16;

    if (entry.is_dir) {
      return (
        <div key={entry.path}>
          <button
            onClick={() => toggleDir(entry.path)}
            className="w-full text-left px-2 py-1 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-1"
            style={{ paddingLeft }}
          >
            <span className="text-xs">{isExpanded ? '▼' : '▶'}</span>
            <span>📁</span>
            <span className="truncate">{entry.name}</span>
          </button>
          {isExpanded && children[entry.path]?.map((child) => renderEntry(child, depth + 1))}
        </div>
      );
    }

    const icon = getFileIcon(entry.extension);
    return (
      <button
        key={entry.path}
        onClick={() => handleFileClick(entry)}
        className="w-full text-left px-2 py-1 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-1"
        style={{ paddingLeft }}
        title="Click to add to canvas"
      >
        <span>{icon}</span>
        <span className="truncate">{entry.name}</span>
      </button>
    );
  };

  return <div className="py-2">{entries.map((e) => renderEntry(e, 0))}</div>;
}

function getFileIcon(ext: string | null): string {
  switch (ext?.toLowerCase()) {
    case 'md':
    case 'markdown':
      return '📄';
    case 'html':
    case 'htm':
      return '🌐';
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
    case 'webp':
      return '🖼️';
    default:
      return '📋';
  }
}
