import { useEffect, useRef, useState } from 'react';
import { getBabelPage, type BabelLang } from '../core/babel';
import type { SealedNode, SurfaceArtifact } from '../core/caseTypes';
import { findCityInText, searchCities } from '../core/cities';
import { decryptPayload, sha256Hex, verifyAnswerHash } from '../core/cryptoSeal';
import { factorize, isPrime, nthPrime } from '../core/ciphers/stegoAndMath';
import { bearingDeg, haversineKm } from '../core/geo';

import type { TerminalLogEntry } from '../state/useInvestigationStore';

interface TerminalLabProps {
  sealedNodes: SealedNode[];
  artifacts: SurfaceArtifact[];
  entries: TerminalLogEntry[];
  externalCommand?: { text: string; seq: number } | null;
  onAppend: (entries: TerminalLogEntry[]) => void;
  onClear: () => void;
  onUnlockArtifact: (
    id: string,
    data: { title: string; body: string; kind: 'note' | 'log' | 'excerpt' },
  ) => void;
  onRecordUnlockedNode?: (address: string) => void;
  onSendToNotebook: (text: string) => void;
}

function fmtDur(hours: number): string {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}ч ${String(m).padStart(2, '0')}м` : `${m}м`;
}

export function TerminalLab({
  sealedNodes,
  artifacts,
  entries,
  externalCommand,
  onAppend,
  onClear,
  onUnlockArtifact,
  onRecordUnlockedNode,
  onSendToNotebook,
}: TerminalLabProps) {
  const [cmd, setCmd] = useState('');
  const [busy, setBusy] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const lastExtSeqRef = useRef(0);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [entries]);

  useEffect(() => {
    if (!externalCommand || externalCommand.seq === lastExtSeqRef.current) return;
    lastExtSeqRef.current = externalCommand.seq;
    const raw = externalCommand.text.trim();
    if (!raw) return;
    setCmd(/\.node\b/i.test(raw) && !raw.toLowerCase().startsWith('connect ') ? `connect ${raw} ` : raw);
  }, [externalCommand]);

  const push = (kind: TerminalLogEntry['kind'], text: string) => {
    onAppend([{ kind, text }]);
  };

  const runCommand = async (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    const parts = line.split(/\s+/);
    const op = parts[0].toLowerCase();

    if (op === 'clear') {
      onClear();
      return;
    }

    push('cmd', `> ${line}`);

    if (op === 'help') {
      push(
        'out',
        [
          'connect <адрес.node> [ключ]    подключение к скрытому узлу дела',
          'unlock <id-файла> <пароль>     расшифровка закрытого файла в досье',
          'distance <город1> <город2>     дистанция, азимут, ΔUTC и время в пути',
          'ls                             список закрытых идентификаторов файлов',
          'prime <n>                      проверка на простоту / n-е простое',
          'factor <n>                     разложение числа на простые множители',
          'sha256 <текст>                 вычислить SHA-256',
          'babel <hex> <w> <s> <v> <p> [lang]  вывод фрагмента страницы Вавилона',
          'note <текст>                   сохранить строку в рабочий блокнот',
          'clear                          очистить журнал терминала',
        ].join('\n'),
      );
      return;
    }

    if (op === 'ls') {
      const locked = artifacts.filter((a) => a.kind === 'locked');
      if (locked.length === 0) {
        push('out', 'Закрытых файлов в текущем досье нет.');
      } else {
        push('out', locked.map((a) => `${a.id}  ${a.title}`).join('\n'));
      }
      return;
    }

    if (op === 'note') {
      const body = line.slice(4).trim();
      if (!body) {
        push('err', 'Пустая заметка.');
        return;
      }
      onSendToNotebook(body);
      push('ok', 'Записано в блокнот.');
      return;
    }

    if (op === 'distance') {
      if (parts.length < 3) {
        push('err', 'Формат: distance <город1> <город2>');
        return;
      }
      const c1 = findCityInText(parts[1]) ?? searchCities(parts[1], 1)[0];
      const c2 = findCityInText(parts[2]) ?? searchCities(parts[2], 1)[0];
      if (!c1 || !c2) {
        push('err', 'Город не найден в базе.');
        return;
      }
      const dist = haversineKm(c1, c2);
      const brg = Math.round(bearingDeg(c1, c2));
      const dUtc = c2.utcOffset - c1.utcOffset;
      const lines = [
        `${c1.nameRu} (${c1.iata}, UTC${c1.utcOffset >= 0 ? `+${c1.utcOffset}` : c1.utcOffset}) -> ${c2.nameRu} (${c2.iata}, UTC${c2.utcOffset >= 0 ? `+${c2.utcOffset}` : c2.utcOffset})`,
        `Дистанция: ${Math.round(dist)} км · Азимут: ${brg}° · ΔUTC: ${dUtc > 0 ? `+${dUtc}` : dUtc}ч`,
      ];
      if (dist <= 1200) lines.push(`Авто: ~${fmtDur((dist * 1.22) / 85)}`);
      if (dist <= 1500) lines.push(`Поезд: ~${fmtDur((dist * 1.15) / 115)}`);
      if (dist >= 250) lines.push(`Рейс: ~${fmtDur(dist / 780 + 35 / 60)}`);
      push('out', lines.join('\n'));
      return;
    }

    if (op === 'prime') {
      const n = Number(parts[1]);
      if (!Number.isInteger(n) || n < 1) {
        push('err', 'Укажите целое положительное число.');
        return;
      }
      push(
        'out',
        `${n}: ${isPrime(n) ? 'простое' : 'составное'} | P(${Math.min(n, 20000)}) = ${nthPrime(n)}`,
      );
      return;
    }

    if (op === 'factor') {
      const n = Number(parts[1]);
      if (!Number.isInteger(n) || n < 2) {
        push('err', 'Укажите целое число >= 2.');
        return;
      }
      push('out', `${n} = ${factorize(n).join(' × ')}`);
      return;
    }

    if (op === 'sha256') {
      const payload = line.slice(6).trim();
      const digest = await sha256Hex(payload);
      push('out', digest);
      return;
    }

    if (op === 'babel') {
      if (parts.length < 6) {
        push('err', 'Формат: babel <hex> <wall> <shelf> <volume> <page> [ru|en|uk|tok]');
        return;
      }
      const [, hex, w, s, v, p, langRaw] = parts;
      const lang: BabelLang =
        langRaw === 'en' || langRaw === 'uk' || langRaw === 'tok' ? langRaw : 'ru';
      const page = getBabelPage(
        { hex, wall: Number(w), shelf: Number(s), volume: Number(v), page: Number(p) },
        lang,
      );
      push('out', page.slice(0, 640) + (page.length > 640 ? '\n...(полный текст в разделе «Вавилон»)' : ''));
      return;
    }

    if (op === 'unlock') {
      if (parts.length < 3) {
        push('err', 'Формат: unlock <id-файла> <пароль>');
        return;
      }
      const docId = parts[1];
      const pass = parts.slice(2).join(' ');
      const target = artifacts.find((a) => a.id.toLowerCase() === docId.toLowerCase() && a.kind === 'locked');
      if (!target || !target.lockHash || !target.sealedContent) {
        push('err', `Файл "${docId}" не найден среди закрытых.`);
        return;
      }
      setBusy(true);
      const ok = await verifyAnswerHash(pass, target.lockHash);
      if (!ok) {
        setBusy(false);
        push('err', 'ДОСТУП ОТКЛОНЁН');
        return;
      }
      const plain = await decryptPayload(target.sealedContent, pass);
      setBusy(false);
      if (!plain) {
        push('err', 'ОШИБКА РАСШИФРОВКИ');
        return;
      }
      try {
        const parsed = JSON.parse(plain) as { title: string; body: string; kind?: 'note' | 'log' | 'excerpt' };
        onUnlockArtifact(target.id, {
          title: parsed.title,
          body: parsed.body,
          kind: parsed.kind ?? 'note',
        });
        push('ok', `Файл "${parsed.title}" расшифрован и добавлен в раздел «Улики».`);
      } catch {
        onUnlockArtifact(target.id, { title: target.title, body: plain, kind: 'note' });
        push('ok', `Файл "${target.title}" расшифрован.`);
      }
      return;
    }

    if (op === 'connect') {
      if (parts.length < 2) {
        push('err', 'Формат: connect <адрес> [ключ]');
        return;
      }
      const address = parts[1];
      const key = parts.slice(2).join(' ');
      setBusy(true);
      let matched: SealedNode | null = null;
      for (const node of sealedNodes) {
        if (await verifyAnswerHash(address, node.addressHash)) {
          matched = node;
          break;
        }
      }
      if (!matched) {
        setBusy(false);
        push('err', 'УЗЕЛ НЕ ОТВЕЧАЕТ');
        return;
      }
      if (matched.requiresKey && matched.keyHash) {
        if (!key) {
          setBusy(false);
          push('err', 'ТРЕБУЕТСЯ КЛЮЧ ДОСТУПА');
          return;
        }
        const keyOk = await verifyAnswerHash(key, matched.keyHash);
        if (!keyOk) {
          setBusy(false);
          push('err', 'АВТОРИЗАЦИЯ ОТКЛОНЕНА');
          return;
        }
      }
      const passphrase = matched.requiresKey
        ? `${address.trim().toLowerCase()}:${key.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ')}`
        : address;
      const body = await decryptPayload(matched.sealedResponse, passphrase);
      setBusy(false);
      if (!body) {
        push('err', 'ОШИБКА СОЕДИНЕНИЯ');
        return;
      }
      onRecordUnlockedNode?.(address);
      push('ok', `Соединение установлено: ${address}\n\n${body}`);
      return;
    }

    push('err', `Неизвестная команда: ${op}. Введите help.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !cmd.trim()) return;
    const current = cmd;
    setCmd('');
    void runCommand(current);
  };

  return (
    <div className="terminal-wrap">
      <div className="terminal-log" role="log" aria-live="polite">
        {entries.map((entry, idx) => (
          <div key={idx} className={`terminal-entry-${entry.kind}`}>
            {entry.text}
            {entry.kind === 'ok' && (
              <div style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSendToNotebook(entry.text)}
                >
                  В блокнот
                </button>
              </div>
            )}
          </div>
        ))}
        <div ref={logEndRef} />
      </div>
      <form className="terminal-form" onSubmit={handleSubmit}>
        <span className="terminal-prompt" aria-hidden="true">
          #
        </span>
        <input
          type="text"
          className="terminal-input"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          placeholder="Введите команду..."
          aria-label="Команда терминала"
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
