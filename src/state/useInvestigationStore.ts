import { useCallback, useEffect, useState } from 'react';

export type LeftTab = 'evidence' | 'verdict' | 'notebook';
export type RightTab = 'cipher' | 'map' | 'babel' | 'image' | 'audio' | 'terminal';
export type CaseMode = 'flagship' | 'daily' | 'procedural';
export type CaseDepth = 2 | 4 | 6;
export type HighlightColor = 'amber' | 'crimson' | 'slate';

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

export interface CaseProgress {
  highlights: TextHighlight[];
  notes: NotebookEntry[];
  freeScratchpad: string;
  unlockedArtifactIds: string[];
  unlockedArtifactsData: Record<string, { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }>;
  unlockedNodeLogs: string[];
  verdictAccepted: boolean;
  verdictEpilogue?: string;
  mapPins: MapPin[];
  mapLines: MapLine[];
  mapCircles: MapCircle[];
}

const EMPTY_PROGRESS: CaseProgress = {
  highlights: [],
  notes: [],
  freeScratchpad: '',
  unlockedArtifactIds: [],
  unlockedArtifactsData: {},
  unlockedNodeLogs: [],
  verdictAccepted: false,
  mapPins: [],
  mapLines: [],
  mapCircles: [],
};

const STORAGE_PREFIX = 'black-index:v1:';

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
  const [progress, setProgress] = useState<CaseProgress>(() => readProgress(caseKey));

  useEffect(() => {
    setProgress(readProgress(caseKey));
  }, [caseKey]);

  const update = useCallback(
    (updater: (prev: CaseProgress) => CaseProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        writeProgress(caseKey, next);
        return next;
      });
    },
    [caseKey],
  );

  const addNote = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      update((prev) => ({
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
    [update],
  );

  const deleteNote = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [update],
  );

  const setFreeScratchpad = useCallback(
    (value: string) => {
      update((prev) => ({
        ...prev,
        freeScratchpad: value,
      }));
    },
    [update],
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

  const resetCaseProgress = useCallback(() => {
    const fresh = { ...EMPTY_PROGRESS };
    writeProgress(caseKey, fresh);
    setProgress(fresh);
  }, [caseKey]);

  return {
    progress,
    addNote,
    deleteNote,
    setFreeScratchpad,
    addHighlight,
    removeHighlight,
    unlockArtifact,
    markVerdictAccepted,
    setMapPins,
    setMapLines,
    setMapCircles,
    resetCaseProgress,
  };
}
