import { findInBabel } from './babel';
import type { CaseDepth } from '../state/useInvestigationStore';
import type { InvestigationCase, SealedConfrontation, SealedNode, SurfaceArtifact, SuspectDossier } from './caseTypes';
import { WORLD_CITIES, type CityRecord } from './cities';
import { runCipher, xorSingleByteFan } from './ciphers';
import { encodeZeroWidth } from './ciphers/stegoAndMath';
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

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueDigits(rand: () => number, count: number, min: number, max: number): number[] {
  const set = new Set<number>();
  while (set.size < count) {
    set.add(min + Math.floor(rand() * (max - min + 1)));
  }
  return Array.from(set);
}

function formatUtcOffset(offset: number): string {
  return offset >= 0 ? `UTC+${offset}` : `UTC${offset}`;
}

function formatTimeMinutes(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDayAndTime(baseDay: number, totalMinutes: number): { day: number; time: string } {
  const rounded = Math.round(totalMinutes);
  const dayDelta = Math.floor(rounded / 1440);
  const time = formatTimeMinutes(rounded);
  return { day: baseDay + dayDelta, time };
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
  'ТРАССА',
  'КАНАЛ',
  'СИГНАЛ',
  'СДВИГ',
  'ЗАТВОР',
  'МЕРИДИАН',
  'ТРАНЗИТ',
  'РЕЕСТР',
];

const PERSON_POOL: ReadonlyArray<{ first: string; surname: string; gender: 'm' | 'f' }> = [
  { first: 'Мартин', surname: 'Келлер', gender: 'm' },
  { first: 'Лукас', surname: 'Мейер', gender: 'm' },
  { first: 'Давид', surname: 'Хорват', gender: 'm' },
  { first: 'Томаш', surname: 'Врана', gender: 'm' },
  { first: 'Ян', surname: 'Ковальчик', gender: 'm' },
  { first: 'Эрик', surname: 'Хольм', gender: 'm' },
  { first: 'Симон', surname: 'Бергер', gender: 'm' },
  { first: 'Филип', surname: 'Риих', gender: 'm' },
  { first: 'Клара', surname: 'Новак', gender: 'f' },
  { first: 'Анна', surname: 'Линд', gender: 'f' },
  { first: 'Ева', surname: 'Шнайдер', gender: 'f' },
  { first: 'Марта', surname: 'Рейтер', gender: 'f' },
  { first: 'Ханна', surname: 'Вебер', gender: 'f' },
  { first: 'София', surname: 'Ланг', gender: 'f' },
  { first: 'Нора', surname: 'Беккер', gender: 'f' },
  { first: 'Лена', surname: 'Фишер', gender: 'f' },
];

const ROLES: ReadonlyArray<{ title: string; dept: string }> = [
  { title: 'старший аудитор', dept: 'AUD' },
  { title: 'руководитель логистики', dept: 'LOG' },
  { title: 'инженер архива', dept: 'ARC' },
  { title: 'дежурный аналитик', dept: 'NET' },
];

const HOTEL_NAMES = ['Hotel Central', 'Grand Station Hotel', 'Park Inn Plaza', 'Northbridge Hotel'];
const CAFE_NAMES = ['Station Bistro', 'Terminal Cafe', 'Brasserie Nord', 'Corner Kitchen'];
const FUEL_NAMES = ['Shell Highway Stop', 'BP Service Point', 'Total Auto Grill', 'Esso Express'];
const ORG_NAMES = ['NordClear AG', 'Meridian Clearing', 'Helvetia Vault', 'BalticGrid Ops'];

const EU_AM_CITY_POOL: CityRecord[] = WORLD_CITIES.filter(
  (c) => (c.region === 'eu' || c.region === 'am') && /^[А-ЯЁа-яё\- ]+$/.test(c.nameRu),
);

interface OfficeHubOption {
  office: CityRecord;
  close: CityRecord[];
  far: CityRecord[];
  tz: CityRecord[];
}

let cachedQuads: ReturnType<typeof findExactCityQuads<CityRecord>> | null = null;
let cachedHubs: OfficeHubOption[] | null = null;

function getExactQuads() {
  if (!cachedQuads) {
    const euPool = EU_AM_CITY_POOL.filter((c) => c.region === 'eu');
    const amPool = EU_AM_CITY_POOL.filter((c) => c.region === 'am');
    cachedQuads = [
      ...findExactCityQuads(euPool, {
        maxErrKm: 8,
        minNeighborKm: 120,
        maxLegKm: 4200,
        minCrossingDeg: 35,
        limitPerHub: 2,
      }),
      ...findExactCityQuads(amPool, {
        maxErrKm: 8,
        minNeighborKm: 120,
        maxLegKm: 4500,
        minCrossingDeg: 35,
        limitPerHub: 2,
      }),
    ];
  }
  return cachedQuads;
}

function getOfficeHubs(): OfficeHubOption[] {
  if (!cachedHubs) {
    const list: OfficeHubOption[] = [];
    for (const office of EU_AM_CITY_POOL) {
      const sameReg = EU_AM_CITY_POOL.filter((c) => c.id !== office.id && c.region === office.region);
      const close = sameReg.filter(
        (c) =>
          c.utcOffset === office.utcOffset &&
          /^[А-ЯЁа-яё]+$/.test(c.nameRu) &&
          haversineKm(office, c) >= 40 &&
          haversineKm(office, c) <= 130,
      );
      const far = sameReg.filter((c) => {
        const d = haversineKm(office, c);
        return c.utcOffset === office.utcOffset && d >= 200 && d <= 650;
      });
      const tz = sameReg.filter((c) => {
        const d = haversineKm(office, c);
        return c.utcOffset !== office.utcOffset && d >= 600 && d <= 1600;
      });
      if (close.length >= 1 && far.length >= 2 && tz.length >= 1) {
        list.push({ office, close, far, tz });
      }
    }
    cachedHubs = list;
  }
  return cachedHubs;
}

interface SuspectRecord {
  first: string;
  surname: string;
  gender: 'm' | 'f';
  role: string;
  dept: string;
  card: string;
  ext: string;
  isCulprit: boolean;
  alibiType: 'tz' | 'far1' | 'far2' | 'cover';
  city: CityRecord;
}

async function sealProceduralConfrontations(
  specs: Array<{ id: string; keywords: string[]; topic: string; reply: string }>,
  rand: () => number,
  iterations: number,
): Promise<SealedConfrontation[]> {
  const out: SealedConfrontation[] = [];
  for (const spec of specs) {
    const payload = JSON.stringify({ topic: spec.topic, reply: spec.reply });
    const triggers = [];
    for (const kw of spec.keywords) {
      triggers.push({
        hash: await hashAnswer(kw, seededBytes(rand, 16), iterations),
        sealedReply: await encryptPayload(
          payload,
          kw,
          iterations,
          seededBytes(rand, 16),
          seededBytes(rand, 12),
        ),
      });
    }
    out.push({ id: spec.id, triggers });
  }
  return out;
}

export async function generateProceduralCase(
  seedInput: string,
  depth: CaseDepth,
  options?: { iterations?: number },
): Promise<InvestigationCase> {
  const seed = seedInput.trim() || 'ARC-0001';
  const rand = mulberry32(hashSeed(`${seed}:v2:d${depth}`));
  const iterations = options?.iterations ?? 120_000;

  const hubs = getOfficeHubs();
  const hubOpt = pick(hubs, rand);
  const officeCity = hubOpt.office;
  const closeCity = pick(hubOpt.close, rand);
  const tzCity = pick(hubOpt.tz, rand);
  const shuffledFar = shuffle(hubOpt.far, rand);
  const farCity1 = shuffledFar[0];
  const farCity2 = shuffledFar[1];

  const exactQuads = getExactQuads();
  const regionalQuads = exactQuads.filter(
    (q) =>
      q.hub.region === officeCity.region &&
      q.hub.id !== officeCity.id &&
      q.hub.id !== closeCity.id,
  );
  const fallbackQuads = exactQuads.filter(
    (q) => q.hub.id !== officeCity.id && q.hub.id !== closeCity.id,
  );
  const quad =
    regionalQuads.length > 0
      ? pick(regionalQuads, rand)
      : fallbackQuads.length > 0
        ? pick(fallbackQuads, rand)
        : exactQuads[0] ?? null;

  const targetCity = quad ? quad.hub : farCity1;
  const orgName = pick(ORG_NAMES, rand);
  const codeWord = pick(CODE_WORDS, rand);
  const vigenereKey = closeCity.nameRu.toUpperCase();

  // Pick rotating 2-step classical pipeline & polyalphabetic final cipher
  const classicalVariant = Math.floor(rand() * 3); // 0=Morse(Caesar), 1=Polybius(Atbash), 2=A1Z26(Atbash)
  const caesarShift = 5 + Math.floor(rand() * 19);
  const polyCiphers = [
    { id: 'vigenere', label: 'Виженер' },
    { id: 'beaufort', label: 'Бофорт' },
    { id: 'autokey', label: 'Автоключ' },
  ] as const;
  const polyChoice = pick(polyCiphers, rand);

  const normalizeRussianForClassic = (t: string) =>
    t.toUpperCase().replaceAll('Ё', 'Е').replace(/[^А-Я ]/g, ' ').replace(/\s+/g, ' ').trim();

  const encodeClassic2Step = (plain: string): string => {
    const clean = normalizeRussianForClassic(plain);
    if (classicalVariant === 0) {
      // Russian Morse merges Ё->Е, so use ru32 for lossless Morse+Caesar round-trip.
      return runCipher('morse', runCipher('caesar', clean, 'encode', { shift: String(caesarShift), alpha: 'ru32' }), 'encode', { lang: 'ru' });
    }
    if (classicalVariant === 1) {
      return runCipher('polybius', runCipher('atbash', clean, 'encode', { alpha: 'ru33' }), 'encode', { alpha: 'ru33', key: '' });
    }
    return runCipher('a1z26', runCipher('atbash', clean, 'encode', { alpha: 'ru33' }), 'encode', { alpha: 'ru33', sep: '-' });
  };

  // Pick 4 distinct suspects with distinct roles, cards, and extensions
  const people = shuffle(PERSON_POOL, rand).slice(0, 4);
  const cards = uniqueDigits(rand, 4, 3100, 8999).map(String);
  const exts = uniqueDigits(rand, 4, 210, 690).map(String);
  const roleOrder = shuffle(ROLES, rand);
  const slotAssignments: Array<{ alibiType: SuspectRecord['alibiType']; city: CityRecord; isCulprit: boolean }> =
    shuffle(
      [
        { alibiType: 'tz', city: tzCity, isCulprit: false },
        { alibiType: 'far1', city: farCity1, isCulprit: false },
        { alibiType: 'far2', city: farCity2, isCulprit: false },
        { alibiType: 'cover', city: closeCity, isCulprit: true },
      ],
      rand,
    );

  const suspects: SuspectRecord[] = people.map((p, i) => ({
    first: p.first,
    surname: p.surname,
    gender: p.gender,
    role: roleOrder[i].title,
    dept: roleOrder[i].dept,
    card: cards[i],
    ext: exts[i],
    isCulprit: slotAssignments[i].isCulprit,
    alibiType: slotAssignments[i].alibiType,
    city: slotAssignments[i].city,
  }));

  const culprit = suspects.find((s) => s.isCulprit)!;
  const suspectTz = suspects.find((s) => s.alibiType === 'tz')!;
  const suspectFar1 = suspects.find((s) => s.alibiType === 'far1')!;
  const suspectFar2 = suspects.find((s) => s.alibiType === 'far2')!;

  // Deterministic incident timestamp (day 14..26 of November)
  const incDay = 14 + Math.floor(rand() * 12);
  const prevDay = incDay - 1;
  const incMinute = 10 + Math.floor(rand() * 25); // 02:10 .. 02:34 local
  const incLocalMin = 2 * 60 + incMinute;
  const incUtc = formatDayAndTime(incDay, incLocalMin - officeCity.utcOffset * 60);
  const incLocalStr = formatTimeMinutes(incLocalMin);
  const incTzLabel = formatUtcOffset(officeCity.utcOffset);

  // Timezone flight alibi math (100% physically consistent)
  const tzDist = haversineKm(officeCity, tzCity);
  const flightMin = Math.max(70, Math.round((tzDist / 780) * 60 + 35));
  const depOfficeMin = 20 * 60 + 20 + Math.floor(rand() * 35); // prevDay 20:20..20:54 local
  const arrTzMin = depOfficeMin + flightMin + (tzCity.utcOffset - officeCity.utcOffset) * 60;
  const arrTzFmt = formatDayAndTime(prevDay, arrTzMin);
  const dinnerTzMin = arrTzMin + 65;
  const dinnerTzFmt = formatDayAndTime(prevDay, dinnerTzMin);
  const coffeeTzFmt = formatDayAndTime(incDay, 6 * 60 + 15);
  const tzLabel = formatUtcOffset(tzCity.utcOffset);

  // Far alibi 1 (late fuel stop) & far alibi 2 (ATM + hotel check-in)
  const fuelMin = incLocalMin - 18;
  const atmMin = incLocalMin - 85;
  const checkinMin = atmMin + 25;
  const coverDinnerMin = 23 * 60 + 10 + Math.floor(rand() * 20);
  const ticketMin = incLocalMin - 78;

  // Forensic secrets
  const scannerCode = String(1000 + Math.floor(rand() * 8999));
  const vaultPass = `${culprit.surname}-${scannerCode}`;
  const canaryTag = `${culprit.dept}-${culprit.card}`;
  const nodeSuffix = Math.floor(100 + rand() * 899);
  const nodeAddr = `arc${nodeSuffix}.node`;
  const nodeKey = String(1000 + Math.floor(rand() * 8999));
  const archiveCode = `ARC-${1 + Math.floor(rand() * 8)}`;
  const currency = officeCity.region === 'eu' ? 'EUR' : 'USD';

  const cipherCode = runCipher(polyChoice.id, codeWord, 'encode', {
    key: vigenereKey,
    alpha: 'ru33',
  }).toLowerCase();

  // Pick single-byte XOR key guaranteed to appear in xorSingleByteFan top-12
  const pickXorHex = (text: string): string => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const byteVal = 0x21 + Math.floor(rand() * (0x7e - 0x21));
      const keyHex = '0x' + byteVal.toString(16).padStart(2, '0');
      const enc = runCipher('xor', text, 'encode', { key: keyHex, ioFormat: 'hex' });
      if (xorSingleByteFan(enc).some((r) => r.text === text)) return enc;
    }
    return runCipher('xor', text, 'encode', { key: '0x5a', ioFormat: 'hex' });
  };

  const babelPhrase = `сверка принята, шифр ${cipherCode} передан.`;
  const babelAddr = findInBabel(babelPhrase, 'ru', {
    wall: 1 + Math.floor(rand() * 4),
    shelf: 1 + Math.floor(rand() * 5),
    volume: 1 + Math.floor(rand() * 32),
    page: 1 + Math.floor(rand() * 410),
    offset: 120 + Math.floor(rand() * 800),
  });

  const gwMin = incLocalMin + 26;
  const gwUtc = formatDayAndTime(incDay, gwMin - officeCity.utcOffset * 60);
  const ackWithCanary = encodeZeroWidth('Подтверждено без задержки.', canaryTag);

  const briefBody = [
    `${orgName.toUpperCase()} / СЛУЖБА БЕЗОПАСНОСТИ (${officeCity.nameRu.toUpperCase()})`,
    `Дата составления: ${incDay}.11, 06:30 (${incTzLabel})`,
    '',
    `В ${incDay}.11, ${incLocalStr} (${incTzLabel} / ${incUtc.time} UTC) зафиксировано несанкционированное открытие закрытого архива ${archiveCode} и выгрузка калибровочного пакета.`,
    '',
    'Буфер идентификаторов карт на дверном считывателе очищен штатной командой сброса супервизора. Инструкция по сбросу открыта для всех четырёх сотрудников уровня 3.',
    '',
    'Сохранившиеся следы:',
    depth >= 4 ? `— Спул сканера архива: scan.png (${incLocalStr})` : '— Перехваченный блок данных в журнале внешнего шлюза',
    depth >= 6 ? `— Запись исходящей линии АТС архива: pbx_call.wav (${formatTimeMinutes(incLocalMin + 5)})` : null,
    `— Журнал внешнего шлюза: gw_relay.log (${formatTimeMinutes(gwMin)} / ${gwUtc.time} UTC)`,
    depth >= 4 ? '— Аварийный контейнер выгрузки: export_vault' : null,
    '',
    'Список сотрудников с доступом уровня 3:',
    ...suspects.map(
      (s, i) => `${i + 1}. ${s.first} ${s.surname} — ${s.role}, отдел ${s.dept}, карта #${s.card}, доб. ${s.ext}`,
    ),
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const verb = (s: SuspectRecord, m: string, f: string) => (s.gender === 'm' ? m : f);

  const alibiLines: string[] = suspects.map((s) => {
    const header = `${s.first.toUpperCase()} ${s.surname.toUpperCase()} (${s.dept}, #${s.card})`;
    if (s.alibiType === 'tz') {
      return [
        header,
        `«Вечером ${prevDay}.11 ${verb(s, 'вылетел', 'вылетела')} из ${officeCity.nameRu} в ${s.city.nameRu}. Вылет в ${formatTimeMinutes(depOfficeMin)} (${incTzLabel}), посадка в ${arrTzFmt.time} по местному времени (${tzLabel}). ${verb(s, 'Поужинал', 'Поужинала')} в ресторане при отеле около ${dinnerTzFmt.time} (${tzLabel}), утром ${coffeeTzFmt.day}.11 в ${coffeeTzFmt.time} ${verb(s, 'взял', 'взяла')} кофе там же. На месте инцидента меня не было.»`,
      ].join('\n');
    }
    if (s.alibiType === 'far1') {
      return [
        header,
        `«${prevDay}.11 ${verb(s, 'ездил', 'ездила')} в ${s.city.nameRu} по рабочим вопросам. Обратно ${verb(s, 'выехал', 'выехала')} поздно вечером по трассе. Около ${formatTimeMinutes(fuelMin)} (${incTzLabel}) ${verb(s, 'заправлялся', 'заправлялась')} на выезде из ${s.city.nameRu}. В ${officeCity.nameRu} ${verb(s, 'вернулся', 'вернулась')} уже после 03:30.»`,
      ].join('\n');
    }
    if (s.alibiType === 'far2') {
      return [
        header,
        `«Памятка по сбросу дверного считывателя действительно обновлялась для всех четырёх сотрудников уровня 3 на прошлой неделе. Сам${s.gender === 'f' ? 'а' : ''} ${prevDay}.11 вечером ${verb(s, 'уехал', 'уехала')} в ${s.city.nameRu}. Около ${formatTimeMinutes(atmMin)} (${incTzLabel}) ${verb(s, 'снимал', 'снимала')} наличные в банкомате, после чего ${verb(s, 'заселился', 'заселилась')} в гостиницу.»`,
      ].join('\n');
    }
    return [
      header,
      `«${prevDay}.11 ${verb(s, 'ездил', 'ездила')} в ${s.city.nameRu} на встречу с партнёрами. ${verb(s, 'Поужинал', 'Поужинала')} в городе около ${formatTimeMinutes(coverDinnerMin)} (${incTzLabel}), после чего ${verb(s, 'переночевал', 'переночевала')} в гостинице и ${verb(s, 'вернулся', 'вернулась')} в ${officeCity.nameRu} утренним рейсом в 07:00.»`,
    ].join('\n');
  });

  const receiptBody = [
    `--- 1. ${suspectTz.city.nameEn.toUpperCase()} (${tzLabel}) ---`,
    `${pick(HOTEL_NAMES, rand).toUpperCase()} RESTAURANT`,
    `${dinnerTzFmt.day}.11  ${dinnerTzFmt.time} ${tzLabel}   44.20   CARD ****${suspectTz.card}`,
    `${pick(CAFE_NAMES, rand).toUpperCase()} / TERMINAL`,
    `${coffeeTzFmt.day}.11  ${coffeeTzFmt.time} ${tzLabel}    7.80   CARD ****${suspectTz.card}`,
    '',
    `--- 2. ${suspectFar1.city.nameEn.toUpperCase()} (${incTzLabel}) ---`,
    `${pick(FUEL_NAMES, rand).toUpperCase()} / HIGHWAY EXIT`,
    `${incDay}.11  ${formatTimeMinutes(fuelMin)} ${incTzLabel}   36.2 L   64.50 ${currency}   CARD ****${suspectFar1.card}`,
    '',
    `--- 3. ${suspectFar2.city.nameEn.toUpperCase()} (${incTzLabel}) ---`,
    `CENTRAL STATION ATM / ${suspectFar2.city.nameEn.toUpperCase()}`,
    `${incDay}.11  ${formatTimeMinutes(atmMin)} ${incTzLabel}   120.00 ${currency}   CARD ****${suspectFar2.card}`,
    `${pick(HOTEL_NAMES, rand).toUpperCase()} / CHECK-IN`,
    `${incDay}.11  ${formatTimeMinutes(checkinMin)} ${incTzLabel}   148.00 ${currency}   CARD ****${suspectFar2.card}`,
    '',
    `--- 4. ${culprit.city.nameEn.toUpperCase()} (${incTzLabel}) ---`,
    `${pick(CAFE_NAMES, rand).toUpperCase()} / ${culprit.city.nameEn.toUpperCase()}`,
    `${prevDay}.11  ${formatTimeMinutes(coverDinnerMin)} ${incTzLabel}   79.00 ${currency}   CARD ****${culprit.card}`,
    '',
    `--- 5. НАХОДКА В КОРЗИНЕ КОРИДОРА АРХИВА (${officeCity.nameRu.toUpperCase()}) ---`,
    `NIGHT TRANSIT TICKET`,
    `${culprit.city.nameEn.toUpperCase()} -> ${officeCity.nameEn.toUpperCase()}`,
    `${incDay}.11  ${formatTimeMinutes(ticketMin)} ${incTzLabel}   2 KL   29.00 ${currency}`,
    'ОПЛАТА: НАЛИЧНЫЕ (БЕЗ КАРТЫ)',
  ].join('\n');

  const frameAPlain =
    depth === 2
      ? `ШИФР ${polyChoice.label.toUpperCase()} КЛЮЧ ГОРОД ВЕЧЕРНЕГО ЧЕКА`
      : quad
        ? `ВТОРОЙ КОРИДОР ${quad.b1.nameRu} ${quad.b2.nameRu}`
        : `КОРИДОР ${targetCity.nameRu}`;
  const frameAEncoded = encodeClassic2Step(frameAPlain);

  const corr1Plain = quad
    ? `КОРИДОР ПЕРВЫЙ ${quad.a1.nameRu} ${quad.a2.nameRu}`
    : `КОРИДОР ПЕРВЫЙ ${officeCity.nameRu} ${targetCity.nameRu}`;
  const corr1Rail = runCipher('railfence', corr1Plain, 'encode', { rails: '3' });

  const logLines = [
    `[${gwUtc.time} UTC] GW-${officeCity.iata} OUTBOUND SESSION START`,
    depth >= 4
      ? `[${gwUtc.time} UTC] DNS-FRAME HEX: ${pickXorHex(nodeAddr)}`
      : `[${gwUtc.time} UTC] PAYLOAD: ${cipherCode.toUpperCase()}`,
    `[${gwUtc.time} UTC] ACK: ${ackWithCanary}`,
    `[${gwUtc.time} UTC] REF INTERCEPT: radio_rx.log`,
    depth >= 4 ? `[${gwUtc.time} UTC] REF SPOOL: scan.png` : null,
    depth >= 6 ? `[${gwUtc.time} UTC] REF PBX: pbx_call.wav` : null,
    depth >= 4 ? `[${gwUtc.time} UTC] REF VAULT: export_vault` : null,
    `[${gwUtc.time} UTC] SESSION CLOSED`,
  ].filter((line): line is string => line !== null);

  const artifacts: SurfaceArtifact[] = [
    {
      id: 'proc-brief',
      title: 'Сводка',
      subtitle: `${seed} · ${officeCity.nameRu}, ${incTzLabel}`,
      kind: 'note',
      body: briefBody,
    },
    {
      id: 'proc-alibis',
      title: 'Объяснения',
      subtitle: `Показания сотрудников · ${incDay}.11`,
      kind: 'note',
      body: alibiLines.join('\n\n'),
    },
    {
      id: 'proc-receipts',
      title: 'Чеки',
      subtitle: `Квитанции и выписки · ${prevDay}–${incDay}.11`,
      kind: 'receipt',
      mono: true,
      body: receiptBody,
    },
    {
      id: 'proc-ciphergram',
      title: 'Шифрограмма',
      subtitle: `Радиоперехват · ${formatTimeMinutes(incLocalMin + 18)}`,
      kind: 'log',
      mono: true,
      body: [
        `[${gwUtc.time} UTC] RX-INTERCEPT`,
        `[${gwUtc.time} UTC] FRAME-A: ${frameAEncoded}`,
        depth === 2 ? `[${gwUtc.time} UTC] PAYLOAD: ${cipherCode.toUpperCase()}` : null,
        `[${gwUtc.time} UTC] EOF`,
      ]
        .filter((l): l is string => l !== null)
        .join('\n'),
    },
    {
      id: 'proc-log',
      title: 'Шлюз',
      subtitle: `GW-${officeCity.iata} · ${formatTimeMinutes(gwMin)}`,
      kind: 'log',
      mono: true,
      body: logLines.join('\n'),
    },
  ];

  const sealedNodes: SealedNode[] = [];

  if (depth >= 4) {
    artifacts.push({
      id: 'proc-policy',
      title: 'Регламент',
      subtitle: 'Памятка службы безопасности',
      kind: 'excerpt',
      body: [
        '1. Невидимые метки шлюза (canary watermark).',
        'Исходящий шлюз незаметно встраивает невидимый маркер формата <отдел>-<номер карты> в текстовую строку подтверждения доставки ACK.',
        '',
        '2. Аварийный контейнер export_vault.',
        'Любая ночная выгрузка за пределами рабочего окна автоматически запечатывается в контейнер export_vault. Пароль формируется по шаблону <фамилия>-<4-значный суточный код сканера> (пример формата: Иванов-0000). Суточный код сканера наносится микропечатью на лист ночного сканирования (scan.png).',
        '',
        '3. Протокол калибровочной передачи.',
        'Координация передач выполняется через пересечение двух действующих логистических коридоров на карте без прямого упоминания города назначения. Контрольные подтверждения регистрируются в детерминированном Вавилонском индексе.',
      ].join('\n'),
    });

    // Dark scanner sheet with spotless LSB plane & numeric 4-digit token
    const w = 320;
    const h = 120;
    const rgba = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const inBand = y >= 44 && y <= 88 && x >= 16 && x < w - 16;
        const isBorder = x === 4 || x === w - 5 || y === 4 || y === h - 5;
        const isGrid = !inBand && (x % 32 === 0 || y % 24 === 0);
        let v = inBand ? 8 : isBorder ? 44 : isGrid ? 24 : 16;
        const noise = Math.floor(rand() * 3) * 2;
        v = Math.min(254, v + noise);
        rgba[i] = v & 0xfe;
        rgba[i + 1] = v & 0xfe;
        rgba[i + 2] = Math.min(254, v + 2) & 0xfe;
        rgba[i + 3] = 255;
      }
    }
    drawBitmapText(rgba, w, h, `${archiveCode} ${incLocalStr}`, 18, 16, 2, 'all', 26);
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] &= 0xfe;
      rgba[i + 1] &= 0xfe;
      rgba[i + 2] &= 0xfe;
    }
    drawBitmapText(rgba, w, h, scannerCode, 114, 52, 4, 'lsb-r', 255);

    const tailStr = runCipher(
      'reverse',
      runCipher('base32', babelAddr.hex, 'encode', {}),
      'encode',
      { mode: 'chars' },
    );
    const textChunks: Record<string, string> = {
      Scanner: `${orgName.replace(/\s+/g, '-')}-${archiveCode}`,
      Captured: `2026-11-${String(incDay).padStart(2, '0')}T${incUtc.time}:00Z`,
    };
    if (depth === 4) {
      textChunks['Gateway-Auth'] = nodeKey;
    }

    const pngBytes = buildPng({
      width: w,
      height: h,
      rgba,
      textChunks,
      trailingBytes: new TextEncoder().encode(tailStr),
    });

    artifacts.push({
      id: 'proc-img',
      title: 'scan.png',
      subtitle: 'PNG',
      kind: 'image',
      mimeType: 'image/png',
      fileName: 'scan.png',
      body: `Спул ночного сканера архива ${archiveCode} (${incLocalStr}). Доступен в лаборатории снимков.`,
      binaryBase64: bytesToBase64(pngBytes),
    });

    const lockHash = await hashAnswer(vaultPass, seededBytes(rand, 16), iterations);
    const sealedContent = await encryptPayload(
      JSON.stringify({
        title: `Черновик маршрута (${culprit.surname})`,
        kind: 'note',
        body: [
          `ЧЕРНОВИК ПЕРЕДАЧИ / ${incDay}.11`,
          '',
          'КОРИДОР 1 (ПЕРЕСТАВЛЕН):',
          corr1Rail,
          '',
          'КОРИДОР 2 передан отдельным перехватом (вкладка «Шифрограмма»).',
          'Ключ финального шифра в Индексе — город из моего вечернего чека.',
        ].join('\n'),
      }),
      vaultPass,
      iterations,
      seededBytes(rand, 16),
      seededBytes(rand, 12),
    );

    artifacts.push({
      id: 'proc-vault',
      title: 'export_vault',
      subtitle: 'AES-256-GCM',
      kind: 'locked',
      body: 'Зашифрованный аварийный контейнер выгрузки.',
      lockHash,
      sealedContent,
    });

    const slotText =
      depth >= 6
        ? 'Координата слота (стена*полка*том*страница) набрана тоном на линии pbx_call.wav.'
        : `Координата слота (стена/полка/том/страница): ${babelAddr.wall}/${babelAddr.shelf}/${babelAddr.volume}/${babelAddr.page}`;

    const nodeResponse = [
      'РЕТРАНСЛЯТОР ПОДТВЕРЖДЁН.',
      'СТАТУС: ПАКЕТ ЗАРЕГИСТРИРОВАН',
      '',
      'Координата Вавилонского индекса (RU) сохранена в хвосте scan.png.',
      slotText,
      `Маркер на странице: «сверка». Шифр слова: ${polyChoice.label} (RU 33).`,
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
    const wavBytes = synthesizeMixedForensicWav(dtmf, `AUTH ${nodeKey}`, hashSeed(seed));
    artifacts.push({
      id: 'proc-wav',
      title: 'pbx_call.wav',
      subtitle: 'WAV',
      kind: 'audio',
      mimeType: 'audio/wav',
      fileName: 'pbx_call.wav',
      body: `Запись исходящей линии АТС архива (${formatTimeMinutes(incLocalMin + 5)}). Доступна в аудио-лаборатории.`,
      binaryBase64: bytesToBase64(wavBytes),
    });
  }

  const fields =
    depth === 2
      ? [
          { id: 'f1', label: 'Источник утечки (фамилия)', placeholder: 'Только фамилия' },
          { id: 'f2', label: 'Кодовое слово', placeholder: 'Слово' },
        ]
      : [
          { id: 'f1', label: 'Источник утечки (фамилия)', placeholder: 'Только фамилия' },
          { id: 'f2', label: 'Город передачи', placeholder: 'Город' },
          { id: 'f3', label: 'Кодовое слово', placeholder: 'Слово' },
        ];

  const tuple = depth === 2 ? [culprit.surname, codeWord] : [culprit.surname, targetCity.nameRu, codeWord];
  const epilogue = [
    'ПРОТОКОЛ ПРИНЯТ.',
    '',
    `Дело по сиду ${seed} (глубина ${depth}) сведено:`,
    `— Источник утечки подтверждён по несоответствию алиби и водяному знаку шлюза (${canaryTag}).`,
    depth >= 4 ? `— Пересечение коридоров выводит на ${targetCity.nameRu}.` : null,
    `— Кодовое слово расшифровано (${polyChoice.label}, ключ ${vigenereKey}).`,
    '',
    'Задайте новый сид для следующей генерации.',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const tupleHash = await hashVerdictTuple(tuple, seededBytes(rand, 16), iterations);
  const sealedEpilogue = await encryptPayload(
    epilogue,
    verdictPassphrase(tuple),
    iterations,
    seededBytes(rand, 16),
    seededBytes(rand, 12),
  );

  // Build sealed interactive confrontations for all 4 suspects
  const confIter = Math.min(iterations, 5000);
  const builtSuspects: SuspectDossier[] = [];
  for (const s of suspects) {
    let summary = '';
    let specs: Array<{ id: string; keywords: string[]; topic: string; reply: string }> = [];
    if (s.alibiType === 'tz') {
      summary = `Вылет в ${s.city.nameRu} в ${formatTimeMinutes(depOfficeMin)} (${incTzLabel}), посадка в ${arrTzFmt.time} (${tzLabel}).`;
      specs = [
        {
          id: `${s.card}-tz`,
          keywords: [s.city.nameRu.toLowerCase(), 'рейс', 'время', 'перелет', 'utc'],
          topic: 'Разница поясов',
          reply: `${officeCity.nameRu} — ${incTzLabel}, ${s.city.nameRu} — ${tzLabel}. Реальная длительность перелёта — ${Math.floor(flightMin / 60)}ч ${String(flightMin % 60).padStart(2, '0')}м. Чеки отеля и утреннего кофе подтверждают моё присутствие там.`,
        },
        {
          id: `${s.card}-reset`,
          keywords: ['считыватель', 'сброс', 'буфер', 'карта'],
          topic: 'Доступ к считывателю',
          reply: `Общая памятка открыта для всех четырёх сотрудников уровня 3. Меня в момент выгрузки (${incLocalStr}) вообще не было в ${officeCity.nameRu}.`,
        },
      ];
    } else if (s.alibiType === 'far1') {
      summary = `Возвращал${s.gender === 'f' ? 'ась' : 'ся'} из ${s.city.nameRu}, заправка в ${formatTimeMinutes(fuelMin)} (${incTzLabel}).`;
      specs = [
        {
          id: `${s.card}-fuel`,
          keywords: [s.city.nameRu.toLowerCase(), 'заправка', 'азс', formatTimeMinutes(fuelMin)],
          topic: 'Чек АЗС',
          reply: `От ${s.city.nameRu} до ${officeCity.nameRu} около ${Math.round(haversineKm(s.city, officeCity))} км. Чек пробит в ${formatTimeMinutes(fuelMin)} — до ${incLocalStr} доехать физически невозможно.`,
        },
        {
          id: `${s.card}-gw`,
          keywords: ['шлюз', 'метка', 'ack', 'dns'],
          topic: 'След шлюза',
          reply: 'Внешний шлюз автоматически вшивает невидимую метку отдела и номера карты в строку подтверждения ACK.',
        },
      ];
    } else if (s.alibiType === 'far2') {
      summary = `Был${s.gender === 'f' ? 'а' : ''} в ${s.city.nameRu}: банкомат в ${formatTimeMinutes(atmMin)}, заселение в ${formatTimeMinutes(checkinMin)}.`;
      specs = [
        {
          id: `${s.card}-reset`,
          keywords: ['считыватель', 'сброс', 'буфер', 'памятка'],
          topic: 'Памятка сброса',
          reply: `Да, я обновлял${s.gender === 'f' ? 'а' : ''} инструкцию для всех четырёх сотрудников уровня 3. Кстати, именно из отдела ${culprit.dept} на прошлой неделе спрашивали про очистку буфера.`,
        },
        {
          id: `${s.card}-stay`,
          keywords: [s.city.nameRu.toLowerCase(), 'банкомат', 'отель', formatTimeMinutes(atmMin)],
          topic: 'Подтверждение поездки',
          reply: `Дистанция около ${Math.round(haversineKm(s.city, officeCity))} км. Банкомат в ${formatTimeMinutes(atmMin)} и регистрация в гостинице в ${formatTimeMinutes(checkinMin)} полностью исключают моё участие.`,
        },
      ];
    } else {
      summary = `Ужин в ${s.city.nameRu} около ${formatTimeMinutes(coverDinnerMin)} (${incTzLabel}), якобы ночёвка в гостинице и возвращение в 07:00.`;
      specs = [
        {
          id: `${s.card}-ticket`,
          keywords: ['билет', 'наличные', formatTimeMinutes(ticketMin), 'ночной', 'поезд'],
          topic: 'Ночной билет за наличные',
          reply: `Ладно, я возвращал${s.gender === 'f' ? 'ась' : 'ся'} ночью! Но без следа моей учётки в шлюзе вы ничего не докажете.`,
        },
        {
          id: `${s.card}-hotel`,
          keywords: ['отель', 'гостиница', 'чек', s.city.nameRu.toLowerCase(), 'ужин'],
          topic: 'Отсутствие гостиницы',
          reply: 'Квитанция из гостиницы... не сохранилась. Оплачивал' + (s.gender === 'f' ? 'а' : '') + ' не картой. Хватит задавать вопросы про этот вечер!',
        },
      ];
    }
    builtSuspects.push({
      id: `s-${s.card}`,
      fullName: `${s.first} ${s.surname}`,
      surname: s.surname,
      role: s.role,
      department: s.dept,
      cardNumber: s.card,
      phoneExt: s.ext,
      claimedCity: s.city.nameRu,
      statementSummary: summary,
      confrontations: await sealProceduralConfrontations(specs, rand, confIter),
    });
  }

  return {
    id: `proc-${seed}-v4-d${depth}`,
    title: `Архив: ${seed}`,
    seed,
    summary: `Процедурное дело (глубина ${depth}, ${officeCity.nameRu}). Все материалы, карточки фигурантов и протокол доступны сразу.`,
    artifacts,
    suspects: builtSuspects,
    sealedNodes,
    verdict: {
      fields,
      tupleHash,
      sealedEpilogue,
    },
  };
}
