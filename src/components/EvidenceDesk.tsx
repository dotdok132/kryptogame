import { useMemo, useState } from 'react';
import { Lock, Unlock, Image as ImageIcon, Volume2 } from 'lucide-react';
import type { SurfaceArtifact } from '../core/caseTypes';
import { decryptPayload, verifyAnswerHash } from '../core/cryptoSeal';
import type { HighlightColor, TextHighlight } from '../state/useInvestigationStore';

interface EvidenceDeskProps {
  caseTitle: string;
  caseSummary: string;
  artifacts: SurfaceArtifact[];
  highlights: TextHighlight[];
  unlockedArtifactsData: Record<string, { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }>;
  onAddHighlight: (artifactId: string, text: string, color: HighlightColor) => void;
  onRemoveHighlight: (id: string) => void;
  onUnlockArtifact: (id: string, data: { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }) => void;
  onSendToCipher: (text: string) => void;
  onSendToNotebook: (text: string) => void;
  onOpenImage: (id: string) => void;
  onOpenAudio: (id: string) => void;
}

function renderHighlightedText(text: string, highlights: TextHighlight[]) {
  if (!highlights.length) return text;
  // Simple non-overlapping highlight pass sorted by longest phrase first
  const sorted = [...highlights].sort((a, b) => b.text.length - a.text.length);
  type Segment = { text: string; color?: HighlightColor };
  let segments: Segment[] = [{ text }];

  for (const h of sorted) {
    const next: Segment[] = [];
    for (const seg of segments) {
      if (seg.color || !seg.text.includes(h.text)) {
        next.push(seg);
        continue;
      }
      const parts = seg.text.split(h.text);
      for (let i = 0; i < parts.length; i++) {
        if (parts[i]) next.push({ text: parts[i] });
        if (i < parts.length - 1) next.push({ text: h.text, color: h.color });
      }
    }
    segments = next;
  }

  return segments.map((s, idx) =>
    s.color ? (
      <mark key={idx} className={`hl-${s.color}`}>
        {s.text}
      </mark>
    ) : (
      <span key={idx}>{s.text}</span>
    ),
  );
}

