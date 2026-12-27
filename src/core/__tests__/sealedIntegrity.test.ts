import { describe, expect, it } from 'vitest';
import type { InvestigationCase } from '../caseTypes';
import { FLAGSHIP_CASE_01 } from '../../data/cases/flagship01.sealed';
import { FLAGSHIP_CASE_02 } from '../../data/cases/flagship02.sealed';
import { base64ToBytes } from '../cryptoSeal';
import { inspectPng } from '../stego/imagePng';

function assertSealedCase(bundle: InvestigationCase) {
  expect(bundle.artifacts.length).toBeGreaterThanOrEqual(9);
  expect(bundle.artifacts.some((a) => a.title === 'Шифрограмма' && a.kind === 'log')).toBe(true);
  expect(bundle.suspects?.length).toBe(4);
  for (const s of bundle.suspects ?? []) {
    expect(s.confrontations.length).toBeGreaterThanOrEqual(2);
    for (const conf of s.confrontations) {
      expect(conf.triggers.length).toBeGreaterThanOrEqual(1);
      for (const t of conf.triggers) {
        expect(t.hash.hash.length).toBeGreaterThan(20);
        expect(t.sealedReply.ct.length).toBeGreaterThan(20);
      }
    }
  }

  expect(bundle.sealedNodes.length).toBeGreaterThanOrEqual(1);
  expect(bundle.verdict.fields.length).toBe(3);
  expect(bundle.verdict.tupleHash.iterations).toBeGreaterThanOrEqual(100_000);
  expect(bundle.verdict.sealedEpilogue.ct.length).toBeGreaterThan(20);

  const receipt = bundle.artifacts.find((a) => a.kind === 'receipt');
  expect(receipt?.body).toBeTruthy();
  expect(receipt!.body!).not.toContain('====');
  expect(receipt!.body!).not.toContain('[NODE]');
  expect(receipt!.body!).not.toContain('[KEY-BLOCK]');
  expect(receipt!.body!).not.toContain('ДУГА:');

  for (const art of bundle.artifacts) {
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
}

describe('sealed case structural integrity', () => {
  it('loads flagship 01 with valid artifacts, suspects, and sealed envelopes', () => {
    assertSealedCase(FLAGSHIP_CASE_01);
  });

  it('loads flagship 02 with valid artifacts, suspects, and sealed envelopes', () => {
    assertSealedCase(FLAGSHIP_CASE_02);
  });
});
