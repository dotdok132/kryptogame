import { useEffect, useMemo, useRef, useState } from 'react';
import {
  findInBabel,
  formatBabelAddress,
  getBabelPage,
  type BabelAddress,
  type BabelLang,
} from '../core/babel';

interface BabelLabProps {
  externalHex?: { hex: string; seq: number } | null;
  onSendToNotebook: (text: string) => void;
}

export function BabelLab({ externalHex, onSendToNotebook }: BabelLabProps) {
  const lastExtSeqRef = useRef(0);
  const [tab, setTab] = useState<'browse' | 'search'>('browse');
  const [lang, setLang] = useState<BabelLang>('ru');
  const [addr, setAddr] = useState<BabelAddress>({
    hex: '0',
    wall: 1,
    shelf: 1,
    volume: 1,
    page: 1,
  });
  const [highlightQuery, setHighlightQuery] = useState('');
  const [searchPhrase, setSearchPhrase] = useState('');
  const [foundAddr, setFoundAddr] = useState<BabelAddress | null>(null);

  useEffect(() => {
    if (!externalHex || externalHex.seq === lastExtSeqRef.current) return;
    lastExtSeqRef.current = externalHex.seq;
    setAddr((prev) => ({ ...prev, hex: externalHex.hex.trim() }));
    setTab('browse');
  }, [externalHex]);

  const pageText = useMemo(() => getBabelPage(addr, lang), [addr, lang]);

  const renderedPage = useMemo(() => {
    const q = highlightQuery.trim().toLowerCase();
    if (!q) return pageText;
    const idx = pageText.toLowerCase().indexOf(q);
    if (idx === -1) return pageText;
    return (
      <>
        {pageText.slice(0, idx)}
        <mark className="babel-match">{pageText.slice(idx, idx + q.length)}</mark>
        {pageText.slice(idx + q.length)}
      </>
    );
  }, [pageText, highlightQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchPhrase.trim()) return;
    const res = findInBabel(searchPhrase, lang);
    setFoundAddr(res);
  };

  const openFound = () => {
    if (!foundAddr) return;
    setAddr(foundAddr);
    setHighlightQuery(searchPhrase.trim());
    setTab('browse');
  };

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">Вавилонский индекс</h2>
        <div className="row-inline">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as BabelLang)}
            aria-label="Алфавит библиотеки"
          >
            <option value="ru">RU</option>
            <option value="en">EN</option>
            <option value="uk">UK</option>
            <option value="tok">TOK</option>
          </select>
          <div className="segmented" role="group" aria-label="Режим библиотеки">
            <button type="button" aria-pressed={tab === 'browse'} onClick={() => setTab('browse')}>
              Просмотр
            </button>
            <button type="button" aria-pressed={tab === 'search'} onClick={() => setTab('search')}>
              Поиск адреса
            </button>
          </div>
        </div>
      </div>

      {tab === 'browse' && (
        <>
          <div className="field">
            <label htmlFor="babel-hex">Гекс (base-36)</label>
            <input
              id="babel-hex"
              type="text"
              className="mono"
              value={addr.hex}
              onChange={(e) => setAddr((prev) => ({ ...prev, hex: e.target.value.trim() }))}
              placeholder="Адрес гекса"
            />
          </div>

          <div className="row-inline">
            <div className="field grow" style={{ minWidth: '80px' }}>
              <label htmlFor="babel-wall">Стена (1-4)</label>
              <input
                id="babel-wall"
                type="number"
                min={1}
                max={4}
                value={addr.wall}
                onChange={(e) => setAddr((prev) => ({ ...prev, wall: Number(e.target.value) || 1 }))}
              />
            </div>
            <div className="field grow" style={{ minWidth: '80px' }}>
              <label htmlFor="babel-shelf">Полка (1-5)</label>
              <input
                id="babel-shelf"
                type="number"
                min={1}
                max={5}
                value={addr.shelf}
                onChange={(e) => setAddr((prev) => ({ ...prev, shelf: Number(e.target.value) || 1 }))}
              />
            </div>
            <div className="field grow" style={{ minWidth: '80px' }}>
              <label htmlFor="babel-vol">Том (1-32)</label>
              <input
                id="babel-vol"
                type="number"
                min={1}
                max={32}
                value={addr.volume}
                onChange={(e) => setAddr((prev) => ({ ...prev, volume: Number(e.target.value) || 1 }))}
              />
            </div>
            <div className="field grow" style={{ minWidth: '90px' }}>
              <label htmlFor="babel-page">Стр. (1-410)</label>
              <input
                id="babel-page"
                type="number"
                min={1}
                max={410}
                value={addr.page}
                onChange={(e) => setAddr((prev) => ({ ...prev, page: Number(e.target.value) || 1 }))}
              />
            </div>
          </div>

          <div className="row-inline">
            <input
              type="search"
              className="grow"
              value={highlightQuery}
              onChange={(e) => setHighlightQuery(e.target.value)}
              placeholder="Подсветить подстроку на странице"
              aria-label="Поиск по странице"
            />
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onSendToNotebook(formatBabelAddress(addr))}
            >
              Адрес в блокнот
            </button>
          </div>

          <div className="babel-page" role="region" aria-label="Страница библиотеки">
            {renderedPage}
          </div>
        </>
      )}

      {tab === 'search' && (
        <form onSubmit={handleSearch} className="field" style={{ gap: '12px' }}>
          <div className="field">
            <label htmlFor="babel-phrase">Фраза для обратного вычисления координаты</label>
            <input
              id="babel-phrase"
              type="text"
              className="mono"
              value={searchPhrase}
              onChange={(e) => setSearchPhrase(e.target.value)}
              placeholder="Введите строку..."
            />
          </div>
          <div className="row-inline">
            <button type="submit" className="btn btn-primary">
              Вычислить координату
            </button>
          </div>

          {foundAddr && (
            <div className="row-item" style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
              <div className="mono" style={{ wordBreak: 'break-all', fontSize: 'var(--text-sm)' }}>
                {formatBabelAddress(foundAddr)}
              </div>
              <div className="row-inline">
                <button type="button" className="btn btn-sm" onClick={openFound}>
                  Открыть страницу
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSendToNotebook(formatBabelAddress(foundAddr))}
                >
                  В блокнот
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
