import { useState } from 'react';
import { MapPin as MapPinIcon } from 'lucide-react';
import type { SuspectDossier } from '../core/caseTypes';
import { findCityInText, type CityRecord } from '../core/cities';
import { decryptPayload, normalizeAnswer, verifyAnswerHash } from '../core/cryptoSeal';
import type { SuspectVerdictMark, UnlockedConfrontation } from '../state/useInvestigationStore';

interface SuspectBoardProps {
  suspects: SuspectDossier[];
  marks: Record<string, SuspectVerdictMark>;
  notes: Record<string, string>;
  unlockedConfrontations: UnlockedConfrontation[];
  onSetMark: (suspectId: string, mark: SuspectVerdictMark) => void;
  onSetNote: (suspectId: string, note: string) => void;
  onUnlockConfrontation: (entry: UnlockedConfrontation) => void;
  onPinCityOnMap: (city: CityRecord) => void;
  onSendToNotebook: (text: string) => void;
}

function buildCandidates(raw: string): string[] {
  const full = normalizeAnswer(raw);
  const words = raw
    .split(/[\s,;—–]+/)
    .map((w) => normalizeAnswer(w.replace(/^[«"'(\[]+|[»"')\].,!?;:]+$/g, '')))
    .filter((w) => w.length >= 2);
  const out = new Set<string>();
  if (full) out.add(full);
  for (const w of words) out.add(w);
  return Array.from(out);
}

export function SuspectBoard({
  suspects,
  marks,
  notes,
  unlockedConfrontations,
  onSetMark,
  onSetNote,
  onUnlockConfrontation,
  onPinCityOnMap,
  onSendToNotebook,
}: SuspectBoardProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { kind: 'match' | 'none' | 'already'; text: string }>>({});

  if (suspects.length === 0) {
    return (
      <div className="panel-inner">
        <h2 className="section-title">Фигуранты</h2>
        <p className="meta-line">В этом деле нет карточек фигурантов.</p>
      </div>
    );
  }

  const handleConfront = async (suspect: SuspectDossier, e: React.FormEvent) => {
    e.preventDefault();
    const raw = (drafts[suspect.id] ?? '').trim();
    if (!raw || busyId) return;

    const candidates = buildCandidates(raw);
    if (candidates.length === 0) return;

    setBusyId(suspect.id);
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[suspect.id];
      return next;
    });

    let matchedEntry: UnlockedConfrontation | null = null;
    let alreadyFound = false;

    for (const conf of suspect.confrontations) {
      const exists = unlockedConfrontations.some(
        (u) => u.suspectId === suspect.id && u.id === conf.id,
      );
      for (const trig of conf.triggers) {
        for (const cand of candidates) {
          const ok = await verifyAnswerHash(cand, trig.hash);
          if (!ok) continue;
          if (exists) {
            alreadyFound = true;
            break;
          }
          const plain = await decryptPayload(trig.sealedReply, cand);
          if (!plain) continue;
          try {
            const parsed = JSON.parse(plain) as { topic?: string; reply?: string };
            matchedEntry = {
              id: conf.id,
              suspectId: suspect.id,
              keyword: cand,
              topic: parsed.topic ?? cand,
              reply: parsed.reply ?? plain,
            };
          } catch {
            matchedEntry = {
              id: conf.id,
              suspectId: suspect.id,
              keyword: cand,
              topic: cand,
              reply: plain,
            };
          }
          break;
        }
        if (matchedEntry || alreadyFound) break;
      }
      if (matchedEntry) break;
    }

    setBusyId(null);

    if (matchedEntry) {
      onUnlockConfrontation(matchedEntry);
      setDrafts((prev) => ({ ...prev, [suspect.id]: '' }));
      setFeedback((prev) => ({
        ...prev,
        [suspect.id]: { kind: 'match', text: `Зафиксирован ответ по факту «${matchedEntry.topic}».` },
      }));
    } else if (alreadyFound) {
      setDrafts((prev) => ({ ...prev, [suspect.id]: '' }));
      setFeedback((prev) => ({
        ...prev,
        [suspect.id]: { kind: 'already', text: 'Этот вопрос уже занесён в протокол ниже.' },
      }));
    } else {
      setFeedback((prev) => ({
        ...prev,
        [suspect.id]: { kind: 'none', text: '«Мне нечего добавить по этому поводу.»' },
      }));
    }
  };

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">Фигуранты</h2>
        <span className="meta-line mono">
          Очные ставки: {unlockedConfrontations.length}
        </span>
      </div>
      <p className="prose meta-line" style={{ margin: 0 }}>
        Отмечайте статус проверки алиби, сверяйте заявленные города на карте и предъявляйте найденные факты на очной ставке.
      </p>

      <div className="suspect-list">
        {suspects.map((s) => {
          const mark = marks[s.id] ?? 'unchecked';
          const note = notes[s.id] ?? '';
          const cityObj = findCityInText(s.claimedCity);
          const logs = unlockedConfrontations.filter((u) => u.suspectId === s.id);
          const fb = feedback[s.id];

          return (
            <article key={s.id} className={`suspect-card suspect-mark-${mark}`}>
              <div className="row-inline" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 className="sub-heading">{s.fullName}</h3>
                  <div className="meta-line mono">
                    {s.role} · {s.department} · #{s.cardNumber} · доб. {s.phoneExt}
                  </div>
                </div>
                {cityObj && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onPinCityOnMap(cityObj)}
                  >
                    <MapPinIcon size={13} aria-hidden="true" />
                    <span>{s.claimedCity}</span>
                  </button>
                )}
              </div>

              <p className="prose" style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                «{s.statementSummary}»
              </p>

              <div className="row-inline" style={{ justifyContent: 'space-between' }}>
                <div className="segmented" role="group" aria-label={`Статус алиби: ${s.fullName}`}>
                  <button
                    type="button"
                    aria-pressed={mark === 'unchecked'}
                    onClick={() => onSetMark(s.id, 'unchecked')}
                  >
                    Не проверено
                  </button>
                  <button
                    type="button"
                    aria-pressed={mark === 'cleared'}
                    onClick={() => onSetMark(s.id, 'cleared')}
                  >
                    Алиби чисто
                  </button>
                  <button
                    type="button"
                    aria-pressed={mark === 'contradiction'}
                    onClick={() => onSetMark(s.id, 'contradiction')}
                  >
                    Противоречие
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => onSetNote(s.id, e.target.value)}
                placeholder="Заметка / гипотеза по фигуранту..."
                aria-label={`Заметка по фигуранту ${s.fullName}`}
              />

              <form onSubmit={(e) => void handleConfront(s, e)} className="row-inline">
                <input
                  type="text"
                  className="grow mono"
                  value={drafts[s.id] ?? ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))}
                  placeholder="Предъявить факт (время, город, улика...)"
                  aria-label={`Предъявить факт: ${s.fullName}`}
                  autoComplete="off"
                  disabled={busyId === s.id}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={busyId === s.id || !(drafts[s.id] ?? '').trim()}
                >
                  {busyId === s.id ? '...' : 'Спросить'}
                </button>
              </form>

              {fb && (
                <div className={fb.kind === 'match' ? 'status-ok' : 'meta-line mono'} style={{ fontSize: 'var(--text-dense)' }}>
                  {fb.text}
                </div>
              )}

              {logs.length > 0 && (
                <div className="confrontation-log">
                  {logs.map((entry) => (
                    <div key={entry.id} className="confrontation-reply">
                      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
                        <span className="mono" style={{ fontSize: 'var(--text-dense)', color: 'var(--text-secondary)' }}>
                          ФАКТ: {entry.topic}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onSendToNotebook(`${s.fullName} [${entry.topic}]: ${entry.reply}`)}
                        >
                          В блокнот
                        </button>
                      </div>
                      <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.5 }}>
                        «{entry.reply}»
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
