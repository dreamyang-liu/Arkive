import { invoke } from '@tauri-apps/api/core';
import type { FileEntry } from '../models/graph';

export async function readTextFile(path: string): Promise<string> {
  return invoke<string>('read_text_file', { path });
}

export async function writeTextFile(path: string, content: string): Promise<void> {
  return invoke<void>('write_text_file', { path, content });
}

export async function listDirectory(path: string): Promise<FileEntry[]> {
  return invoke<FileEntry[]>('list_directory', { path });
}

export async function readDirRecursive(path: string): Promise<FileEntry[]> {
  return invoke<FileEntry[]>('read_dir_recursive', { path });
}

export async function fileExists(path: string): Promise<boolean> {
  return invoke<boolean>('file_exists', { path });
}

export async function watchDirectory(path: string): Promise<void> {
  return invoke<void>('watch_directory', { path });
}

export async function unwatchDirectory(): Promise<void> {
  return invoke<void>('unwatch_directory');
}
