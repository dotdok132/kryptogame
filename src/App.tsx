import { useMemo, useState } from 'react';
import { getDictionary } from './i18n';
import { TopBar } from './components/TopBar';
import { Notebook } from './components/Notebook';
import {
  getTodayUtcSeed,
  useInvestigationStore,
  type CaseDepth,
  type CaseMode,
  type LeftTab,
  type RightTab,
} from './state/useInvestigationStore';

type MobileView = LeftTab | RightTab;

export function App() {
  const dict = useMemo(() => getDictionary('ru'), []);

  const [mode, setMode] = useState<CaseMode>('flagship');
  const [procSeed, setProcSeed] = useState<string>('OP-7F3A');
  const [procDepth, setProcDepth] = useState<CaseDepth>(6);

  const [leftTab, setLeftTab] = useState<LeftTab>('evidence');
  const [rightTab, setRightTab] = useState<RightTab>('cipher');
  const [mobileView, setMobileView] = useState<MobileView>('evidence');

  const [cipherSeedText, setCipherSeedText] = useState<string>('');

  const activeCaseKey = useMemo(() => {
    if (mode === 'flagship') return 'flagship-01';
    if (mode === 'daily') return `daily:${getTodayUtcSeed()}`;
    return `proc:${procSeed}:d${procDepth}`;
  }, [mode, procSeed, procDepth]);

  const store = useInvestigationStore(activeCaseKey);

  const handleSendToCipher = (text: string) => {
    setCipherSeedText(text);
    setRightTab('cipher');
    setMobileView('cipher');
  };

  const handleGenerateProcedural = (seed: string, depth: CaseDepth) => {
    setProcSeed(seed);
    setProcDepth(depth);
    setMode('procedural');
  };

  const leftTabs: { id: LeftTab; label: string }[] = [
    { id: 'evidence', label: dict.tabs.evidence },
    { id: 'verdict', label: dict.tabs.verdict },
    { id: 'notebook', label: dict.tabs.notebook },
  ];

  const rightTabs: { id: RightTab; label: string }[] = [
    { id: 'cipher', label: dict.tabs.cipher },
    { id: 'map', label: dict.tabs.map },
    { id: 'babel', label: dict.tabs.babel },
    { id: 'image', label: dict.tabs.image },
    { id: 'audio', label: dict.tabs.audio },
    { id: 'terminal', label: dict.tabs.terminal },
  ];

  const mobileTabs: { id: MobileView; label: string }[] = [...leftTabs, ...rightTabs];
  const leftVisibleOnMobile = mobileView === 'evidence' || mobileView === 'verdict' || mobileView === 'notebook';

  return (
    <div className="app-shell">
      <TopBar
        dict={dict}
        mode={mode}
        seed={procSeed}
        depth={procDepth}
        onModeChange={setMode}
        onGenerateProcedural={handleGenerateProcedural}
      />

      <main className="workspace">
        <section
          className={`pane${leftVisibleOnMobile ? '' : ' pane-hidden-mobile'}`}
          aria-label="Досье и протокол"
        >
          <div className="tablist" role="tablist" aria-label="Разделы дела">
            {leftTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-left-${tab.id}`}
                aria-selected={leftTab === tab.id}
                onClick={() => {
                  setLeftTab(tab.id);
                  setMobileView(tab.id);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pane-body">
            {leftTab === 'evidence' && (
              <div className="panel-inner">
                <h1 className="section-title">Досье подготавливается</h1>
                <p className="prose meta-line">
                  Модули улик и запечатанного дела подключаются на следующих этапах сборки.
                </p>
              </div>
            )}

            {leftTab === 'verdict' && (
              <div className="panel-inner">
                <h1 className="section-title">{dict.verdict.title}</h1>
                <p className="prose meta-line">
                  Криптографический модуль проверки протокола подключается вместе с досье.
                </p>
              </div>
            )}

            {leftTab === 'notebook' && (
              <Notebook
                dict={dict}
                notes={store.progress.notes}
                scratchpad={store.progress.freeScratchpad}
                onAddNote={store.addNote}
                onDeleteNote={store.deleteNote}
                onScratchpadChange={store.setFreeScratchpad}
                onSendToCipher={handleSendToCipher}
              />
            )}
          </div>
        </section>

        <section
          className={`pane${!leftVisibleOnMobile ? '' : ' pane-hidden-mobile'}`}
          aria-label="Лаборатория"
        >
          <div className="tablist" role="tablist" aria-label="Инструменты анализа">
            {rightTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-right-${tab.id}`}
                aria-selected={rightTab === tab.id}
                onClick={() => {
                  setRightTab(tab.id);
                  setMobileView(tab.id);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pane-body">
            <div className="panel-inner">
              <h2 className="section-title">
                {rightTabs.find((t) => t.id === rightTab)?.label}
              </h2>
              <p className="prose meta-line">
                {cipherSeedText ? `Буфер: ${cipherSeedText}` : 'Инструмент загружается.'}
              </p>
            </div>
          </div>
        </section>
      </main>

      <nav className="mobile-nav" aria-label="Мобильная навигация">
        {mobileTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-selected={mobileView === tab.id}
            onClick={() => {
              setMobileView(tab.id);
              if (tab.id === 'evidence' || tab.id === 'verdict' || tab.id === 'notebook') {
                setLeftTab(tab.id);
              } else {
                setRightTab(tab.id);
              }
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
