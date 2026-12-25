const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

// Precomputed CRC32 table (IEEE 802.3)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function writeU32BE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = (val >>> 24) & 0xff;
  buf[offset + 1] = (val >>> 16) & 0xff;
  buf[offset + 2] = (val >>> 8) & 0xff;
  buf[offset + 3] = val & 0xff;
}

function readU32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) >>> 0) +
    (buf[offset + 1] << 16) +
    (buf[offset + 2] << 8) +
    buf[offset + 3]
  ) >>> 0;
}

function zlibStore(data: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(data.length / maxBlock));
  const out = new Uint8Array(2 + numBlocks * 5 + data.length + 4);
  out[0] = 0x78; // CMF
  out[1] = 0x01; // FLG (check bits OK)
  let pos = 2;
  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const len = Math.min(maxBlock, data.length - offset);
    const isFinal = b === numBlocks - 1 ? 1 : 0;
    out[pos++] = isFinal;
    out[pos++] = len & 0xff;
    out[pos++] = (len >>> 8) & 0xff;
    const nlen = (~len) & 0xffff;
    out[pos++] = nlen & 0xff;
    out[pos++] = (nlen >>> 8) & 0xff;
    out.set(data.subarray(offset, offset + len), pos);
    pos += len;
    offset += len;
  }
  writeU32BE(out, pos, adler32(data));
  return out;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const out = new Uint8Array(12 + data.length);
  writeU32BE(out, 0, data.length);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const crcInput = out.subarray(4, 8 + data.length);
  writeU32BE(out, 8 + data.length, crc32(crcInput));
  return out;
}

export interface PngBuildOptions {
  width: number;
  height: number;
  rgba: Uint8Array; // length = width * height * 4
  textChunks?: Record<string, string>;
  trailingBytes?: Uint8Array;
}

export function buildPng(opts: PngBuildOptions): Uint8Array {
  const { width, height, rgba, textChunks, trailingBytes } = opts;
  const enc = new TextEncoder();

  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, width);
  writeU32BE(ihdr, 4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const scanlines = new Uint8Array(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    scanlines[rowStart] = 0; // filter type None
    scanlines.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }
  const idat = zlibStore(scanlines);

  const parts: Uint8Array[] = [PNG_SIGNATURE, makeChunk('IHDR', ihdr)];

  if (textChunks) {
    for (const [k, v] of Object.entries(textChunks)) {
      const kb = enc.encode(k.slice(0, 79));
      const vb = enc.encode(v);
      const data = new Uint8Array(kb.length + 1 + vb.length);
      data.set(kb, 0);
      data[kb.length] = 0;
      data.set(vb, kb.length + 1);
      parts.push(makeChunk('tEXt', data));
    }
  }

  parts.push(makeChunk('IDAT', idat));
  parts.push(makeChunk('IEND', new Uint8Array(0)));
  if (trailingBytes && trailingBytes.length > 0) {
    parts.push(trailingBytes);
  }

  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export interface PngChunkInfo {
  type: string;
  length: number;
  offset: number;
  crcValid: boolean;
  textKey?: string;
  textValue?: string;
}

export interface PngInspection {
  isValidPng: boolean;
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  chunks: PngChunkInfo[];
  textMeta: Record<string, string>;
  trailingBytes: Uint8Array;
  trailingText: string;
  strings: string[];
}

export function inspectPng(bytes: Uint8Array): PngInspection {
  const dec = new TextDecoder('utf-8', { fatal: false });
  const empty: PngInspection = {
    isValidPng: false,
    width: 0,
    height: 0,
    bitDepth: 0,
    colorType: 0,
    chunks: [],
    textMeta: {},
    trailingBytes: new Uint8Array(0),
    trailingText: '',
    strings: [],
  };
  if (bytes.length < 8) return empty;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return empty;
  }

  const chunks: PngChunkInfo[] = [];
  const textMeta: Record<string, string> = {};
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let pos = 8;
  let endPos = bytes.length;

  while (pos + 12 <= bytes.length) {
    const length = readU32BE(bytes, pos);
    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7],
    );
    const dataStart = pos + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) break;

    const storedCrc = readU32BE(bytes, dataEnd);
    const calcCrc = crc32(bytes.subarray(pos + 4, dataEnd));
    const chunkData = bytes.subarray(dataStart, dataEnd);

    const info: PngChunkInfo = {
      type,
      length,
      offset: pos,
      crcValid: storedCrc === calcCrc,
    };

    if (type === 'IHDR' && length >= 13) {
      width = readU32BE(chunkData, 0);
      height = readU32BE(chunkData, 4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
    } else if (type === 'tEXt') {
      const nul = chunkData.indexOf(0);
      if (nul !== -1) {
        const key = dec.decode(chunkData.subarray(0, nul));
        const val = dec.decode(chunkData.subarray(nul + 1));
        info.textKey = key;
        info.textValue = val;
        textMeta[key] = val;
      }
    } else if (type === 'iTXt') {
      const nul = chunkData.indexOf(0);
      if (nul !== -1) {
        const key = dec.decode(chunkData.subarray(0, nul));
        let p = nul + 3; // skip comp flag & method
        const langEnd = chunkData.indexOf(0, p);
        if (langEnd !== -1) p = langEnd + 1;
        const transEnd = chunkData.indexOf(0, p);
        if (transEnd !== -1) p = transEnd + 1;
        const val = dec.decode(chunkData.subarray(p));
        info.textKey = key;
        info.textValue = val;
        textMeta[key] = val;
      }
    }

    chunks.push(info);
    pos = dataEnd + 4;
    if (type === 'IEND') {
      endPos = pos;
      break;
    }
  }

  const trailingBytes = endPos < bytes.length ? bytes.subarray(endPos) : new Uint8Array(0);
  const trailingText = trailingBytes.length > 0 ? dec.decode(trailingBytes) : '';

  // Printable strings from text metadata + trailing bytes + fallback ascii scan
  const strings: string[] = [];
  for (const [k, v] of Object.entries(textMeta)) {
    strings.push(`${k}: ${v}`);
  }
  if (trailingText.trim()) {
    strings.push(trailingText.trim());
  }

  return {
    isValidPng: true,
    width,
    height,
    bitDepth,
    colorType,
    chunks,
    textMeta,
    trailingBytes,
    trailingText,
    strings,
  };
}

