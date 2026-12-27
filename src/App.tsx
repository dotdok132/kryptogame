import { useEffect, useMemo, useState } from 'react';
import { getDictionary } from './i18n';
import { TopBar } from './components/TopBar';
import { EvidenceDesk } from './components/EvidenceDesk';
import { VerdictProtocol } from './components/VerdictProtocol';
import { Notebook } from './components/Notebook';
import { CipherLab } from './components/CipherLab';
import { WorldMap } from './components/WorldMap';
import { BabelLab } from './components/BabelLab';
import { ImageLab } from './components/ImageLab';
import { AudioLab } from './components/AudioLab';
import { TerminalLab } from './components/TerminalLab';
import type { InvestigationCase } from './core/caseTypes';
import { generateProceduralCase } from './core/proceduralCase';
import { FLAGSHIP_CASE_01 } from './data/cases/flagship01.sealed';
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
  const [activeImageId, setActiveImageId] = useState<string | undefined>(undefined);
  const [activeAudioId, setActiveAudioId] = useState<string | undefined>(undefined);

  const [activeCase, setActiveCase] = useState<InvestigationCase>(FLAGSHIP_CASE_01);
  const [generatingCase, setGeneratingCase] = useState(false);

  const activeCaseKey = useMemo(() => {
    if (mode === 'flagship') return FLAGSHIP_CASE_01.id;
    if (mode === 'daily') return `daily:v2:${getTodayUtcSeed()}`;
    return `proc:v2:${procSeed}:d${procDepth}`;
  }, [mode, procSeed, procDepth]);

  useEffect(() => {
    let cancelled = false;
    if (mode === 'flagship') {
      setActiveCase(FLAGSHIP_CASE_01);
      setGeneratingCase(false);
      return;
    }
    setGeneratingCase(true);
    const seed = mode === 'daily' ? getTodayUtcSeed() : procSeed;
    const depth: CaseDepth = mode === 'daily' ? 6 : procDepth;
    void generateProceduralCase(seed, depth).then((built) => {
      if (!cancelled) {
        setActiveCase(built);
        setGeneratingCase(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mode, procSeed, procDepth]);

  const store = useInvestigationStore(activeCaseKey);

  const imageArtifacts = useMemo(
    () =>
      activeCase.artifacts
        .filter((a) => a.kind === 'image' && a.binaryBase64)
        .map((a) => ({ id: a.id, title: a.title, binaryBase64: a.binaryBase64! })),
    [activeCase],
  );

  const audioArtifacts = useMemo(
    () =>
      activeCase.artifacts
        .filter((a) => a.kind === 'audio' && a.binaryBase64)
        .map((a) => ({ id: a.id, title: a.title, binaryBase64: a.binaryBase64! })),
    [activeCase],
  );

  const handleSendToCipher = (text: string) => {
    setCipherSeedText(text);
    setRightTab('cipher');
    setMobileView('cipher');
  };

  const handleOpenImage = (id: string) => {
    setActiveImageId(id);
    setRightTab('image');
    setMobileView('image');
  };

  const handleOpenAudio = (id: string) => {
    setActiveAudioId(id);
    setRightTab('audio');
    setMobileView('audio');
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
  const leftVisibleOnMobile =
    mobileView === 'evidence' || mobileView === 'verdict' || mobileView === 'notebook';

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

          <div className="pane-body" style={{ display: 'flex', flexDirection: 'column' }}>
            {generatingCase ? (
              <div className="panel-inner">
                <p className="meta-line mono">Сборка и криптографическое запечатывание дела...</p>
              </div>
            ) : (
              <>
                {leftTab === 'evidence' && (
                  <EvidenceDesk
                    key={activeCase.id}
                    caseTitle={activeCase.title}
                    caseSummary={activeCase.summary}
                    artifacts={activeCase.artifacts}
                    highlights={store.progress.highlights}
                    unlockedArtifactsData={store.progress.unlockedArtifactsData}
                    onAddHighlight={store.addHighlight}
                    onRemoveHighlight={store.removeHighlight}
                    onUnlockArtifact={store.unlockArtifact}
                    onSendToCipher={handleSendToCipher}
                    onSendToNotebook={store.addNote}
                    onOpenImage={handleOpenImage}
                    onOpenAudio={handleOpenAudio}
                  />
                )}

                {leftTab === 'verdict' && (
                  <VerdictProtocol
                    key={activeCase.id}
                    verdict={activeCase.verdict}
                    accepted={store.progress.verdictAccepted}
                    epilogue={store.progress.verdictEpilogue}
                    onAccept={store.markVerdictAccepted}
                    onResetCase={store.resetCaseProgress}
                  />
                )}
              </>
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

          <div
            className="pane-body"
            style={
              rightTab === 'map' || rightTab === 'terminal'
                ? { display: 'flex', flexDirection: 'column', overflow: 'hidden' }
                : undefined
            }
          >
            <div style={{ display: rightTab === 'cipher' ? 'block' : 'none' }}>
              <CipherLab initialText={cipherSeedText} onSendToNotebook={store.addNote} />
            </div>

            <div
              style={{
                display: rightTab === 'map' ? 'flex' : 'none',
                flexDirection: 'column',
                height: '100%',
              }}
            >
              <WorldMap
                pins={store.progress.mapPins}
                lines={store.progress.mapLines}
                circles={store.progress.mapCircles}
                onSetPins={store.setMapPins}
                onSetLines={store.setMapLines}
                onSetCircles={store.setMapCircles}
                onSendToCipher={handleSendToCipher}
                onSendToNotebook={store.addNote}
              />
            </div>

            <div style={{ display: rightTab === 'babel' ? 'block' : 'none' }}>
              <BabelLab onSendToNotebook={store.addNote} />
            </div>

            <div style={{ display: rightTab === 'image' ? 'block' : 'none' }}>
              <ImageLab
                artifacts={imageArtifacts}
                activeArtifactId={activeImageId}
                onSelectArtifact={setActiveImageId}
                onSendToCipher={handleSendToCipher}
                onSendToNotebook={store.addNote}
              />
            </div>

            <div style={{ display: rightTab === 'audio' ? 'block' : 'none' }}>
              <AudioLab
                artifacts={audioArtifacts}
                activeArtifactId={activeAudioId}
                onSelectArtifact={setActiveAudioId}
                onSendToCipher={handleSendToCipher}
                onSendToNotebook={store.addNote}
              />
            </div>

            <div
              style={{
                display: rightTab === 'terminal' ? 'flex' : 'none',
                flexDirection: 'column',
                height: '100%',
              }}
            >
              <TerminalLab
                sealedNodes={activeCase.sealedNodes}
                artifacts={activeCase.artifacts}
                entries={store.progress.terminalLog}
                onAppend={store.appendTerminalEntries}
                onClear={store.clearTerminalLog}
                onUnlockArtifact={store.unlockArtifact}
                onSendToNotebook={store.addNote}
              />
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
