import { useState } from 'react';
import { Trash2, ArrowUpRight } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { NotebookEntry } from '../state/useInvestigationStore';

interface NotebookProps {
  dict: Dictionary;
  notes: NotebookEntry[];
  scratchpad: string;
  onAddNote: (text: string) => void;
  onDeleteNote: (id: string) => void;
  onScratchpadChange: (val: string) => void;
  onSendToCipher: (text: string) => void;
}

export function Notebook({
  dict,
  notes,
  scratchpad,
  onAddNote,
  onDeleteNote,
  onScratchpadChange,
  onSendToCipher,
}: NotebookProps) {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddNote(draft);
    setDraft('');
  };

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">{dict.notebook.title}</h2>
        <span className="meta-line">{dict.notebook.saved}</span>
      </div>

      <div className="field">
        <label htmlFor="scratchpad-area">Черновик</label>
        <textarea
          id="scratchpad-area"
          className="mono"
          rows={6}
          value={scratchpad}
          onChange={(e) => onScratchpadChange(e.target.value)}
          placeholder={dict.notebook.placeholder}
        />
      </div>

      <hr className="divider" />

      <form onSubmit={handleSubmit} className="field">
        <label htmlFor="note-draft">Новая вырезка</label>
        <textarea
          id="note-draft"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Фрагмент текста, гипотеза, координаты..."
        />
        <div className="row-inline">
          <button type="submit" className="btn">
            {dict.notebook.addNote}
          </button>
        </div>
      </form>

      <div className="row-list">
        {notes.length === 0 && <p className="meta-line" style={{ margin: '12px 0' }}>{dict.notebook.empty}</p>}
        {notes.map((entry) => (
          <div key={entry.id} className="row-item">
            <div className="mono" style={{ fontSize: 'var(--text-sm)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {entry.text}
            </div>
            <div className="row-inline" style={{ justifyContent: 'space-between' }}>
              <span className="meta-line">
                {new Date(entry.createdAt).toLocaleString('ru-RU', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <div className="row-inline">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSendToCipher(entry.text)}
                >
                  <ArrowUpRight size={14} aria-hidden="true" />
                  <span>{dict.common.sendToCipher}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onDeleteNote(entry.id)}
                  aria-label={dict.notebook.delete}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
