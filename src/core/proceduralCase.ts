import { findInBabel } from './babel';
import type { CaseDepth } from '../state/useInvestigationStore';
import type { InvestigationCase, SealedNode, SurfaceArtifact } from './caseTypes';
import { WORLD_CITIES, type CityRecord } from './cities';
import { runCipher } from './ciphers';
import {
  bytesToBase64,
  encryptPayload,
  hashAnswer,
  hashVerdictTuple,
  verdictPassphrase,
} from './cryptoSeal';
import { findExactCityQuads, haversineKm } from './geo';
import { synthesizeMixedForensicWav } from './stego/audioWav';
import { buildPng, drawBitmapText } from './stego/imagePng';

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededBytes(rand: () => number, length: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) out[i] = Math.floor(rand() * 256);
  return out;
}

function pick<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

const CODE_WORDS = [
  'КОРДОН',
  'МАЯК',
  'СЕКТОР',
  'ВЕКТОР',
  'ПРИЧАЛ',
  'АРХИВ',
  'ЛИНИЯ',
  'БАШНЯ',
  'КОНТУР',
  'МОДУЛЬ',
  'ОПОРА',
  'СВЯЗКА',
  'ШЛЮЗ',
  'ТРАССА',
  'КАНАЛ',
  'СИГНАЛ',
  'СДВИГ',
  'ЗАТВОР',
];

const KEY_WORDS = ['СЕВЕР', 'ОКЕАН', 'ТИШИНА', 'ВЕТЕР', 'ПОЛЮС', 'ТУМАН', 'БЕРЕГ', 'ГЛУБИНА'];

const BABEL_PREFIX = ['ключ', 'сектор', 'точка', 'архив', 'след'];
const BABEL_NOUN = ['маяка', 'порта', 'узла', 'линии', 'башни', 'канала'];
const BABEL_ADJ = ['тихая', 'дальняя', 'нижняя', 'ночная', 'пустая'];

const EU_AM_CITY_POOL: CityRecord[] = WORLD_CITIES.filter(
  (c) => (c.region === 'eu' || c.region === 'am') && /^[А-ЯЁа-яё\- ]+$/.test(c.nameRu),
);

let cachedQuads: ReturnType<typeof findExactCityQuads<CityRecord>> | null = null;
function getExactQuads() {
  if (!cachedQuads) {
    const euPool = EU_AM_CITY_POOL.filter((c) => c.region === 'eu');
    const amPool = EU_AM_CITY_POOL.filter((c) => c.region === 'am');
    cachedQuads = [
      ...findExactCityQuads(euPool, { maxErrKm: 8, minNeighborKm: 120, maxLegKm: 4200, minCrossingDeg: 35, limitPerHub: 2 }),
      ...findExactCityQuads(amPool, { maxErrKm: 8, minNeighborKm: 120, maxLegKm: 4500, minCrossingDeg: 35, limitPerHub: 2 }),
    ];
  }
  return cachedQuads;
}

const CIPHER_POOL = [
  { id: 'caesar', encode: (t: string, rand: () => number) => {
    const s = 3 + Math.floor(rand() * 19);
    return { text: runCipher('caesar', t, 'encode', { shift: String(s), alpha: 'ru33' }), hint: `shift=${s}` };
  }},
  { id: 'atbash', encode: (t: string) => ({
    text: runCipher('atbash', t, 'encode', { alpha: 'ru33' }),
    hint: 'mirror',
  })},
  { id: 'polybius', encode: (t: string) => ({
    text: runCipher('polybius', t, 'encode', { alpha: 'ru33', key: '' }),
    hint: 'grid-6x6',
  })},
  { id: 'morse', encode: (t: string) => ({
    text: runCipher('morse', t, 'encode', { lang: 'ru' }),
    hint: 'cw',
  })},
  { id: 'a1z26', encode: (t: string) => ({
    text: runCipher('a1z26', t, 'encode', { alpha: 'ru33', sep: '-' }),
    hint: 'idx-33',
  })},
  { id: 'hex', encode: (t: string) => ({
    text: runCipher('hex', t, 'encode', {}),
    hint: 'base16',
  })},
  { id: 'base64', encode: (t: string) => ({
    text: runCipher('base64', t, 'encode', {}),
    hint: 'b64',
  })},
];

