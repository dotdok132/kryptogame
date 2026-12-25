import { describe, expect, it } from 'vitest';
import { findInBabel, getBabelPage } from '../babel';
import { ALL_CIPHERS, runCipher, runPipeline } from '../ciphers';
import { analyzeText, extractStrings, hexDump } from '../ciphers/analysis';
import { factorize, isPrime, nthPrime } from '../ciphers/stegoAndMath';
import {
  decryptPayload,
  encryptPayload,
  hashAnswer,
  hashVerdictTuple,
  normalizeAnswer,
  verdictPassphrase,
  verifyAnswerHash,
} from '../cryptoSeal';
import { buildPng, decodeStoredPngRgba, drawBitmapText, inspectPng } from '../stego/imagePng';
import {
  computeSpectrogram,
  decodeWavPcm16,
  detectDtmfSequence,
  synthesizeDtmfWav,
  synthesizeMixedForensicWav,
  synthesizeSpectrogramTextWav,
} from '../stego/audioWav';

describe('cryptoSeal', () => {
  it('hashes and verifies answers with normalization', async () => {
    expect(normalizeAnswer('  example.node  ')).toBe('example.node');
    expect(normalizeAnswer('  фраза   тест. ')).toBe('фраза тест');
    const h = await hashAnswer('Ёлка в лесу.', undefined, 10_000);
    expect(await verifyAnswerHash('  елка   в ЛЕСУ ', h)).toBe(true);
    expect(await verifyAnswerHash('сосна в лесу', h)).toBe(false);
  });

  it('encrypts and decrypts AES-256-GCM payloads', async () => {
    const sealed = await encryptPayload('Тестовый блок данных', 'Секрет-42', 10_000);
    expect(sealed.ct).not.toContain('Тестовый');
    expect(await decryptPayload(sealed, '  секрет-42 ')).toBe('Тестовый блок данных');
    expect(await decryptPayload(sealed, 'неверно')).toBeNull();
  });

  it('verifies multi-field tuple hashes and decrypts epilogue', async () => {
    const fields = ['Альфа', 'Бета 2', 'Гамма'];
    const tupleHash = await hashVerdictTuple(fields, undefined, 10_000);
    const epilogue = await encryptPayload('OK', verdictPassphrase(fields), 10_000);
    expect(await verifyAnswerHash(['альфа', 'бета   2', 'гамма'].join('\u001f'), tupleHash)).toBe(true);
    expect(await decryptPayload(epilogue, verdictPassphrase(['альфа', 'бета 2', 'гамма']))).toBe('OK');
  });
});