/**
 * 5x7 crisp bitmap font for ASCII + Cyrillic uppercase/digits/symbols
 * Shared between PNG channel engraving and WAV spectrogram rendering.
 */
export const BITMAP_FONT_5X7: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '#.#.#', '#.#.#', '##..#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['#..#.', '#..#.', '#..#.', '#####', '...#.', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '..##.', '..##.'],
  ':': ['.....', '..##.', '..##.', '.....', '..##.', '..##.', '.....'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  // Cyrillic uppercase
  'А': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'Б': ['#####', '#....', '####.', '#...#', '#...#', '#...#', '####.'],
  'В': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  'Г': ['#####', '#....', '#....', '#....', '#....', '#....', '#....'],
  'Д': ['.###.', '.#.#.', '.#.#.', '.#.#.', '.#.#.', '#####', '#...#'],
  'Е': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  'Ж': ['#.#.#', '#.#.#', '.###.', '.###.', '.###.', '#.#.#', '#.#.#'],
  'З': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  'И': ['#...#', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '#...#'],
  'Й': ['.#.#.', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '#...#'],
  'К': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  'Л': ['.####', '.#..#', '.#..#', '.#..#', '.#..#', '#...#', '#...#'],
  'М': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  'Н': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'О': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'П': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
  'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  'С': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  'Т': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  'У': ['#...#', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  'Ф': ['.###.', '#.#.#', '#.#.#', '#.#.#', '.###.', '..#..', '..#..'],
  'Х': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  'Ц': ['#..#.', '#..#.', '#..#.', '#..#.', '#..#.', '#####', '....#'],
  'Ч': ['#...#', '#...#', '#...#', '.####', '....#', '....#', '....#'],
  'Ш': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####'],
  'Щ': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####', '....#'],
  'Ъ': ['##...', '.#...', '.###.', '.#..#', '.#..#', '.#..#', '.###.'],
  'Ы': ['#...#', '#...#', '###.#', '#.#.#', '#.#.#', '#.#.#', '###.#'],
  'Ь': ['#....', '#....', '####.', '#...#', '#...#', '#...#', '####.'],
  'Э': ['.###.', '#...#', '....#', '..###', '....#', '#...#', '.###.'],
  'Ю': ['#..##', '#.#.#', '###.#', '#.#.#', '#.#.#', '#.#.#', '#..##'],
  'Я': ['.####', '#...#', '#...#', '.####', '..#.#', '.#..#', '#...#'],
};

