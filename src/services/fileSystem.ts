/**
 * Tiny async key/value file adapter so the text store can be tested without a device file system.
 */
import { Directory, File, Paths } from 'expo-file-system';

export type FileSystemAdapter = {
  /** Returns the file's contents, or null if it does not exist. */
  read(name: string): Promise<string | null>;
  write(name: string, content: string): Promise<void>;
  /** No-op if the file does not exist. */
  remove(name: string): Promise<void>;
};

/** Stores files under `<document dir>/<dirName>/` (not purged by the OS, unlike the cache dir). */
export function createExpoFileSystem(dirName = 'texts'): FileSystemAdapter {
  const dir = new Directory(Paths.document, dirName);
  const ensureDir = () => {
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  };
  return {
    async read(name) {
      const f = new File(dir, name);
      return f.exists ? f.text() : null;
    },
    async write(name, content) {
      ensureDir();
      const f = new File(dir, name);
      if (!f.exists) f.create();
      f.write(content);
    },
    async remove(name) {
      const f = new File(dir, name);
      if (f.exists) f.delete();
    },
  };
}