describe('cipher workbench', () => {
  it('provides at least 38 real ciphers', () => {
    expect(ALL_CIPHERS.length).toBeGreaterThanOrEqual(38);
  });

  it('round-trips key classical, signal, and encoding ciphers', () => {
    const cases: Array<{ id: string; text: string; params: Record<string, string>; expectExact?: boolean }> = [
      { id: 'caesar', text: 'ПРИВЕТ МИР', params: { shift: '7', alpha: 'ru33' } },
      { id: 'rot13', text: 'HELLO WORLD', params: {} },
      { id: 'rot47', text: 'Test-123!', params: {} },
      { id: 'atbash', text: 'ШИФР АТБАШ', params: { alpha: 'ru33' } },
      { id: 'affine', text: 'ПРАГА', params: { a: '5', b: '8', alpha: 'ru33' } },
      { id: 'vigenere', text: 'НОЧНОЙ ПОЕЗД', params: { key: 'КЛЮЧ', alpha: 'ru33' } },
      { id: 'beaufort', text: 'РАДИОСИГНАЛ', params: { key: 'СЕВЕР', alpha: 'ru33' } },
      { id: 'autokey', text: 'ТАЙНИК', params: { key: 'АРХИВ', alpha: 'ru33' } },
      { id: 'polybius', text: 'МОСТ', params: { alpha: 'ru33', key: 'КЛЮЧ' } },
      { id: 'bacon', text: 'SIGNAL', params: { a: 'A', b: 'B', alpha: 'en26' } },
      { id: 'bifid', text: 'CIPHER', params: { alpha: 'en26', key: 'KEY' } },
      { id: 'nihilist', text: 'КОРДОН', params: { alpha: 'ru32', gridKey: '', key: 'ВЕСНА' } },
      { id: 'railfence', text: 'КООРДИНАТЫ НА КАРТЕ', params: { rails: '4' } },
      { id: 'scytale', text: 'ШИФРОГРАММА ТЕСТ', params: { cols: '5' } },
      { id: 'columnar', text: 'ЗАПИСКА НА СТОЛЕ', params: { key: 'ВЕКТОР' } },
      { id: 'reverse', text: 'АБВГД', params: { mode: 'chars' } },
      { id: 'morse', text: 'ПОРТ 14', params: { lang: 'ru' } },
      { id: 'morse', text: 'NODE 42', params: { lang: 'en' } },
      { id: 'tap', text: 'CODE', params: { lang: 'en' } },
      { id: 'a1z26', text: 'ТЕСТ', params: { alpha: 'ru33', sep: '-' } },
      { id: 'base64', text: 'Привет, мир!', params: {} },
      { id: 'base32', text: 'ALPHA-99', params: {} },
      { id: 'base58', text: 'INDEX-01', params: {} },
      { id: 'ascii85', text: 'Hello!', params: {} },
      { id: 'hex', text: 'Байты 123', params: {} },
      { id: 'binary', text: 'OK', params: {} },
      { id: 'octal', text: 'AB', params: {} },
      { id: 'decimal', text: 'Привет', params: {} },
      { id: 'xor', text: 'СЕКРЕТ', params: { key: '0x5A', ioFormat: 'hex' } },
      { id: 'urlencode', text: 'ключ=1&x=да', params: {} },
      { id: 'unicode-escape', text: 'Шифр', params: {} },
      { id: 'layout', text: 'привет', params: { dir: 'ru2en' } },
    ];

    for (const c of cases) {
      const enc = runCipher(c.id, c.text, 'encode', c.params);
      const dec = runCipher(c.id, enc, 'decode', c.params);
      if (c.id === 'layout') {
        expect(runCipher('layout', enc, 'decode', { dir: 'en2ru' })).toBe(c.text);
      } else {
        expect(dec, `cipher ${c.id}`).toBe(c.text);
      }
    }
  });

  it('encodes and decodes zero-width steganography', () => {
    const cover = runCipher('zero-width', 'HIDDEN', 'encode', { cover: 'ПРИВЕТ' });
    expect(cover.length).toBeGreaterThan('ПРИВЕТ'.length);
    expect(runCipher('zero-width', cover, 'decode', {})).toBe('HIDDEN');
  });

  it('decodes multi-line book cipher coordinates cleanly', () => {
    const book = ['Альфа бета гамма', 'Дельта эпсилон дзета'].join('\n');
    expect(runCipher('book-cipher', '1:1:1 2:1:1', 'decode', { reference: book, format: 'lwc' })).toBe('АД');
  });

  it('executes multi-step pipelines', () => {
    const orig = 'СИГНАЛ';
    const step1 = runCipher('caesar', orig, 'encode', { shift: '5', alpha: 'ru33' });
    const step2 = runCipher('base64', step1, 'encode', {});
    const res = runPipeline(step2, [
      { id: '1', cipherId: 'base64', mode: 'decode', enabled: true, params: {} },
      { id: '2', cipherId: 'caesar', mode: 'decode', enabled: true, params: { shift: '5', alpha: 'ru33' } },
    ]);
    expect(res.output).toBe(orig);
  });

  it('computes text analysis, hex dump, strings, and primes', () => {
    const stats = analyzeText('ОЛОВО ОЛОВО ОЛОВО');
    expect(stats.letterCount).toBe(15);
    expect(stats.ioc).toBeGreaterThan(0.1);
    expect(hexDump(new TextEncoder().encode('ABC'))).toContain('41 42 43');
    expect(extractStrings(new TextEncoder().encode('\0\0HELLO\0WORLD\0'))).toEqual(['HELLO', 'WORLD']);
    expect(isPrime(3301)).toBe(true);
    expect(factorize(84)).toEqual([2, 2, 3, 7]);
    expect(nthPrime(10)).toBe(29);
  });
});