export async function generateProceduralCase(
  seedInput: string,
  depth: CaseDepth,
  options?: { iterations?: number },
): Promise<InvestigationCase> {
  const seed = seedInput.trim() || 'ARC-0001';
  const rand = mulberry32(hashSeed(`${seed}:d${depth}`));
  const iterations = options?.iterations ?? 120_000;

  const exactQuads = getExactQuads();
  const quad = exactQuads.length > 0 ? pick(exactQuads, rand) : null;
  const cityA = quad ? quad.a1 : pick(EU_AM_CITY_POOL, rand);
  let cityB = quad ? quad.a2 : pick(EU_AM_CITY_POOL, rand);
  while (cityB.id === cityA.id) cityB = pick(EU_AM_CITY_POOL, rand);
  const targetCity = quad ? quad.hub : cityB;
  const distKm = Math.round(haversineKm(cityA, cityB));

  const codeWord = pick(CODE_WORDS, rand);
  const vigKey = pick(KEY_WORDS, rand);
  const nodeSuffix = Math.floor(100 + rand() * 899);
  const nodeAddr = `arc${nodeSuffix}.node`;
  const nodeKey = String(Math.floor(1000 + rand() * 8999));

  const babelPhrase = `${pick(BABEL_PREFIX, rand)} ${pick(BABEL_NOUN, rand)} ${pick(BABEL_ADJ, rand)}.`;
  const babelAddr = findInBabel(babelPhrase, 'ru', {
    wall: 1 + Math.floor(rand() * 4),
    shelf: 1 + Math.floor(rand() * 5),
    volume: 1 + Math.floor(rand() * 32),
    page: 1 + Math.floor(rand() * 410),
  });

  const layerEnc = pick(CIPHER_POOL, rand).encode(codeWord, rand);
  const nodeEnc = runCipher('base32', nodeAddr, 'encode', {});

  const artifacts: SurfaceArtifact[] = [
    {
      id: 'proc-note',
      title: 'Сводка',
      subtitle: seed,
      kind: 'note',
      body: [
        `СИД: ${seed}`,
        quad
          ? `ЛИНИЯ 1: ${quad.a1.nameRu} -> ${quad.a2.nameRu}\nЛИНИЯ 2: ${quad.b1.nameRu} -> ${quad.b2.nameRu}`
          : `МАРШРУТ: ${cityA.nameRu} -> ${cityB.nameRu}`,
        `ДИСТАНЦИЯ: ${distKm} км`,
        '',
        depth === 2 ? layerEnc.text : runCipher('vigenere', codeWord, 'encode', { key: vigKey, alpha: 'ru33' }),
      ].join('\n'),
    },
    {
      id: 'proc-log',
      title: 'Журнал',
      subtitle: 'RX',
      kind: 'log',
      mono: true,
      body: [
        `[SEED] ${seed}`,
        `[REF] ${cityA.iata} / ${cityB.iata}`,
        `[NODE] ${nodeEnc}`,
        depth >= 4 ? `[KEY-BLOCK] ${runCipher('base64', vigKey, 'encode', {})}` : `[COD] ${layerEnc.text}`,
        depth >= 4 ? '[FILE] scan.png' : '[EOF]',
        depth >= 6 ? '[FILE] signal.wav' : '',
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];

  const sealedNodes: SealedNode[] = [];

  if (depth >= 4) {
    // Generate deterministic PNG with LSB secret + Babel hex in trailing bytes
    const w = 280;
    const h = 100;
    const rgba = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const g = (x % 28 === 0 || y % 25 === 0) ? 12 : 0;
        const base = 14 + g + Math.floor(rand() * 5);
        rgba[i] = base & 0xfe;
        rgba[i + 1] = base & 0xfe;
        rgba[i + 2] = (base + 2) & 0xfe;
        rgba[i + 3] = 255;
      }
    }
    const lockPass = `к-${nodeKey}`;
    drawBitmapText(rgba, w, h, lockPass, 18, 36, 3, 'lsb-r', 255);
    const tailHex = runCipher('hex', runCipher('reverse', babelAddr.hex, 'encode', { mode: 'chars' }), 'encode', {});
    const pngBytes = buildPng({
      width: w,
      height: h,
      rgba,
      textChunks: {
        Seed: seed,
        Ref: runCipher('a1z26', 'R0', 'encode', { alpha: 'en26', sep: '-' }),
      },
      trailingBytes: new TextEncoder().encode(tailHex),
    });

    artifacts.push({
      id: 'proc-img',
      title: 'scan.png',
      subtitle: 'PNG',
      kind: 'image',
      mimeType: 'image/png',
      fileName: 'scan.png',
      body: 'Графический дамп. Проверьте каналы, биты и байты после IEND.',
      binaryBase64: bytesToBase64(pngBytes),
    });

    const lockHash = await hashAnswer(lockPass, seededBytes(rand, 16), iterations);
    const sealedContent = await encryptPayload(
      JSON.stringify({
        title: 'Вскрытый блок',
        kind: 'log',
        body: [
          `УЗЕЛ: ${nodeAddr}`,
          `КЛЮЧ УЗЛА: ${nodeKey}`,
          `КЛЮЧ ВИЖЕНЕРА: ${vigKey}`,
          depth < 6 ? `ИНДЕКС: ${babelAddr.wall}*${babelAddr.shelf}*${babelAddr.volume}*${babelAddr.page}` : 'СЛОТ ИНДЕКСА -> WAV DTMF',
        ].join('\n'),
      }),
      lockPass,
      iterations,
      seededBytes(rand, 16),
      seededBytes(rand, 12),
    );

    artifacts.push({
      id: 'proc-vault',
      title: 'proc-vault',
      subtitle: 'AES-256-GCM',
      kind: 'locked',
      body: 'Зашифрованный контейнер.',
      lockHash,
      sealedContent,
    });

    const nodeResponse = [
      'СОЕДИНЕНИЕ ПОДТВЕРЖДЕНО.',
      '',
      `1) Код из сводки (Виженер, ключ: ${vigKey}).`,
      `2) Координата Индекса (гекс за IEND -> hex -> reverse; слот ${depth >= 6 ? 'в WAV DTMF' : `${babelAddr.wall}/${babelAddr.shelf}/${babelAddr.volume}/${babelAddr.page}`}).`,
      quad ? '3) IATA города в точке пересечения двух линий.' : `3) IATA пункта назначения (${targetCity.nameRu}).`,
    ].join('\n');

    sealedNodes.push({
      addressHash: await hashAnswer(nodeAddr, seededBytes(rand, 16), iterations),
      requiresKey: true,
      keyHash: await hashAnswer(nodeKey, seededBytes(rand, 16), iterations),
      sealedResponse: await encryptPayload(
        nodeResponse,
        `${nodeAddr}:${nodeKey}`,
        iterations,
        seededBytes(rand, 16),
        seededBytes(rand, 12),
      ),
    });
  }

  if (depth >= 6) {
    const dtmf = `${babelAddr.wall}*${babelAddr.shelf}*${babelAddr.volume}*${babelAddr.page}`;
    const wavBytes = synthesizeMixedForensicWav(dtmf, `KEY ${nodeKey}`, hashSeed(seed));
    artifacts.push({
      id: 'proc-wav',
      title: 'signal.wav',
      subtitle: 'WAV',
      kind: 'audio',
      mimeType: 'audio/wav',
      fileName: 'signal.wav',
      body: 'Аудиопоток. Проверьте спектр и DTMF.',
      binaryBase64: bytesToBase64(wavBytes),
    });
  }

  const fields =
    depth === 2
      ? [
          { id: 'f1', label: quad ? 'IATA пересечения' : 'IATA пункта Б', placeholder: '3 буквы' },
          { id: 'f2', label: 'Расшифрованное слово', placeholder: 'Слово' },
        ]
      : [
          { id: 'f1', label: quad ? 'IATA пересечения' : 'IATA пункта Б', placeholder: '3 буквы' },
          { id: 'f2', label: 'Строка Индекса', placeholder: 'Фраза со страницы' },
          { id: 'f3', label: 'Кодовое слово', placeholder: 'Слово' },
        ];

  const tuple = depth === 2 ? [targetCity.iata, codeWord] : [targetCity.iata, babelPhrase, codeWord];
  const epilogue = [
    'ПРОТОКОЛ ПРИНЯТ.',
    `Сид: ${seed} (глубина ${depth}).`,
    'Задайте новый сид для следующей генерации.',
  ].join('\n');

  const tupleHash = await hashVerdictTuple(tuple, seededBytes(rand, 16), iterations);
  const sealedEpilogue = await encryptPayload(
    epilogue,
    verdictPassphrase(tuple),
    iterations,
    seededBytes(rand, 16),
    seededBytes(rand, 12),
  );

  return {
    id: `proc-${seed}-d${depth}`,
    title: `Архив: ${seed}`,
    seed,
    summary: `Процедурное дело (глубина ${depth}). Все материалы и протокол доступны сразу.`,
    artifacts,
    sealedNodes,
    verdict: {
      fields,
      tupleHash,
      sealedEpilogue,
    },
  };
}
