import { describe, expect, it } from 'vitest';
import {
  NOTEBOOK_STORAGE_KEY,
  readGlobalNotebook,
  writeGlobalNotebook,
} from '../../state/useInvestigationStore';

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('global notebook persistence & migration', () => {
  it('migrates and deduplicates notes and scratchpads from legacy per-case keys', () => {
    const storage = createMemoryStorage({
      'black-index:v1:flagship-01': JSON.stringify({
        notes: [
          { id: 'n1', text: 'Первая гипотеза', createdAt: 100 },
          { id: 'n2', text: 'Вторая гипотеза', createdAt: 200 },
        ],
        freeScratchpad: 'Черновик A',
      }),
      'black-index:v1:flagship-01-eu': JSON.stringify({
        notes: [
          { id: 'n2', text: 'Вторая гипотеза', createdAt: 200 },
          { id: 'n3', text: 'Третья гипотеза', createdAt: 300 },
        ],
        freeScratchpad: 'Черновик B',
      }),
      'unrelated:key': 'ignored',
    });

    const migrated = readGlobalNotebook(storage);
    expect(migrated.notes.map((n) => n.id)).toEqual(['n3', 'n2', 'n1']);
    expect(migrated.freeScratchpad).toContain('Черновик A');
    expect(migrated.freeScratchpad).toContain('Черновик B');
    expect(storage.getItem(NOTEBOOK_STORAGE_KEY)).toBeTruthy();
  });

  it('reads existing global notebook directly without overwriting it', () => {
    const storage = createMemoryStorage({
      'black-index:v1:flagship-01': JSON.stringify({
        notes: [{ id: 'old', text: 'Старая запись', createdAt: 1 }],
        freeScratchpad: 'Старый черновик',
      }),
    });
    writeGlobalNotebook(
      {
        notes: [{ id: 'cur', text: 'Актуальная запись', createdAt: 500 }],
        freeScratchpad: 'Актуальный черновик',
      },
      storage,
    );

    const loaded = readGlobalNotebook(storage);
    expect(loaded.notes.map((n) => n.id)).toEqual(['cur']);
    expect(loaded.freeScratchpad).toBe('Актуальный черновик');
  });
});