describe('Library of Babel bijection', () => {
  it('embeds and recovers phrases in RU, EN, UK, and TOK', () => {
    const samples: Array<{ lang: 'ru' | 'en' | 'uk' | 'tok'; phrase: string }> = [
      { lang: 'ru', phrase: 'ключ северная точка.' },
      { lang: 'en', phrase: 'follow the white line' },
      { lang: 'uk', phrase: 'їжак єднає ґрунт' },
      { lang: 'tok', phrase: 'sona li wawa' },
    ];
    for (const s of samples) {
      const addr = findInBabel(s.phrase, s.lang);
      const page = getBabelPage(addr, s.lang);
      expect(page.length).toBe(3200);
      expect(page).toContain(s.phrase);
      // Different page must not accidentally return the phrase payload
      const other = getBabelPage({ ...addr, page: addr.page === 1 ? 2 : 1 }, s.lang);
      expect(other).not.toContain(s.phrase);
    }
  });
});

describe('PNG steganography & forensics', () => {
  it('builds valid PNG with tEXt metadata, trailing payload, and LSB engraving', () => {
    const width = 120;
    const height = 40;
    const rgba = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = 20;
      rgba[i * 4 + 1] = 20;
      rgba[i * 4 + 2] = 20;
      rgba[i * 4 + 3] = 255;
    }
    drawBitmapText(rgba, width, height, 'OK', 10, 10, 2, 'lsb-r', 255);
    const trailing = new TextEncoder().encode('TAIL-PAYLOAD-77');
    const png = buildPng({
      width,
      height,
      rgba,
      textChunks: { Comment: 'META-DATA-123' },
      trailingBytes: trailing,
    });

    const info = inspectPng(png);
    expect(info.isValidPng).toBe(true);
    expect(info.width).toBe(width);
    expect(info.height).toBe(height);
    expect(info.chunks.every((c) => c.crcValid)).toBe(true);
    expect(info.textMeta.Comment).toBe('META-DATA-123');
    expect(info.trailingText).toBe('TAIL-PAYLOAD-77');

    const decoded = decodeStoredPngRgba(png);
    expect(decoded).not.toBeNull();
    let lsbOnes = 0;
    for (let i = 0; i < width * height; i++) {
      if ((decoded!.rgba[i * 4] & 1) === 1) lsbOnes++;
    }
    expect(lsbOnes).toBeGreaterThan(20);
  });
});

describe('WAV audio synthesis & forensics', () => {
  it('synthesizes and decodes DTMF sequences via Goertzel', () => {
    const wav = synthesizeDtmfWav('591024');
    const { samples, sampleRate } = decodeWavPcm16(wav);
    expect(detectDtmfSequence(samples, sampleRate)).toBe('591024');
  });

  it('synthesizes spectrogram WAV with visible spectral energy', () => {
    const wav = synthesizeSpectrogramTextWav('AB');
    const { samples } = decodeWavPcm16(wav);
    const spec = computeSpectrogram(samples, 512, 128);
    expect(spec.cols.length).toBeGreaterThan(10);
    const mixed = synthesizeMixedForensicWav('1234', 'OK', 55);
    const d = decodeWavPcm16(mixed);
    expect(detectDtmfSequence(d.samples, d.sampleRate)).toBe('1234');
  });
});
