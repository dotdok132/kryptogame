import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { base64ToBytes } from '../core/cryptoSeal';
import {
  computeSpectrogram,
  decodeWavPcm16,
  detectDtmfSequence,
} from '../core/stego/audioWav';

interface AudioArtifactInput {
  id: string;
  title: string;
  binaryBase64: string;
}

interface AudioLabProps {
  artifacts: AudioArtifactInput[];
  activeArtifactId?: string;
  onSelectArtifact?: (id: string) => void;
  onSendToCipher: (text: string) => void;
  onSendToNotebook: (text: string) => void;
}

export function AudioLab({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onSendToCipher,
  onSendToNotebook,
}: AudioLabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const [selectedId, setSelectedId] = useState(activeArtifactId ?? artifacts[0]?.id ?? '');
  const [uploadedBytes, setUploadedBytes] = useState<Uint8Array | null>(null);
  const [uploadedName, setUploadedName] = useState('');

  const [playing, setPlaying] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [palette, setPalette] = useState<'amber' | 'mono'>('amber');
  const [cursorInfo, setCursorInfo] = useState('');
  const [dtmfResult, setDtmfResult] = useState('');

  useEffect(() => {
    if (activeArtifactId) {
      setSelectedId(activeArtifactId);
      setUploadedBytes(null);
      stopPlayback();
    }
  }, [activeArtifactId]);

  const activeBytes = useMemo(() => {
    if (uploadedBytes) return uploadedBytes;
    const found = artifacts.find((a) => a.id === selectedId) ?? artifacts[0];
    if (!found) return null;
    try {
      return base64ToBytes(found.binaryBase64);
    } catch {
      return null;
    }
  }, [uploadedBytes, artifacts, selectedId]);

  const decoded = useMemo(() => {
    if (!activeBytes) return null;
    try {
      return decodeWavPcm16(activeBytes);
    } catch {
      return null;
    }
  }, [activeBytes]);

  const spectrogram = useMemo(() => {
    if (!decoded) return null;
    const s = reverse ? Float32Array.from(decoded.samples).reverse() : decoded.samples;
    return computeSpectrogram(s, 512, 128);
  }, [decoded, reverse]);

  // Render spectrogram onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !spectrogram || spectrogram.cols.length === 0) return;
    const width = Math.min(1200, Math.max(360, spectrogram.cols.length));
    const height = 220;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(width, height);
    const dst = img.data;
    const bins = spectrogram.bins;

    let maxVal = 0.0001;
    for (const col of spectrogram.cols) {
      for (let b = 0; b < bins; b++) {
        if (col[b] > maxVal) maxVal = col[b];
      }
    }

    for (let x = 0; x < width; x++) {
      const colIdx = Math.min(
        spectrogram.cols.length - 1,
        Math.floor((x / width) * spectrogram.cols.length),
      );
      const col = spectrogram.cols[colIdx];
      for (let y = 0; y < height; y++) {
        const binIdx = Math.min(bins - 1, Math.floor(((height - 1 - y) / height) * bins));
        const norm = Math.log1p((col[binIdx] / maxVal) * 28) / Math.log1p(28);
        const v = Math.max(0, Math.min(1, norm));
        const off = (y * width + x) * 4;
        if (palette === 'mono') {
          const g = Math.round(v * 255);
          dst[off] = g;
          dst[off + 1] = g;
          dst[off + 2] = g;
        } else {
          dst[off] = Math.round(Math.min(255, v * 310));
          dst[off + 1] = Math.round(Math.pow(v, 1.35) * 215);
          dst[off + 2] = Math.round(Math.pow(v, 2.2) * 120);
        }
        dst[off + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [spectrogram, palette]);

  function stopPlayback() {
    try {
      sourceRef.current?.stop();
    } catch {
      // Already stopped
    }
    sourceRef.current = null;
    setPlaying(false);
  }

  useEffect(() => {
    return () => stopPlayback();
  }, []);

  const startPlayback = () => {
    if (!decoded) return;
    stopPlayback();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    const copy = new Float32Array(new ArrayBuffer(decoded.samples.length * 4));
    copy.set(decoded.samples);
    if (reverse) copy.reverse();
    const buf = ctx.createBuffer(1, copy.length, decoded.sampleRate);
    buf.copyToChannel(copy, 0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = speed;
    src.connect(ctx.destination);
    src.onended = () => setPlaying(false);
    sourceRef.current = src;
    setPlaying(true);
    src.start();
  };

  const handleAnalyzeDtmf = () => {
    if (!decoded) return;
    const s = reverse ? Float32Array.from(decoded.samples).reverse() : decoded.samples;
    const seq = detectDtmfSequence(s, decoded.sampleRate);
    setDtmfResult(seq || 'Тоны DTMF не обнаружены.');
  };

  const handleCursor = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!decoded || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = 1 - (e.clientY - rect.top) / rect.height;
    const dur = decoded.samples.length / decoded.sampleRate;
    const t = Math.max(0, Math.min(dur, relX * dur));
    const hz = Math.max(0, Math.min(decoded.sampleRate / 2, relY * (decoded.sampleRate / 2)));
    setCursorInfo(`${t.toFixed(2)} с · ${Math.round(hz)} Гц`);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopPlayback();
    const buf = await file.arrayBuffer();
    setUploadedBytes(new Uint8Array(buf));
    setUploadedName(file.name);
    setDtmfResult('');
  };

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">Аудио-лаборатория</h2>
        <span className="meta-line mono">{cursorInfo || 'Наведите на спектрограмму'}</span>
      </div>

      <div className="row-inline">
        {artifacts.length > 0 && (
          <select
            className="grow"
            value={uploadedBytes ? '__upload__' : selectedId}
            onChange={(e) => {
              if (e.target.value === '__upload__') return;
              stopPlayback();
              setUploadedBytes(null);
              setSelectedId(e.target.value);
              setDtmfResult('');
              onSelectArtifact?.(e.target.value);
            }}
            aria-label="Выбор аудио"
          >
            {artifacts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
            {uploadedBytes && <option value="__upload__">{uploadedName}</option>}
          </select>
        )}
        <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
          <span>Открыть WAV</span>
          <input type="file" accept="audio/wav,.wav" className="sr-only" onChange={handleUpload} />
        </label>
      </div>

      {!decoded ? (
        <p className="meta-line">Нет активной аудиозаписи. Откройте файл из досье или загрузите PCM WAV.</p>
      ) : (
        <>
          <div className="lab-canvas-wrap" style={{ minHeight: '220px' }}>
            <canvas
              ref={canvasRef}
              onMouseMove={handleCursor}
              onMouseLeave={() => setCursorInfo('')}
              style={{ width: '100%', height: '220px', imageRendering: 'auto' }}
            />
          </div>

          <div className="row-inline" style={{ justifyContent: 'space-between' }}>
            <div className="row-inline">
              {!playing ? (
                <button type="button" className="btn btn-primary" onClick={startPlayback}>
                  <Play size={14} aria-hidden="true" />
                  <span>Воспроизвести</span>
                </button>
              ) : (
                <button type="button" className="btn" onClick={stopPlayback}>
                  <Square size={14} aria-hidden="true" />
                  <span>Стоп</span>
                </button>
              )}
              <label className="row-inline" style={{ cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
                <input
                  type="checkbox"
                  checked={reverse}
                  onChange={(e) => {
                    stopPlayback();
                    setReverse(e.target.checked);
                  }}
                />
                <span>Реверс</span>
              </label>
              <select
                value={speed}
                onChange={(e) => {
                  stopPlayback();
                  setSpeed(Number(e.target.value));
                }}
                aria-label="Скорость воспроизведения"
              >
                <option value={0.5}>0.5x</option>
                <option value={0.75}>0.75x</option>
                <option value={1}>1x</option>
                <option value={1.5}>1.5x</option>
              </select>
            </div>

            <div className="segmented" role="group" aria-label="Палитра спектрограммы">
              <button type="button" aria-pressed={palette === 'amber'} onClick={() => setPalette('amber')}>
                Янтарь
              </button>
              <button type="button" aria-pressed={palette === 'mono'} onClick={() => setPalette('mono')}>
                Моно
              </button>
            </div>
          </div>

          <div className="row-inline">
            <button type="button" className="btn btn-sm" onClick={handleAnalyzeDtmf}>
              Детектор DTMF
            </button>
            <span className="meta-line mono">
              {(decoded.samples.length / decoded.sampleRate).toFixed(2)} с · {decoded.sampleRate} Гц
            </span>
          </div>

          {dtmfResult && (
            <div className="row-item">
              <div className="mono" style={{ fontSize: 'var(--text-sm)' }}>
                DTMF: {dtmfResult}
              </div>
              {!/не обнаружены/i.test(dtmfResult) && (
                <div className="row-inline">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSendToCipher(dtmfResult)}>
                    В дешифратор
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSendToNotebook(dtmfResult)}>
                    В блокнот
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
