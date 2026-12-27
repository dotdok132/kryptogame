import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import {
  ALL_CIPHERS,
  CATEGORY_LABELS,
  CIPHER_BY_ID,
  caesarFan,
  runPipeline,
  searchCiphers,
  xorSingleByteFan,
  type CipherCategory,
  type PipelineStep,
} from '../core/ciphers';
import { analyzeText, hexDump, visualizeZeroWidth } from '../core/ciphers/analysis';
import { detectAlphabet, type AlphabetId } from '../core/alphabets';

interface CipherLabProps {
  initialText: string;
  onSendToNotebook: (text: string) => void;
  onSendToBabelHex?: (hex: string) => void;
  onSendToTerminal?: (text: string) => void;
}

type CipherSubTab = 'workbench' | 'fan' | 'analyze';

function makeStep(cipherId: string): PipelineStep {
  const def = CIPHER_BY_ID[cipherId];
  const params: Record<string, string> = {};
  if (def) {
    for (const p of def.params) params[p.key] = p.defaultValue;
  }
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    cipherId,
    mode: 'decode',
    enabled: true,
    params,
  };
}

export function CipherLab({
  initialText,
  onSendToNotebook,
  onSendToBabelHex,
  onSendToTerminal,
}: CipherLabProps) {
  const [subTab, setSubTab] = useState<CipherSubTab>('workbench');
  const [input, setInput] = useState(initialText);
  const [lastProp, setLastProp] = useState(initialText);

  if (initialText !== lastProp) {
    setLastProp(initialText);
    if (initialText) setInput(initialText);
  }

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CipherCategory | 'all'>('all');
  const [steps, setSteps] = useState<PipelineStep[]>([]);
  const [copied, setCopied] = useState(false);

  const [fanMode, setFanMode] = useState<'caesar' | 'xor'>('caesar');
  const [fanAlpha, setFanAlpha] = useState<AlphabetId | 'auto'>('auto');
  const [analyzeAlpha, setAnalyzeAlpha] = useState<AlphabetId>('ru33');

  const catalog = useMemo(() => searchCiphers(query, category), [query, category]);
  const pipelineResult = useMemo(() => runPipeline(input, steps), [input, steps]);

  const analysis = useMemo(() => analyzeText(input, analyzeAlpha), [input, analyzeAlpha]);
  const zwView = useMemo(() => visualizeZeroWidth(input), [input]);
  const hexView = useMemo(
    () => hexDump(new TextEncoder().encode(input), 512),
    [input],
  );

  const effectiveFanAlpha: AlphabetId = fanAlpha === 'auto' ? detectAlphabet(input) : fanAlpha;
  const caesarRows = useMemo(
    () => (subTab === 'fan' && fanMode === 'caesar' ? caesarFan(input, effectiveFanAlpha) : []),
    [subTab, fanMode, input, effectiveFanAlpha],
  );
  const xorRows = useMemo(
    () => (subTab === 'fan' && fanMode === 'xor' ? xorSingleByteFan(input) : []),
    [subTab, fanMode, input],
  );

  const addStep = (cipherId: string) => {
    setSteps((prev) => [...prev, makeStep(cipherId)]);
  };

  const updateStep = (id: string, patch: Partial<PipelineStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const updateParam = (id: string, key: string, value: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, params: { ...s.params, [key]: value } } : s)),
    );
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const copyOutput = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">Крипто-верстак ({ALL_CIPHERS.length})</h2>
        <div className="segmented" role="group" aria-label="Режим дешифратора">
          <button
            type="button"
            aria-pressed={subTab === 'workbench'}
            onClick={() => setSubTab('workbench')}
          >
            Конвейер
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'fan'}
            onClick={() => setSubTab('fan')}
          >
            Перебор
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'analyze'}
            onClick={() => setSubTab('analyze')}
          >
            Анализ
          </button>
        </div>
      </div>

      <div className="field">
        <div className="row-inline" style={{ justifyContent: 'space-between' }}>
          <label htmlFor="cipher-input">Входной текст</label>
          <div className="row-inline">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput(pipelineResult.output)}>
              Подставить выход
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')}>
              Очистить
            </button>
          </div>
        </div>
        <textarea
          id="cipher-input"
          className="mono"
          rows={4}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Вставьте шифротекст, hex, морзе, координаты или фрагмент улики..."
        />
      </div>

      {subTab === 'workbench' && (
        <>
          <div className="field">
            <div className="row-inline" style={{ justifyContent: 'space-between' }}>
              <label>Результат</label>
              <div className="row-inline">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyOutput(pipelineResult.output)}>
                  <Copy size={14} aria-hidden="true" />
                  <span>{copied ? 'Скопировано' : 'Копировать'}</span>
                </button>
                {onSendToBabelHex && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSendToBabelHex(pipelineResult.output.trim())}
                  >
                    В Вавилон
                  </button>
                )}
                {onSendToTerminal && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSendToTerminal(pipelineResult.output.trim())}
                  >
                    В терминал
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSendToNotebook(pipelineResult.output)}
                >
                  В блокнот
                </button>
              </div>
            </div>
            <div className="output-box">{pipelineResult.output || ' '}</div>
          </div>

          <hr className="divider" />

          <div className="field">
            <div className="row-inline" style={{ justifyContent: 'space-between' }}>
              <h3 className="sub-heading">Цепочка преобразований</h3>
              {steps.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSteps([])}>
                  Сбросить шаги
                </button>
              )}
            </div>

            {steps.length === 0 ? (
              <p className="meta-line" style={{ margin: '4px 0' }}>
                Выберите инструмент из каталога ниже, чтобы добавить шаг.
              </p>
            ) : (
              <div className="row-list">
                {steps.map((step, idx) => {
                  const def = CIPHER_BY_ID[step.cipherId];
                  if (!def) return null;
                  const inter = pipelineResult.intermediates.find((x) => x.stepId === step.id)?.text;
                  return (
                    <div key={step.id} className="row-item">
                      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
                        <label className="row-inline" style={{ cursor: 'pointer', color: 'var(--text-primary)' }}>
                          <input
                            type="checkbox"
                            checked={step.enabled}
                            onChange={(e) => updateStep(step.id, { enabled: e.target.checked })}
                          />
                          <span>{def.name}</span>
                        </label>
                        <div className="row-inline">
                          {def.supportsEncode && (
                            <select
                              aria-label="Направление преобразования"
                              value={step.mode}
                              onChange={(e) =>
                                updateStep(step.id, { mode: e.target.value as 'decode' | 'encode' })
                              }
                            >
                              <option value="decode">Decode</option>
                              <option value="encode">Encode</option>
                            </select>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Поднять шаг"
                            onClick={() => moveStep(idx, -1)}
                            disabled={idx === 0}
                          >
                            <ArrowUp size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Опустить шаг"
                            onClick={() => moveStep(idx, 1)}
                            disabled={idx === steps.length - 1}
                          >
                            <ArrowDown size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Удалить шаг"
                            onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {def.params.length > 0 && (
                        <div className="row-inline">
                          {def.params.map((p) => (
                            <div key={p.key} className="field grow" style={{ minWidth: '140px' }}>
                              <label>{p.label}</label>
                              {p.type === 'select' ? (
                                <select
                                  value={step.params[p.key] ?? p.defaultValue}
                                  onChange={(e) => updateParam(step.id, p.key, e.target.value)}
                                >
                                  {p.options?.map((o) => (
                                    <option key={o.value} value={o.value}>
                                      {o.label}
                                    </option>
                                  ))}
                                </select>
                              ) : p.type === 'textarea' ? (
                                <textarea
                                  rows={4}
                                  className="mono"
                                  value={step.params[p.key] ?? p.defaultValue}
                                  placeholder={p.placeholder}
                                  onChange={(e) => updateParam(step.id, p.key, e.target.value)}
                                />
                              ) : (
                                <input
                                  type={p.type}
                                  className="mono"
                                  value={step.params[p.key] ?? p.defaultValue}
                                  placeholder={p.placeholder}
                                  onChange={(e) => updateParam(step.id, p.key, e.target.value)}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {step.enabled && steps.length > 1 && inter !== undefined && (
                        <div className="meta-line mono" style={{ wordBreak: 'break-word' }}>
                          {inter.slice(0, 180)}{inter.length > 180 ? '...' : ''}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <hr className="divider" />

          <div className="field">
            <h3 className="sub-heading">Каталог инструментов</h3>
            <div className="row-inline">
              <input
                type="search"
                className="grow"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по названию или алиасу (bacon, полибий, xor, морзе...)"
                aria-label="Поиск инструмента"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CipherCategory | 'all')}
                aria-label="Категория"
              >
                <option value="all">Все категории</option>
                {(Object.keys(CATEGORY_LABELS) as CipherCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="row-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {catalog.map((def) => (
                <div
                  key={def.id}
                  className="row-item"
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}
                >
                  <div>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{def.name}</div>
                    <div className="meta-line">{CATEGORY_LABELS[def.category]}</div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => addStep(def.id)}>
                    <Plus size={14} aria-hidden="true" />
                    <span>Добавить</span>
                  </button>
                </div>
              ))}
              {catalog.length === 0 && <p className="meta-line">Совпадений нет.</p>}
            </div>
          </div>
        </>
      )}

      {subTab === 'fan' && (
        <div className="field">
          <div className="row-inline">
            <div className="segmented" role="group" aria-label="Тип перебора">
              <button type="button" aria-pressed={fanMode === 'caesar'} onClick={() => setFanMode('caesar')}>
                Цезарь (все сдвиги)
              </button>
              <button type="button" aria-pressed={fanMode === 'xor'} onClick={() => setFanMode('xor')}>
                XOR (1 байт, топ-12)
              </button>
            </div>
            {fanMode === 'caesar' && (
              <select
                value={fanAlpha}
                onChange={(e) => setFanAlpha(e.target.value as AlphabetId | 'auto')}
                aria-label="Алфавит перебора"
              >
                <option value="auto">Авто ({effectiveFanAlpha.toUpperCase()})</option>
                <option value="ru33">RU (33 с Ё)</option>
                <option value="ru32">RU (32 без Ё)</option>
                <option value="en26">EN (26)</option>
                <option value="uk33">UK (33)</option>
              </select>
            )}
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '72px' }}>Ключ</th>
                <th>Результат</th>
                <th style={{ width: '76px' }}></th>
              </tr>
            </thead>
            <tbody>
              {fanMode === 'caesar' &&
                caesarRows.map((row) => (
                  <tr key={row.shift}>
                    <td>-{row.shift}</td>
                    <td style={{ wordBreak: 'break-word' }}>{row.text}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setInput(row.text);
                          setSubTab('workbench');
                        }}
                      >
                        В вход
                      </button>
                    </td>
                  </tr>
                ))}
              {fanMode === 'xor' &&
                xorRows.map((row) => (
                  <tr key={row.keyHex}>
                    <td>{row.keyHex}</td>
                    <td style={{ wordBreak: 'break-word' }}>{row.text}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setInput(row.text);
                          setSubTab('workbench');
                        }}
                      >
                        В вход
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'analyze' && (
        <div className="field" style={{ gap: '14px' }}>
          <div className="row-inline" style={{ justifyContent: 'space-between' }}>
            <div className="meta-line mono">
              Длина: {analysis.length} | Букв: {analysis.letterCount} | Уник.: {analysis.uniqueChars} | Энтропия: {analysis.entropy.toFixed(2)} | IoC: {analysis.ioc.toFixed(4)} | Невидимых: {analysis.zeroWidthCount}
            </div>
            <select
              value={analyzeAlpha}
              onChange={(e) => setAnalyzeAlpha(e.target.value as AlphabetId)}
              aria-label="Алфавит частотного анализа"
            >
              <option value="ru33">RU (33)</option>
              <option value="ru32">RU (32)</option>
              <option value="en26">EN (26)</option>
              <option value="uk33">UK (33)</option>
              <option value="tok14">TOK (14)</option>
            </select>
          </div>

          <div className="field">
            <h3 className="sub-heading">Частоты букв (полоса = текст, риска = норма языка)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '260px', overflowY: 'auto' }}>
              {analysis.frequencies.slice(0, 20).map((row) => (
                <div key={row.char} className="freq-bar-row">
                  <span>{row.char}</span>
                  <div className="freq-track">
                    <div className="freq-fill" style={{ width: `${Math.min(100, row.percent * 5)}%` }} />
                    <div className="freq-base" style={{ left: `${Math.min(100, row.baseline * 5)}%` }} />
                  </div>
                  <span>{row.percent.toFixed(1)}%</span>
                  <span style={{ color: 'var(--text-muted)' }}>{row.baseline.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          {analysis.zeroWidthCount > 0 && (
            <div className="field">
              <h3 className="sub-heading">Невидимые юникод-маркеры</h3>
              <div className="output-box">{zwView}</div>
            </div>
          )}

          <div className="field">
            <h3 className="sub-heading">Hex-дамп (UTF-8)</h3>
            <pre className="output-box" style={{ margin: 0, overflowX: 'auto', fontSize: 'var(--text-dense)' }}>
              {hexView}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
