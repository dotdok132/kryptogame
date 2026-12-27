export type LocaleCode = 'ru' | 'en' | 'uk' | 'tok';

export interface Dictionary {
  appName: string;
  tabs: {
    evidence: string;
    suspects: string;
    verdict: string;
    notebook: string;
    cipher: string;
    map: string;
    babel: string;
    image: string;
    audio: string;
    terminal: string;
  };
  caseModes: {
    flagship: string;
    flagship2: string;
    daily: string;
    procedural: string;
  };
  depths: {
    d2: string;
    d4: string;
    d6: string;
  };
  common: {
    apply: string;
    reset: string;
    copy: string;
    copied: string;
    clear: string;
    search: string;
    sendToCipher: string;
    sendToNotebook: string;
    sendToMap: string;
    openInImage: string;
    openInAudio: string;
    unlock: string;
    locked: string;
    unlocked: string;
    seed: string;
    depth: string;
    generate: string;
    language: string;
  };
  verdict: {
    title: string;
    submit: string;
    rejected: string;
    accepted: string;
    resetCase: string;
  };
  notebook: {
    title: string;
    placeholder: string;
    addNote: string;
    saved: string;
    delete: string;
    empty: string;
  };
}
