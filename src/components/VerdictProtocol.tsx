import { useState } from 'react';
import type { SealedVerdict } from '../core/caseTypes';
import { decryptPayload, verdictPassphrase, verifyAnswerHash } from '../core/cryptoSeal';

interface VerdictProtocolProps {
  verdict: SealedVerdict;
  accepted: boolean;
  epilogue?: string;
  onAccept: (epilogue: string) => void;
  onResetCase: () => void;
}

export function VerdictProtocol({
  verdict,
  accepted,
  epilogue,
  onAccept,
  onResetCase,
}: VerdictProtocolProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(verdict.fields.map((f) => [f.id, ''])),
  );
  const [status, setStatus] = useState<'idle' | 'checking' | 'rejected'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('checking');
    const tuple = verdict.fields.map((f) => values[f.id] ?? '');
    const joined = verdictPassphrase(tuple);
    const ok = await verifyAnswerHash(joined, verdict.tupleHash);
    if (!ok) {
      setStatus('rejected');
      return;
    }
    const text = await decryptPayload(verdict.sealedEpilogue, joined);
    if (!text) {
      setStatus('rejected');
      return;
    }
    setStatus('idle');
    onAccept(text);
  };

  return (
    <div className="panel-inner">
      <h2 className="section-title">Протокол сдачи</h2>
      <p className="prose meta-line" style={{ margin: 0 }}>
        Доступен в любой момент. Проверка выполняется криптографически по хэшу без хранения ответов в открытом виде.
      </p>

      {accepted ? (
        <div className="field" style={{ gap: '12px' }}>
          <div className="status-ok">ПРОТОКОЛ ПРИНЯТ</div>
          <div className="dossier-sheet">{epilogue}</div>
          <div className="row-inline">
            <button type="button" className="btn btn-sm" onClick={onResetCase}>
              Сбросить отметки дела
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="field" style={{ gap: '12px' }}>
          {verdict.fields.map((f) => (
            <div key={f.id} className="field">
              <label htmlFor={`verdict-${f.id}`}>{f.label}</label>
              <input
                id={`verdict-${f.id}`}
                type="text"
                className="mono"
                value={values[f.id] ?? ''}
                onChange={(e) => {
                  setStatus('idle');
                  setValues((prev) => ({ ...prev, [f.id]: e.target.value }));
                }}
                placeholder={f.placeholder}
                autoComplete="off"
                required
              />
            </div>
          ))}

          <div className="row-inline">
            <button type="submit" className="btn btn-primary" disabled={status === 'checking'}>
              {status === 'checking' ? 'Проверка...' : 'Проверить протокол'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetCase}>
              Сбросить отметки дела
            </button>
          </div>

          {status === 'rejected' && <div className="status-error">ПРОТОКОЛ ОТКЛОНЁН</div>}
        </form>
      )}
    </div>
  );
}
