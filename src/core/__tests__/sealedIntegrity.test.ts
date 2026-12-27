import { describe, expect, it } from 'vitest';
import { FLAGSHIP_CASE_01 } from '../../data/cases/flagship01.sealed';
import { base64ToBytes } from '../cryptoSeal';
import { inspectPng } from '../stego/imagePng';

describe('sealed case structural integrity', () => {
  it('loads flagship bundle with valid artifacts and sealed envelopes', () => {
    expect(FLAGSHIP_CASE_01.artifacts.length).toBeGreaterThanOrEqual(7);
    expect(FLAGSHIP_CASE_01.sealedNodes.length).toBeGreaterThanOrEqual(1);
    expect(FLAGSHIP_CASE_01.verdict.fields.length).toBe(3);
    expect(FLAGSHIP_CASE_01.verdict.tupleHash.iterations).toBeGreaterThanOrEqual(100_000);
    expect(FLAGSHIP_CASE_01.verdict.sealedEpilogue.ct.length).toBeGreaterThan(20);

    const receipt = FLAGSHIP_CASE_01.artifacts.find((a) => a.kind === 'receipt');
    expect(receipt?.body).toBeTruthy();
    expect(receipt!.body!).not.toContain('====');
    expect(receipt!.body!).not.toContain('[NODE]');
    expect(receipt!.body!).not.toContain('[KEY-BLOCK]');
    expect(receipt!.body!).not.toContain('ДУГА:');

    for (const art of FLAGSHIP_CASE_01.artifacts) {
      if (art.kind === 'image') {
        expect(art.binaryBase64).toBeTruthy();
        const bytes = base64ToBytes(art.binaryBase64!);
        const info = inspectPng(bytes);
        expect(info.isValidPng).toBe(true);
        expect(info.chunks.every((c) => c.crcValid)).toBe(true);
      }
      if (art.kind === 'audio') {
        expect(art.binaryBase64).toBeTruthy();
        const bytes = base64ToBytes(art.binaryBase64!);
        const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
        const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
        expect(riff).toBe('RIFF');
        expect(wave).toBe('WAVE');
      }
      if (art.kind === 'locked') {
        expect(art.lockHash?.hash.length).toBeGreaterThan(20);
        expect(art.sealedContent?.ct.length).toBeGreaterThan(20);
      }
    }
  });
});