export function EvidenceDesk({
  caseTitle,
  caseSummary,
  artifacts,
  highlights,
  unlockedArtifactsData,
  onAddHighlight,
  onRemoveHighlight,
  onUnlockArtifact,
  onSendToCipher,
  onSendToNotebook,
  onOpenImage,
  onOpenAudio,
}: EvidenceDeskProps) {
  const [activeId, setActiveId] = useState(artifacts[0]?.id ?? '');
  const [passwordDraft, setPasswordDraft] = useState('');
  const [lockError, setLockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const active = useMemo(
    () => artifacts.find((a) => a.id === activeId) ?? artifacts[0],
    [artifacts, activeId],
  );

  const activeHighlights = useMemo(
    () => (active ? highlights.filter((h) => h.artifactId === active.id) : []),
    [highlights, active],
  );

  const getSelectionText = () => {
    const sel = window.getSelection()?.toString().trim() ?? '';
    return sel;
  };

  const handleActionOnSelection = (action: 'cipher' | 'note' | 'amber' | 'crimson' | 'slate') => {
    if (!active) return;
    const unlocked = unlockedArtifactsData[active.id];
    const fallback = unlocked ? unlocked.body : active.body ?? '';
    const sel = getSelectionText() || fallback;
    if (!sel) return;
    if (action === 'cipher') onSendToCipher(sel);
    else if (action === 'note') onSendToNotebook(sel);
    else onAddHighlight(active.id, sel, action);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || active.kind !== 'locked' || !active.lockHash || !active.sealedContent) return;
    setLockError('');
    setUnlocking(true);
    const ok = await verifyAnswerHash(passwordDraft, active.lockHash);
    if (!ok) {
      setUnlocking(false);
      setLockError('ДОСТУП ОТКЛОНЁН');
      return;
    }
    const plain = await decryptPayload(active.sealedContent, passwordDraft);
    setUnlocking(false);
    if (!plain) {
      setLockError('ОШИБКА РАСШИФРОВКИ');
      return;
    }
    setPasswordDraft('');
    try {
      const parsed = JSON.parse(plain) as { title: string; body: string; kind?: 'note' | 'log' | 'excerpt' };
      onUnlockArtifact(active.id, {
        title: parsed.title,
        body: parsed.body,
        kind: parsed.kind ?? 'note',
      });
    } catch {
      onUnlockArtifact(active.id, { title: active.title, body: plain, kind: 'note' });
    }
  };

  if (!active) {
    return (
      <div className="panel-inner">
        <p className="meta-line">В этом деле нет материалов.</p>
      </div>
    );
  }

  const unlockedData = unlockedArtifactsData[active.id];
  const isLockedStill = active.kind === 'locked' && !unlockedData;

  return (
    <div className="panel-flush">
      <div style={{ padding: '14px 20px 10px', borderBottom: '1px solid var(--border)' }}>
        <h1 className="section-title">{caseTitle}</h1>
        <p className="meta-line" style={{ margin: '4px 0 0' }}>
          {caseSummary}
        </p>
      </div>

      <div className="artifact-list" role="tablist" aria-label="Материалы дела">
        {artifacts.map((art) => {
          const isUnl = Boolean(unlockedArtifactsData[art.id]);
          return (
            <button
              key={art.id}
              type="button"
              role="tab"
              className="artifact-tab"
              aria-selected={art.id === active.id}
              onClick={() => {
                setActiveId(art.id);
                setLockError('');
                setPasswordDraft('');
              }}
            >
              {art.kind === 'locked' && !isUnl && (
                <Lock size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} aria-hidden="true" />
              )}
              {art.kind === 'locked' && isUnl && (
                <Unlock size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} aria-hidden="true" />
              )}
              {art.title}
            </button>
          );
        })}
      </div>

      <div className="pane-body">
        <div className="panel-inner" style={{ gap: '12px' }}>
          <div className="row-inline" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 className="sub-heading">{unlockedData ? unlockedData.title : active.title}</h2>
              {active.subtitle && <div className="meta-line">{active.subtitle}</div>}
            </div>
            <span className="meta-line mono">{active.id}</span>
          </div>

          {active.kind === 'image' && (
            <div className="row-item" style={{ gap: '10px' }}>
              <p className="prose meta-line" style={{ margin: 0 }}>
                {active.body || 'Графический файл вложен в дело.'}
              </p>
              <div className="row-inline">
                <button type="button" className="btn btn-primary" onClick={() => onOpenImage(active.id)}>
                  <ImageIcon size={14} aria-hidden="true" />
                  <span>Открыть в лаборатории снимков</span>
                </button>
              </div>
            </div>
          )}

          {active.kind === 'audio' && (
            <div className="row-item" style={{ gap: '10px' }}>
              <p className="prose meta-line" style={{ margin: 0 }}>
                {active.body || 'Аудиофайл вложен в дело.'}
              </p>
              <div className="row-inline">
                <button type="button" className="btn btn-primary" onClick={() => onOpenAudio(active.id)}>
                  <Volume2 size={14} aria-hidden="true" />
                  <span>Открыть в аудио-лаборатории</span>
                </button>
              </div>
            </div>
          )}

          {isLockedStill && (
            <form onSubmit={handleUnlock} className="field" style={{ gap: '10px', marginTop: '6px' }}>
              <p className="prose meta-line" style={{ margin: 0 }}>
                {active.body || 'Содержимое зашифровано.'}
              </p>
              <div className="row-inline">
                <input
                  type="text"
                  className="mono grow"
                  value={passwordDraft}
                  onChange={(e) => setPasswordDraft(e.target.value)}
                  placeholder="Ключ доступа"
                  aria-label="Ключ доступа к файлу"
                  autoComplete="off"
                />
                <button type="submit" className="btn btn-primary" disabled={unlocking}>
                  Открыть
                </button>
              </div>
              {lockError && <div className="status-error">{lockError}</div>}
            </form>
          )}

          {(active.kind === 'note' ||
            active.kind === 'receipt' ||
            active.kind === 'log' ||
            active.kind === 'excerpt' ||
            unlockedData) && (
            <>
              <div className="row-inline" style={{ justifyContent: 'space-between' }}>
                <div className="row-inline">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleActionOnSelection('cipher')}
                  >
                    В дешифратор
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleActionOnSelection('note')}
                  >
                    В блокнот
                  </button>
                </div>
                <div className="segmented" role="group" aria-label="Маркер выделения">
                  <button type="button" onClick={() => handleActionOnSelection('amber')}>
                    Маркер А
                  </button>
                  <button type="button" onClick={() => handleActionOnSelection('crimson')}>
                    Маркер Б
                  </button>
                  <button type="button" onClick={() => handleActionOnSelection('slate')}>
                    Маркер В
                  </button>
                </div>
              </div>

              <div className={`dossier-sheet${active.mono || unlockedData?.kind === 'log' ? ' mono' : ''}`}>
                {renderHighlightedText(unlockedData ? unlockedData.body : active.body ?? '', activeHighlights)}
              </div>

              {activeHighlights.length > 0 && (
                <div className="field">
                  <div className="meta-line">Выделения (клик для удаления)</div>
                  <div className="row-inline">
                    {activeHighlights.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onRemoveHighlight(h.id)}
                      >
                        <span className={`hl-${h.color}`}>{h.text.slice(0, 28)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
