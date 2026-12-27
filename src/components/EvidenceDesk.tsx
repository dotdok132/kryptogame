import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Unlock, Image as ImageIcon, Volume2, MapPin as MapPinIcon } from 'lucide-react';
import type { SurfaceArtifact } from '../core/caseTypes';
import { findCityInText, type CityRecord } from '../core/cities';
import { base64ToBytes, decryptPayload, verifyAnswerHash } from '../core/cryptoSeal';
import { decodeWavPcm16 } from '../core/stego/audioWav';
import { inspectPng } from '../core/stego/imagePng';
import type { HighlightColor, TextHighlight } from '../state/useInvestigationStore';

interface EvidenceDeskProps {
  caseTitle: string;
  caseSummary: string;
  artifacts: SurfaceArtifact[];
  highlights: TextHighlight[];
  unlockedArtifactsData: Record<string, { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }>;
  telemetry?: {
    unlockedVaults: number;
    totalVaults: number;
    unlockedNodes: number;
    totalNodes: number;
    confrontationCount: number;
  };
  onAddHighlight: (artifactId: string, text: string, color: HighlightColor) => void;
  onRemoveHighlight: (id: string) => void;
  onUnlockArtifact: (id: string, data: { title: string; body: string; kind: 'note' | 'log' | 'excerpt' }) => void;
  onSendToCipher: (text: string) => void;
  onSendToNotebook: (text: string) => void;
  onPinCityOnMap: (city: CityRecord) => void;
  onOpenImage: (id: string) => void;
  onOpenAudio: (id: string) => void;
}

function renderHighlightedText(text: string, highlights: TextHighlight[]) {
  if (!highlights.length) return text;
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

function parseReceiptSlips(body: string): Array<{ header: string; lines: string }> {
  const blocks = body.split(/^---\s*(.+?)\s*---$/gm);
  if (blocks.length < 3) {
    return [{ header: 'КВИТАНЦИЯ', lines: body.trim() }];
  }
  const slips: Array<{ header: string; lines: string }> = [];
  for (let i = 1; i < blocks.length; i += 2) {
    const header = blocks[i]?.trim() ?? '';
    const lines = (blocks[i + 1] ?? '').trim();
    if (header || lines) slips.push({ header, lines });
  }
  return slips;
}

function InlineWaveform({ base64 }: { base64: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const meta = useMemo(() => {
    try {
      const bytes = base64ToBytes(base64);
      const { samples, sampleRate } = decodeWavPcm16(bytes);
      return { samples, sampleRate, dur: samples.length / sampleRate, bytesLen: bytes.length };
    } catch {
      return null;
    }
  }, [base64]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !meta) return;
    const width = 560;
    const height = 84;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#232830';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    const step = Math.max(1, Math.floor(meta.samples.length / width));
    ctx.fillStyle = '#b8382c';
    for (let x = 0; x < width; x++) {
      const start = x * step;
      let peak = 0;
      for (let i = 0; i < step && start + i < meta.samples.length; i++) {
        const a = Math.abs(meta.samples[start + i]);
        if (a > peak) peak = a;
      }
      const barH = Math.max(1, peak * (height - 10));
      ctx.fillRect(x, (height - barH) / 2, 1, barH);
    }
  }, [meta]);

  if (!meta) return null;
  return (
    <div className="field" style={{ gap: '6px' }}>
      <canvas ref={canvasRef} className="inline-waveform" aria-label="Осциллограмма аудиозаписи" />
      <div className="meta-line mono">
        {meta.dur.toFixed(2)} с · {meta.sampleRate} Гц · {meta.bytesLen} байт
      </div>
    </div>
  );
}

function InlineImagePreview({ base64 }: { base64: string }) {
  const info = useMemo(() => {
    try {
      const bytes = base64ToBytes(base64);
      const parsed = inspectPng(bytes);
      return {
        url: `data:image/png;base64,${base64}`,
        width: parsed.width,
        height: parsed.height,
        bytesLen: bytes.length,
      };
    } catch {
      return null;
    }
  }, [base64]);

  if (!info) return null;
  return (
    <div className="field" style={{ gap: '6px' }}>
      <div className="inline-preview-wrap">
        <img src={info.url} alt="Предпросмотр вложенного снимка" className="inline-preview-img" />
      </div>
      <div className="meta-line mono">
        {info.width}×{info.height} px · {info.bytesLen} байт
      </div>
    </div>
  );
}

