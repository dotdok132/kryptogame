import { useCallback, useEffect, useState } from 'react';

export type LeftTab = 'evidence' | 'suspects' | 'verdict' | 'notebook';
export type RightTab = 'cipher' | 'map' | 'babel' | 'image' | 'audio' | 'terminal';
export type CaseMode = 'flagship' | 'flagship2' | 'daily' | 'procedural';
export type CaseDepth = 2 | 4 | 6;
export type HighlightColor = 'amber' | 'crimson' | 'slate';
export type SuspectVerdictMark = 'unchecked' | 'cleared' | 'contradiction';

export interface UnlockedConfrontation {
  id: string;
  suspectId: string;
  keyword: string;
  topic: string;
  reply: string;
}

export interface TextHighlight {
  id: string;
  artifactId: string;
  text: string;
  color: HighlightColor;
}

export interface NotebookEntry {
  id: string;
  text: string;
  createdAt: number;
}

export interface MapPin {
  id: string;
  label: string;
  lat: number;
  lon: number;
  iata?: string;
  utcOffset?: number;
  note?: string;
}

export interface MapLine {
  id: string;
  fromPinId: string;
  toPinId: string;
  color?: string;
}

export interface MapCircle {
  id: string;
  centerPinId: string;
  radiusKm: number;
}

export interface TerminalLogEntry {
  kind: 'cmd' | 'out' | 'err' | 'ok';
  text: string;
}

export interface CaseProgress {
  highlights: TextHighlight[];
  notes: NotebookEntry[];
  freeScratchpad: string;
  unlockedArtifactIds: string[];
  unlockedArtifactsData: Record<string, { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }>;
  unlockedNodeLogs: string[];
  suspectMarks: Record<string, SuspectVerdictMark>;
  suspectNotes: Record<string, string>;
  unlockedConfrontations: UnlockedConfrontation[];
  terminalLog: TerminalLogEntry[];
  verdictAccepted: boolean;
  verdictEpilogue?: string;
  mapPins: MapPin[];
  mapLines: MapLine[];
  mapCircles: MapCircle[];
}

const DEFAULT_TERMINAL_LOG: TerminalLogEntry[] = [
  {
    kind: 'out',
    text: 'Форензик-терминал готов. Команды: help, connect <узел> [ключ], unlock <файл> <пароль>, prime <n>, factor <n>, sha256 <текст>, babel <hex> <w> <s> <v> <p> [ru|en], clear',
  },
];

const EMPTY_PROGRESS: CaseProgress = {
  highlights: [],
  notes: [],
  freeScratchpad: '',
  unlockedArtifactIds: [],
  unlockedArtifactsData: {},
  unlockedNodeLogs: [],
  suspectMarks: {},
  suspectNotes: {},
  unlockedConfrontations: [],
  terminalLog: DEFAULT_TERMINAL_LOG,
  verdictAccepted: false,
  mapPins: [],
  mapLines: [],
  mapCircles: [],
};

export interface GlobalNotebook {
  notes: NotebookEntry[];
  freeScratchpad: string;
}

const STORAGE_PREFIX = 'black-index:v1:';
export const NOTEBOOK_STORAGE_KEY = 'black-index:notebook';

function getStorage(custom?: Storage): Storage | null {
  if (custom) return custom;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readGlobalNotebook(customStorage?: Storage): GlobalNotebook {
  const storage = getStorage(customStorage);
  if (!storage) return { notes: [], freeScratchpad: '' };
  try {
    const existing = storage.getItem(NOTEBOOK_STORAGE_KEY);
    if (existing !== null) {
      const parsed = JSON.parse(existing) as Partial<GlobalNotebook>;
      return {
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        freeScratchpad: typeof parsed.freeScratchpad === 'string' ? parsed.freeScratchpad : '',
      };
    }

    // One-time migration: rescue notes and scratchpads from all legacy per-case keys
    const noteMap = new Map<string, NotebookEntry>();
    const scratchParts: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
      const raw = storage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<CaseProgress>;
        if (Array.isArray(parsed.notes)) {
          for (const entry of parsed.notes) {
            if (entry && typeof entry.id === 'string' && typeof entry.text === 'string') {
              noteMap.set(entry.id, entry);
            }
          }
        }
        if (typeof parsed.freeScratchpad === 'string' && parsed.freeScratchpad.trim()) {
          scratchParts.push(parsed.freeScratchpad.trim());
        }
      } catch {
        // Skip malformed legacy entry
      }
    }

    const migrated: GlobalNotebook = {
      notes: Array.from(noteMap.values()).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
      freeScratchpad: Array.from(new Set(scratchParts)).join('\n\n---\n\n'),
    };
    storage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return { notes: [], freeScratchpad: '' };
  }
}

