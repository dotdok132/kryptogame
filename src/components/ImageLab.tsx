import { useEffect, useMemo, useRef, useState } from 'react';
import { base64ToBytes } from '../core/cryptoSeal';
import { hexDump } from '../core/ciphers/analysis';
import { inspectPng } from '../core/stego/imagePng';

interface ImageArtifactInput {
  id: string;
  title: string;
  binaryBase64: string;
}

interface ImageLabProps {
  artifacts: ImageArtifactInput[];
  activeArtifactId?: string;
  onSelectArtifact?: (id: string) => void;
  onSendToCipher: (text: string) => void;
  onSendToNotebook: (text: string) => void;
}

type ChannelMode = 'rgb' | 'r' | 'g' | 'b' | 'luma';

export function ImageLab({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onSendToCipher,
  onSendToNotebook,
}: ImageLabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedId, setSelectedId] = useState(activeArtifactId ?? artifacts[0]?.id ?? '');
  const [uploadedBytes, setUploadedBytes] = useState<Uint8Array | null>(null);
  const [uploadedName, setUploadedName] = useState('');

  const [channel, setChannel] = useState<ChannelMode>('rgb');
  const [bitPlane, setBitPlane] = useState<number>(-1); // -1 = full 8-bit
  const [contrast, setContrast] = useState<number>(100);
  const [brightness, setBrightness] = useState<number>(0);
  const [invert, setInvert] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [sourceImage, setSourceImage] = useState<ImageData | null>(null);

  useEffect(() => {
    if (activeArtifactId) {
      setSelectedId(activeArtifactId);
      setUploadedBytes(null);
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

  const inspection = useMemo(
    () => (activeBytes ? inspectPng(activeBytes) : null),
    [activeBytes],
  );

  // Decode PNG into ImageData using browser Image + offscreen canvas
  useEffect(() => {
    if (!activeBytes) {
      setSourceImage(null);
      return;
    }
    const copy = new Uint8Array(activeBytes.byteLength);
    copy.set(activeBytes);
    const blob = new Blob([copy.buffer], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = img.width;
      off.height = img.height;
      const ctx = off.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        setSourceImage(ctx.getImageData(0, 0, img.width, img.height));
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setSourceImage(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [activeBytes]);

  // Apply channel / bit-plane / contrast / invert filters
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImage) return;
    canvas.width = sourceImage.width;
    canvas.height = sourceImage.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src = sourceImage.data;
    const out = ctx.createImageData(sourceImage.width, sourceImage.height);
    const dst = out.data;
    const factor = (259 * (contrast - 100 + 255)) / (255 * (259 - (contrast - 100)));

    for (let i = 0; i < src.length; i += 4) {
      let r = src[i];
      let g = src[i + 1];
      let b = src[i + 2];

      if (bitPlane >= 0) {
        const mask = 1 << bitPlane;
        if (channel === 'r') {
          r = g = b = (r & mask) ? 255 : 0;
        } else if (channel === 'g') {
          r = g = b = (g & mask) ? 255 : 0;
        } else if (channel === 'b') {
          r = g = b = (b & mask) ? 255 : 0;
        } else {
          r = (r & mask) ? 255 : 0;
          g = (g & mask) ? 255 : 0;
          b = (b & mask) ? 255 : 0;
        }
      } else {
        if (channel === 'r') g = b = r;
        else if (channel === 'g') r = b = g;
        else if (channel === 'b') r = g = b;
        else if (channel === 'luma') {
          const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
          r = g = b = y;
        }

        if (contrast !== 100 || brightness !== 0) {
          r = Math.max(0, Math.min(255, factor * (r - 128) + 128 + brightness));
          g = Math.max(0, Math.min(255, factor * (g - 128) + 128 + brightness));
          b = Math.max(0, Math.min(255, factor * (b - 128) + 128 + brightness));
        }
      }

      if (invert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }

      dst[i] = r;
      dst[i + 1] = g;
      dst[i + 2] = b;
      dst[i + 3] = 255;
    }

    ctx.putImageData(out, 0, 0);
  }, [sourceImage, channel, bitPlane, contrast, brightness, invert]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    setUploadedBytes(new Uint8Array(buf));
    setUploadedName(file.name);
  };

  const resetFilters = () => {
    setChannel('rgb');
    setBitPlane(-1);
    setContrast(100);
    setBrightness(0);
    setInvert(false);
    setZoom(1);
  };

  const trailingHex = useMemo(() => {
    if (!inspection || inspection.trailingBytes.length === 0) return '';
    return hexDump(inspection.trailingBytes, 512);
  }, [inspection]);

  return (
    <div className="panel-inner">
      <div className="row-inline" style={{ justifyContent: 'space-between' }}>
        <h2 className="section-title">Лаборатория снимков</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
          Сбросить фильтры
        </button>
      </div>

      <div className="row-inline">
        {artifacts.length > 0 && (
          <select
            className="grow"
            value={uploadedBytes ? '__upload__' : selectedId}
            onChange={(e) => {
              if (e.target.value === '__upload__') return;
              setUploadedBytes(null);
              setSelectedId(e.target.value);
              onSelectArtifact?.(e.target.value);
            }}
            aria-label="Выбор снимка"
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
          <span>Открыть файл</span>
          <input type="file" accept="image/png,image/*" className="sr-only" onChange={handleUpload} />
        </label>
      </div>

      {!activeBytes ? (
        <p className="meta-line">Нет активного изображения. Откройте PNG из досье или загрузите файл.</p>
      ) : (
        <>
          <div className="lab-canvas-wrap">
            <canvas
              ref={canvasRef}
              style={{
                width: sourceImage ? `${sourceImage.width * zoom}px` : undefined,
                height: sourceImage ? `${sourceImage.height * zoom}px` : undefined,
              }}
            />
          </div>

          <div className="row-inline" style={{ justifyContent: 'space-between' }}>
            <div className="segmented" role="group" aria-label="Цветовой канал">
              {(['rgb', 'r', 'g', 'b', 'luma'] as ChannelMode[]).map((ch) => (
                <button key={ch} type="button" aria-pressed={channel === ch} onClick={() => setChannel(ch)}>
                  {ch.toUpperCase()}
                </button>
              ))}
            </div>
            <label className="row-inline" style={{ cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
              <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} />
              <span>Инверсия</span>
            </label>
          </div>

          <div className="row-inline">
            <div className="field grow" style={{ minWidth: '140px' }}>
              <label htmlFor="img-bitplane">Битовая плоскость: {bitPlane < 0 ? 'все (8 бит)' : `бит ${bitPlane}`}</label>
              <input
                id="img-bitplane"
                type="range"
                min={-1}
                max={7}
                step={1}
                value={bitPlane}
                onChange={(e) => setBitPlane(Number(e.target.value))}
              />
            </div>
            <div className="field grow" style={{ minWidth: '140px' }}>
              <label htmlFor="img-contrast">Контраст: {contrast}%</label>
              <input
                id="img-contrast"
                type="range"
                min={50}
                max={350}
                step={5}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
              />
            </div>
            <div className="field grow" style={{ minWidth: '140px' }}>
              <label htmlFor="img-zoom">Масштаб: {zoom}x</label>
              <input
                id="img-zoom"
                type="range"
                min={0.5}
                max={4}
                step={0.5}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </div>
          </div>

          {inspection && (
            <>
              <hr className="divider" />
              <div className="field">
                <h3 className="sub-heading">
                  Структура PNG ({inspection.width}×{inspection.height}, {activeBytes.length} байт)
                </h3>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Чанк</th>
                      <th>Смещение</th>
                      <th>Длина</th>
                      <th>CRC</th>
                      <th>Данные</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspection.chunks.map((c, idx) => (
                      <tr key={`${c.type}-${idx}`}>
                        <td>{c.type}</td>
                        <td>{c.offset}</td>
                        <td>{c.length}</td>
                        <td>{c.crcValid ? 'OK' : 'BAD'}</td>
                        <td style={{ wordBreak: 'break-word' }}>
                          {c.textKey ? `${c.textKey}: ${c.textValue}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {inspection.strings.length > 0 && (
                <div className="field">
                  <h3 className="sub-heading">Извлечённые строки и метаданные</h3>
                  <div className="row-list">
                    {inspection.strings.map((str, i) => {
                      const sepIdx = str.indexOf(': ');
                      const sendVal = sepIdx > 0 && Object.prototype.hasOwnProperty.call(inspection.textMeta, str.slice(0, sepIdx))
                        ? str.slice(sepIdx + 2)
                        : str;
                      return (
                        <div key={i} className="row-item">
                          <div className="mono" style={{ fontSize: 'var(--text-sm)', wordBreak: 'break-word' }}>
                            {str}
                          </div>
                          <div className="row-inline">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSendToCipher(sendVal)}>
                              В дешифратор
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSendToNotebook(str)}>
                              В блокнот
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {inspection.trailingBytes.length > 0 && (
                <div className="field">
                  <h3 className="sub-heading">
                    Данные после IEND ({inspection.trailingBytes.length} байт)
                  </h3>
                  <pre className="output-box" style={{ margin: 0, fontSize: 'var(--text-dense)', overflowX: 'auto' }}>
                    {trailingHex}
                  </pre>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
