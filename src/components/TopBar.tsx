import { useState } from 'react';
import type { Dictionary } from '../i18n';
import type { CaseDepth, CaseMode } from '../state/useInvestigationStore';

interface TopBarProps {
  dict: Dictionary;
  mode: CaseMode;
  seed: string;
  depth: CaseDepth;
  onModeChange: (mode: CaseMode) => void;
  onGenerateProcedural: (seed: string, depth: CaseDepth) => void;
}

export function TopBar({
  dict,
  mode,
  seed,
  depth,
  onModeChange,
  onGenerateProcedural,
}: TopBarProps) {
  const [draftSeed, setDraftSeed] = useState(seed);
  const [draftDepth, setDraftDepth] = useState<CaseDepth>(depth);

  const handleModeSelect = (nextMode: CaseMode) => {
    onModeChange(nextMode);
  };

  const handleGenerate = () => {
    const clean = draftSeed.trim() || `ARC-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setDraftSeed(clean);
    onGenerateProcedural(clean, draftDepth);
  };

  return (
    <header className="topbar">
      <div className="brand-mark">
        <span className="brand-square" aria-hidden="true" />
        <span>{dict.appName}</span>
      </div>

      <div className="topbar-controls">
        <label className="sr-only" htmlFor="case-mode-select">
          Режим дела
        </label>
        <select
          id="case-mode-select"
          className="topbar-select"
          value={mode}
          onChange={(e) => handleModeSelect(e.target.value as CaseMode)}
        >
          <option value="flagship">{dict.caseModes.flagship}</option>
          <option value="flagship2">{dict.caseModes.flagship2}</option>
          <option value="daily">{dict.caseModes.daily}</option>
          <option value="procedural">{dict.caseModes.procedural}</option>
        </select>

        {mode === 'procedural' && (
          <>
            <label className="sr-only" htmlFor="seed-input">
              {dict.common.seed}
            </label>
            <input
              id="seed-input"
              type="text"
              className="seed-input"
              value={draftSeed}
              onChange={(e) => setDraftSeed(e.target.value)}
              placeholder={dict.common.seed}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleGenerate();
              }}
            />
            <label className="sr-only" htmlFor="depth-select">
              {dict.common.depth}
            </label>
            <select
              id="depth-select"
              className="topbar-select"
              value={draftDepth}
              onChange={(e) => setDraftDepth(Number(e.target.value) as CaseDepth)}
            >
              <option value={2}>{dict.depths.d2}</option>
              <option value={4}>{dict.depths.d4}</option>
              <option value={6}>{dict.depths.d6}</option>
            </select>
            <button type="button" className="btn btn-sm" onClick={handleGenerate}>
              {dict.common.generate}
            </button>
          </>
        )}
      </div>
    </header>
  );
}