export function writeGlobalNotebook(data: GlobalNotebook, customStorage?: Storage): void {
  const storage = getStorage(customStorage);
  if (!storage) return;
  try {
    storage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

function readProgress(caseKey: string): CaseProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + caseKey);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<CaseProgress>;
    return {
      ...EMPTY_PROGRESS,
      ...parsed,
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

function writeProgress(caseKey: string, progress: CaseProgress): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + caseKey, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getTodayUtcSeed(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `DAILY-${y}-${m}-${d}`;
}

export function useInvestigationStore(caseKey: string) {
  const [caseProgress, setCaseProgress] = useState<CaseProgress>(() => readProgress(caseKey));
  const [notebook, setNotebook] = useState<GlobalNotebook>(() => readGlobalNotebook());

  useEffect(() => {
    setCaseProgress(readProgress(caseKey));
  }, [caseKey]);

  const update = useCallback(
    (updater: (prev: CaseProgress) => CaseProgress) => {
      setCaseProgress((prev) => {
        const next = updater(prev);
        writeProgress(caseKey, next);
        return next;
      });
    },
    [caseKey],
  );

  const updateNotebook = useCallback((updater: (prev: GlobalNotebook) => GlobalNotebook) => {
    setNotebook((prev) => {
      const next = updater(prev);
      writeGlobalNotebook(next);
      return next;
    });
  }, []);

  const addNote = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      updateNotebook((prev) => ({
        ...prev,
        notes: [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            text: trimmed,
            createdAt: Date.now(),
          },
          ...prev.notes,
        ],
      }));
    },
    [updateNotebook],
  );

  const deleteNote = useCallback(
    (id: string) => {
      updateNotebook((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [updateNotebook],
  );

  const setFreeScratchpad = useCallback(
    (value: string) => {
      updateNotebook((prev) => ({
        ...prev,
        freeScratchpad: value,
      }));
    },
    [updateNotebook],
  );

  const addHighlight = useCallback(
    (artifactId: string, text: string, color: HighlightColor) => {
      const clean = text.trim();
      if (!clean) return;
      update((prev) => {
        if (prev.highlights.some((h) => h.artifactId === artifactId && h.text === clean)) {
          return {
            ...prev,
            highlights: prev.highlights.map((h) =>
              h.artifactId === artifactId && h.text === clean ? { ...h, color } : h,
            ),
          };
        }
        return {
          ...prev,
          highlights: [
            ...prev.highlights,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              artifactId,
              text: clean,
              color,
            },
          ],
        };
      });
    },
    [update],
  );

  const removeHighlight = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        highlights: prev.highlights.filter((h) => h.id !== id),
      }));
    },
    [update],
  );

  const unlockArtifact = useCallback(
    (id: string, data: { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }) => {
      update((prev) => ({
        ...prev,
        unlockedArtifactIds: prev.unlockedArtifactIds.includes(id)
          ? prev.unlockedArtifactIds
          : [...prev.unlockedArtifactIds, id],
        unlockedArtifactsData: {
          ...prev.unlockedArtifactsData,
          [id]: data,
        },
      }));
    },
    [update],
  );

  const recordUnlockedNode = useCallback(
    (address: string) => {
      const clean = address.trim().toLowerCase();
      if (!clean) return;
      update((prev) => ({
        ...prev,
        unlockedNodeLogs: prev.unlockedNodeLogs.includes(clean)
          ? prev.unlockedNodeLogs
          : [...prev.unlockedNodeLogs, clean],
      }));
    },
    [update],
  );

  const setSuspectMark = useCallback(
    (suspectId: string, mark: SuspectVerdictMark) => {
      update((prev) => ({
        ...prev,
        suspectMarks: {
          ...(prev.suspectMarks ?? {}),
          [suspectId]: mark,
        },
      }));
    },
    [update],
  );

  const setSuspectNote = useCallback(
    (suspectId: string, note: string) => {
      update((prev) => ({
        ...prev,
        suspectNotes: {
          ...(prev.suspectNotes ?? {}),
          [suspectId]: note,
        },
      }));
    },
    [update],
  );

  const addUnlockedConfrontation = useCallback(
    (entry: UnlockedConfrontation) => {
      update((prev) => {
        const list = Array.isArray(prev.unlockedConfrontations) ? prev.unlockedConfrontations : [];
        if (list.some((x) => x.suspectId === entry.suspectId && x.id === entry.id)) return prev;
        return {
          ...prev,
          unlockedConfrontations: [...list, entry],
        };
      });
    },
    [update],
  );

  const markVerdictAccepted = useCallback(
    (epilogue: string) => {
      update((prev) => ({
        ...prev,
        verdictAccepted: true,
        verdictEpilogue: epilogue,
      }));
    },
    [update],
  );

  const setMapPins = useCallback(
    (pins: MapPin[] | ((prev: MapPin[]) => MapPin[])) => {
      update((prev) => ({
        ...prev,
        mapPins: typeof pins === 'function' ? pins(prev.mapPins) : pins,
      }));
    },
    [update],
  );

  const setMapLines = useCallback(
    (lines: MapLine[] | ((prev: MapLine[]) => MapLine[])) => {
      update((prev) => ({
        ...prev,
        mapLines: typeof lines === 'function' ? lines(prev.mapLines) : lines,
      }));
    },
    [update],
  );

  const setMapCircles = useCallback(
    (circles: MapCircle[] | ((prev: MapCircle[]) => MapCircle[])) => {
      update((prev) => ({
        ...prev,
        mapCircles: typeof circles === 'function' ? circles(prev.mapCircles) : circles,
      }));
    },
    [update],
  );

  const appendTerminalEntries = useCallback(
    (entries: TerminalLogEntry[]) => {
      update((prev) => ({
        ...prev,
        terminalLog: [...(prev.terminalLog ?? DEFAULT_TERMINAL_LOG), ...entries],
      }));
    },
    [update],
  );

  const clearTerminalLog = useCallback(() => {
    update((prev) => ({
      ...prev,
      terminalLog: [],
    }));
  }, [update]);

  const resetCaseProgress = useCallback(() => {
    const fresh = { ...EMPTY_PROGRESS };
    writeProgress(caseKey, fresh);
    setCaseProgress(fresh);
  }, [caseKey]);

  const progress: CaseProgress = {
    ...caseProgress,
    suspectMarks: caseProgress.suspectMarks ?? {},
    suspectNotes: caseProgress.suspectNotes ?? {},
    unlockedConfrontations: Array.isArray(caseProgress.unlockedConfrontations)
      ? caseProgress.unlockedConfrontations
      : [],
    terminalLog: Array.isArray(caseProgress.terminalLog)
      ? caseProgress.terminalLog
      : DEFAULT_TERMINAL_LOG,
    notes: notebook.notes,
    freeScratchpad: notebook.freeScratchpad,
  };

  return {
    progress,
    addNote,
    deleteNote,
    setFreeScratchpad,
    addHighlight,
    removeHighlight,
    unlockArtifact,
    recordUnlockedNode,
    setSuspectMark,
    setSuspectNote,
    addUnlockedConfrontation,
    appendTerminalEntries,
    clearTerminalLog,
    markVerdictAccepted,
    setMapPins,
    setMapLines,
    setMapCircles,
    resetCaseProgress,
  };
}
