import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Trash2 } from 'lucide-react';
import { searchCities, WORLD_CITIES, type CityRecord } from '../core/cities';
import {
  bearingDeg,
  formatCoords,
  greatCircleIntersection,
  haversineKm,
  midpoint,
  sampleGreatCircle,
} from '../core/geo';
import type { MapCircle, MapLine, MapPin } from '../state/useInvestigationStore';

interface WorldMapProps {
  pins: MapPin[];
  lines: MapLine[];
  circles: MapCircle[];
  externalPinCity?: { city: CityRecord; seq: number } | null;
  onSetPins: (pins: MapPin[] | ((prev: MapPin[]) => MapPin[])) => void;
  onSetLines: (lines: MapLine[] | ((prev: MapLine[]) => MapLine[])) => void;
  onSetCircles: (circles: MapCircle[] | ((prev: MapCircle[]) => MapCircle[])) => void;
  onSendToCipher: (text: string) => void;
  onSendToNotebook: (text: string) => void;
}

function formatDuration(hours: number): string {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}ч ${String(m).padStart(2, '0')}м` : `${m}м`;
}

function formatUtcDelta(from?: number, to?: number): string | null {
  if (from === undefined || to === undefined) return null;
  const d = to - from;
  if (d === 0) return 'ΔUTC: 0ч';
  return `ΔUTC: ${d > 0 ? `+${d}` : d}ч`;
}

function findNearestCity(lat: number, lon: number): { city: CityRecord; errKm: number } {
  let best = WORLD_CITIES[0];
  let bestD = Infinity;
  for (const c of WORLD_CITIES) {
    const d = haversineKm({ lat, lon }, c);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return { city: best, errKm: bestD };
}

export function WorldMap({
  pins,
  lines,
  circles,
  externalPinCity,
  onSetPins,
  onSetLines,
  onSetCircles,
  onSendToCipher,
  onSendToNotebook,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastExtSeqRef = useRef<number>(0);

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [lineFrom, setLineFrom] = useState('');
  const [lineTo, setLineTo] = useState('');
  const [circlePin, setCirclePin] = useState('');
  const [circleRadius, setCircleRadius] = useState('500');
  const [interA, setInterA] = useState('');
  const [interB, setInterB] = useState('');
  const [dropMode, setDropMode] = useState(false);

  const dropModeRef = useRef(dropMode);
  dropModeRef.current = dropMode;

  const suggestions = useMemo(() => searchCities(query, 10), [query]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [49.5, 11.5],
      zoom: 4,
      worldCopyJump: true,
      zoomControl: true,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri',
        maxZoom: 16,
      },
    ).addTo(map);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        opacity: 0.9,
      },
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!dropModeRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(4));
      const lon = Number(e.latlng.lng.toFixed(4));
      onSetPins((prev) => [
        ...prev,
        {
          id: `pin-${Date.now()}`,
          label: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
          lat,
          lon,
        },
      ]);
      setDropMode(false);
    });

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [onSetPins]);

  const pinCity = (city: CityRecord) => {
    const id = `city-${city.id}-${Date.now()}`;
    onSetPins((prev) => {
      if (prev.some((p) => p.label === city.nameRu)) return prev;
      return [
        ...prev,
        {
          id,
          label: city.nameRu,
          lat: city.lat,
          lon: city.lon,
          iata: city.iata,
          utcOffset: city.utcOffset,
        },
      ];
    });
    mapRef.current?.flyTo([city.lat, city.lon], 6, { duration: 0.6 });
    setQuery('');
    setDropdownOpen(false);
  };

  useEffect(() => {
    if (!externalPinCity || externalPinCity.seq === lastExtSeqRef.current) return;
    lastExtSeqRef.current = externalPinCity.seq;
    pinCity(externalPinCity.city);
  });

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const c of circles) {
      const pin = pins.find((p) => p.id === c.centerPinId);
      if (!pin) continue;
      L.circle([pin.lat, pin.lon], {
        radius: c.radiusKm * 1000,
        color: '#b8382c',
        weight: 1.5,
        fillColor: '#b8382c',
        fillOpacity: 0.08,
        dashArray: '4 4',
      }).addTo(group);
    }

    for (const l of lines) {
      const a = pins.find((p) => p.id === l.fromPinId);
      const b = pins.find((p) => p.id === l.toPinId);
      if (!a || !b) continue;
      const dist = haversineKm(a, b);
      const brg = bearingDeg(a, b);
      const poly = L.polyline(
        sampleGreatCircle(a, b, 48).map((p) => [p.lat, p.lon] as [number, number]),
        {
          color: l.color ?? '#b8382c',
          weight: 2,
          opacity: 0.9,
        },
      ).addTo(group);
      poly.bindTooltip(`${Math.round(dist)} км · ${Math.round(brg)}°`, { sticky: true });
    }

    for (const pin of pins) {
      const icon = L.divIcon({
        className: '',
        html: `<div style="display:flex;align-items:center;gap:5px;transform:translate(-5px,-5px)"><span style="width:10px;height:10px;background:#b8382c;border:1px solid #e6e2d8;display:inline-block;flex:none"></span><span class="map-pin-label">${pin.label.replace(/</g, '&lt;')}</span></div>`,
        iconSize: [0, 0],
      });
      const marker = L.marker([pin.lat, pin.lon], { icon }).addTo(group);
      const tzText =
        pin.utcOffset !== undefined
          ? `<br/>UTC${pin.utcOffset >= 0 ? `+${pin.utcOffset}` : pin.utcOffset}`
          : '';
      marker.bindPopup(
        `<div class="mono" style="font-size:12px"><strong>${pin.label.replace(/</g, '&lt;')}</strong><br/>${formatCoords(pin)}${pin.iata ? `<br/>IATA: ${pin.iata}` : ''}${tzText}</div>`,
      );
    }
  }, [pins, lines, circles]);

  const addLine = () => {
    if (!lineFrom || !lineTo || lineFrom === lineTo) return;
    onSetLines((prev) => [
      ...prev,
      { id: `ln-${Date.now()}`, fromPinId: lineFrom, toPinId: lineTo },
    ]);
  };

  const addCircle = () => {
    const r = Number(circleRadius);
    if (!circlePin || Number.isNaN(r) || r <= 0) return;
    onSetCircles((prev) => [
      ...prev,
      { id: `ci-${Date.now()}`, centerPinId: circlePin, radiusKm: r },
    ]);
  };

  const computeMidpoint = () => {
    const a = pins.find((p) => p.id === lineFrom);
    const b = pins.find((p) => p.id === lineTo);
    if (!a || !b) return;
    const m = midpoint(a, b);
    onSetPins((prev) => [
      ...prev,
      {
        id: `mid-${Date.now()}`,
        label: `Середина (${formatCoords(m)})`,
        lat: m.lat,
        lon: m.lon,
      },
    ]);
    mapRef.current?.flyTo([m.lat, m.lon], 6, { duration: 0.5 });
  };

  const computeIntersection = () => {
    const l1 = lines.find((l) => l.id === interA);
    const l2 = lines.find((l) => l.id === interB);
    if (!l1 || !l2 || l1.id === l2.id) return;
    const a1 = pins.find((p) => p.id === l1.fromPinId);
    const a2 = pins.find((p) => p.id === l1.toPinId);
    const b1 = pins.find((p) => p.id === l2.fromPinId);
    const b2 = pins.find((p) => p.id === l2.toPinId);
    if (!a1 || !a2 || !b1 || !b2) return;
    const pt = greatCircleIntersection(a1, a2, b1, b2);
    if (!pt) return;
    const nearest = findNearestCity(pt.lat, pt.lon);
    const citySuffix =
      nearest.errKm <= 25 ? ` ≈ ${nearest.city.nameRu} (${nearest.errKm.toFixed(1)} км)` : '';
    onSetPins((prev) => [
      ...prev,
      {
        id: `int-${Date.now()}`,
        label: `Пересечение${citySuffix}`,
        lat: pt.lat,
        lon: pt.lon,
        iata: nearest.errKm <= 25 ? nearest.city.iata : undefined,
        utcOffset: nearest.errKm <= 25 ? nearest.city.utcOffset : undefined,
      },
    ]);
    mapRef.current?.flyTo([pt.lat, pt.lon], 6, { duration: 0.5 });
  };

  const clearAll = () => {
    onSetPins([]);
    onSetLines([]);
    onSetCircles([]);
  };

  const lineSummaries = useMemo(() => {
    return lines
      .map((l, idx) => {
        const a = pins.find((p) => p.id === l.fromPinId);
        const b = pins.find((p) => p.id === l.toPinId);
        if (!a || !b) return null;
        const dist = haversineKm(a, b);
        const brg = bearingDeg(a, b);
        const parts: string[] = [`${Math.round(dist)} км`, `${Math.round(brg)}°`];
        if (dist <= 1200) parts.push(`авто ~${formatDuration((dist * 1.22) / 85)}`);
        if (dist <= 1500) parts.push(`поезд ~${formatDuration((dist * 1.15) / 115)}`);
        if (dist >= 250) parts.push(`рейс ~${formatDuration(dist / 780 + 35 / 60)}`);
        const tz = formatUtcDelta(a.utcOffset, b.utcOffset);
        if (tz) parts.push(tz);
        return {
          id: l.id,
          idx: idx + 1,
          label: `${a.label} → ${b.label}`,
          detail: parts.join(' · '),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [lines, pins]);

  const pinNamesJoined = pins.map((p) => p.label).join(' ');

  return (
    <div className="map-shell">
      <div className="map-toolbar">
        <div className="city-search-wrap">
          <input
            type="search"
            style={{ width: '100%' }}
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Поиск города или IATA..."
            aria-label="Поиск города"
          />
          {dropdownOpen && suggestions.length > 0 && (
            <div className="city-dropdown" role="listbox">
              {suggestions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="city-option"
                  onClick={() => pinCity(c)}
                >
                  <span>
                    {c.nameRu} <span className="meta-line">({c.countryRu})</span>
                  </span>
                  <span className="mono meta-line">
                    {c.iata} · UTC{c.utcOffset >= 0 ? `+${c.utcOffset}` : c.utcOffset}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className={`btn btn-sm${dropMode ? ' btn-primary' : ''}`}
          onClick={() => setDropMode((v) => !v)}
        >
          {dropMode ? 'Кликните на карту' : 'Метка по клику'}
        </button>

        {pins.length > 0 && (
          <>
            <button type="button" className="btn btn-sm" onClick={() => onSendToCipher(pinNamesJoined)}>
              Имена в дешифратор
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>
              Очистить
            </button>
          </>
        )}
      </div>

      <div ref={containerRef} className="map-container" onClick={() => setDropdownOpen(false)} />

      <div className="map-sidebar">
        {pins.length >= 2 && (
          <div className="row-inline">
            <select value={lineFrom} onChange={(e) => setLineFrom(e.target.value)} aria-label="Точка А">
              <option value="">Точка А</option>
              {pins.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <select value={lineTo} onChange={(e) => setLineTo(e.target.value)} aria-label="Точка Б">
              <option value="">Точка Б</option>
              {pins.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm" onClick={addLine}>
              Линия
            </button>
            <button type="button" className="btn btn-sm" onClick={computeMidpoint}>
              Середина
            </button>
          </div>
        )}

        {pins.length >= 1 && (
          <div className="row-inline">
            <select value={circlePin} onChange={(e) => setCirclePin(e.target.value)} aria-label="Центр радиуса">
              <option value="">Центр</option>
              {pins.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              style={{ width: '96px' }}
              value={circleRadius}
              onChange={(e) => setCircleRadius(e.target.value)}
              placeholder="км"
              aria-label="Радиус в км"
            />
            <button type="button" className="btn btn-sm" onClick={addCircle}>
              Радиус (км)
            </button>
          </div>
        )}

        {lines.length >= 2 && (
          <div className="row-inline">
            <select value={interA} onChange={(e) => setInterA(e.target.value)} aria-label="Линия 1">
              <option value="">Линия 1</option>
              {lines.map((l, i) => (
                <option key={l.id} value={l.id}>
                  Линия {i + 1}
                </option>
              ))}
            </select>
            <select value={interB} onChange={(e) => setInterB(e.target.value)} aria-label="Линия 2">
              <option value="">Линия 2</option>
              {lines.map((l, i) => (
                <option key={l.id} value={l.id}>
                  Линия {i + 1}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm" onClick={computeIntersection}>
              Пересечение
            </button>
          </div>
        )}

        {lineSummaries.length > 0 && (
          <div className="field" style={{ gap: '4px' }}>
            <div className="meta-line" style={{ fontWeight: 500 }}>
              Маршруты и время в пути
            </div>
            <div className="row-list">
              {lineSummaries.map((ls) => (
                <div
                  key={ls.id}
                  className="row-item"
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}
                >
                  <span className="mono" style={{ fontSize: 'var(--text-dense)' }}>
                    <strong>Л{ls.idx}:</strong> {ls.label} — {ls.detail}
                  </span>
                  <div className="row-inline">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onSendToNotebook(`${ls.label}: ${ls.detail}`)}
                    >
                      В блокнот
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Удалить линию"
                      onClick={() => onSetLines((prev) => prev.filter((x) => x.id !== ls.id))}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {pins.length > 0 && (
          <div className="row-list">
            {pins.map((p) => (
              <div
                key={p.id}
                className="row-item"
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}
              >
                <span className="mono" style={{ fontSize: 'var(--text-dense)' }}>
                  {p.label} ({formatCoords(p)})
                  {p.iata ? ` · ${p.iata}` : ''}
                  {p.utcOffset !== undefined ? ` · UTC${p.utcOffset >= 0 ? `+${p.utcOffset}` : p.utcOffset}` : ''}
                </span>
                <div className="row-inline">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSendToNotebook(`${p.label}: ${formatCoords(p)}${p.iata ? ` [${p.iata}]` : ''}`)}
                  >
                    В блокнот
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Удалить метку"
                    onClick={() => {
                      onSetPins((prev) => prev.filter((x) => x.id !== p.id));
                      onSetLines((prev) => prev.filter((x) => x.fromPinId !== p.id && x.toPinId !== p.id));
                      onSetCircles((prev) => prev.filter((x) => x.centerPinId !== p.id));
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