export function EvidenceDesk({
  caseTitle,
  caseSummary,
  artifacts,
  highlights,
  unlockedArtifactsData,
  telemetry,
  onAddHighlight,
  onRemoveHighlight,
  onUnlockArtifact,
  onSendToCipher,
  onSendToNotebook,
  onPinCityOnMap,
  onOpenImage,
  onOpenAudio,
}: EvidenceDeskProps) {
  const [activeId, setActiveId] = useState(artifacts[0]?.id ?? '');
  const [passwordDraft, setPasswordDraft] = useState('');
  const [lockError, setLockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [mapNotice, setMapNotice] = useState('');

  const active = useMemo(
    () => artifacts.find((a) => a.id === activeId) ?? artifacts[0],
    [artifacts, activeId],
  );

  const activeHighlights = useMemo(
    () => (active ? highlights.filter((h) => h.artifactId === active.id) : []),
    [highlights, active],
  );

  const getSelectionText = () => {
    return window.getSelection()?.toString().trim() ?? '';
  };

  const handleActionOnSelection = (action: 'cipher' | 'note' | 'map' | 'amber' | 'crimson' | 'slate') => {
    if (!active) return;
    setMapNotice('');
    const unlocked = unlockedArtifactsData[active.id];
    const fallback = unlocked ? unlocked.body : active.body ?? '';
    const sel = getSelectionText() || fallback;
    if (!sel) return;
    if (action === 'cipher') {
      onSendToCipher(sel);
    } else if (action === 'note') {
      onSendToNotebook(sel);
    } else if (action === 'map') {
      const city = findCityInText(sel);
      if (city) {
        onPinCityOnMap(city);
      } else {
        setMapNotice('Выделите название города или IATA-код.');
      }
    } else {
      onAddHighlight(active.id, sel, action);
    }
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
  const activeBody = unlockedData ? unlockedData.body : active.body ?? '';
  const activeKind = unlockedData ? unlockedData.kind : active.kind;

  return (
    <div className="panel-flush">
      <div style={{ padding: '14px 20px 10px', borderBottom: '1px solid var(--border)' }}>
        <h1 className="section-title">{caseTitle}</h1>
        <p className="meta-line" style={{ margin: '4px 0 0' }}>
          {caseSummary}
        </p>
        {telemetry && (
          <div className="telemetry-strip mono">
            <span>Материалы: {artifacts.length}</span>
            <span>Контейнеры: {telemetry.unlockedVaults}/{telemetry.totalVaults}</span>
            <span>Узлы: {telemetry.unlockedNodes}/{telemetry.totalNodes}</span>
            <span>Очные ставки: {telemetry.confrontationCount}</span>
          </div>
        )}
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
                setMapNotice('');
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
              {active.binaryBase64 && <InlineImagePreview base64={active.binaryBase64} />}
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
              {active.binaryBase64 && <InlineWaveform base64={active.binaryBase64} />}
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
                    onClick={() => handleActionOnSelection('map')}
                  >
                    <MapPinIcon size={13} aria-hidden="true" />
                    <span>На карту</span>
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

              {mapNotice && (
                <div className="meta-line mono" style={{ fontSize: 'var(--text-dense)' }}>
                  {mapNotice}
                </div>
              )}

              {activeKind === 'receipt' ? (
                <div className="receipt-grid">
                  {parseReceiptSlips(activeBody).map((slip, i) => (
                    <div key={i} className="receipt-slip">
                      <div className="receipt-slip-header">{slip.header}</div>
                      <div className="receipt-slip-body">
                        {renderHighlightedText(slip.lines, activeHighlights)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : activeKind === 'log' ? (
                <div className="log-sheet">
                  {activeBody.split('\n').map((line, i) => {
                    const tsMatch = line.match(/^(\[[^\]]+\])\s*(.*)$/);
                    const ts = tsMatch ? tsMatch[1] : '';
                    const rest = tsMatch ? tsMatch[2] : line;
                    const payloadMatch = rest.match(/(?:DNS-FRAME HEX|DNS-Q RAW HEX|RAW HEX|ACK|PAYLOAD[^:]*|FRAME-[A-Z0-9]+|BOOK-REF[^:]*):\s*(.+)$/);
                    return (
                      <div key={i} className="log-line">
                        <div className="log-line-text">
                          {ts && <span className="log-ts">{ts} </span>}
                          <span>{renderHighlightedText(rest, activeHighlights)}</span>
                        </div>
                        {payloadMatch && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm log-action"
                            onClick={() => onSendToCipher(payloadMatch[1].trim())}
                          >
                            → Дешифратор
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={`dossier-sheet${active.mono ? ' mono' : ''}`}>
                  {renderHighlightedText(activeBody, activeHighlights)}
                </div>
              )}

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