export function drawBitmapText(
  rgba: Uint8Array,
  width: number,
  height: number,
  text: string,
  startX: number,
  startY: number,
  scale: number,
  channel: 'r' | 'g' | 'b' | 'all' | 'lsb-r' | 'lsb-b',
  intensity: number,
): void {
  const up = text.toUpperCase().replaceAll('Ё', 'Е');
  let cursorX = startX;
  for (const ch of up) {
    const glyph = BITMAP_FONT_5X7[ch] ?? BITMAP_FONT_5X7[' '];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] !== '#') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = cursorX + gx * scale + sx;
            const py = startY + gy * scale + sy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const off = (py * width + px) * 4;
            if (channel === 'lsb-r') {
              rgba[off] = (rgba[off] & 0xfe) | 1;
            } else if (channel === 'lsb-b') {
              rgba[off + 2] = (rgba[off + 2] & 0xfe) | 1;
            } else if (channel === 'r') {
              rgba[off] = Math.min(255, rgba[off] + intensity);
            } else if (channel === 'g') {
              rgba[off + 1] = Math.min(255, rgba[off + 1] + intensity);
            } else if (channel === 'b') {
              rgba[off + 2] = Math.min(255, rgba[off + 2] + intensity);
            } else {
              rgba[off] = Math.min(255, rgba[off] + intensity);
              rgba[off + 1] = Math.min(255, rgba[off + 1] + intensity);
              rgba[off + 2] = Math.min(255, rgba[off + 2] + intensity);
            }
          }
        }
      }
    }
    cursorX += 6 * scale;
  }
}

/**
 * Raw pixel decoder for our own uncompressed-IDAT (zlib store) PNGs so Node tests
 * can inspect LSB & channel planes without a DOM canvas.
 */
export function decodeStoredPngRgba(bytes: Uint8Array): { width: number; height: number; rgba: Uint8Array } | null {
  const info = inspectPng(bytes);
  if (!info.isValidPng) return null;
  let pos = 8;
  const idatParts: Uint8Array[] = [];
  while (pos + 12 <= bytes.length) {
    const length = readU32BE(bytes, pos);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    if (type === 'IDAT') {
      idatParts.push(bytes.subarray(pos + 8, pos + 8 + length));
    }
    pos += 12 + length;
    if (type === 'IEND') break;
  }
  const totalLen = idatParts.reduce((a, p) => a + p.length, 0);
  const z = new Uint8Array(totalLen);
  let off = 0;
  for (const p of idatParts) {
    z.set(p, off);
    off += p.length;
  }
  // Parse zlib stored blocks
  const outParts: Uint8Array[] = [];
  let zp = 2;
  while (zp + 5 <= z.length - 4) {
    const bfinal = z[zp] & 1;
    const len = z[zp + 1] | (z[zp + 2] << 8);
    zp += 5;
    outParts.push(z.subarray(zp, zp + len));
    zp += len;
    if (bfinal) break;
  }
  const rawLen = outParts.reduce((a, p) => a + p.length, 0);
  const raw = new Uint8Array(rawLen);
  let ro = 0;
  for (const p of outParts) {
    raw.set(p, ro);
    ro += p.length;
  }
  const rgba = new Uint8Array(info.width * info.height * 4);
  for (let y = 0; y < info.height; y++) {
    const srcStart = y * (1 + info.width * 4) + 1;
    rgba.set(raw.subarray(srcStart, srcStart + info.width * 4), y * info.width * 4);
  }
  return { width: info.width, height: info.height, rgba };
}
