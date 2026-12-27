import { describe, expect, it } from 'vitest';
import { generateProceduralCase } from '../proceduralCase';
import { inspectPng } from '../stego/imagePng';
import { base64ToBytes } from '../cryptoSeal';

describe('procedural seeded case generator', () => {
  it('generates deterministic cases across depths 2, 4, and 6', async () => {
    const a = await generateProceduralCase('TEST-SEED-1', 6, { iterations: 1000 });
    const b = await generateProceduralCase('TEST-SEED-1', 6, { iterations: 1000 });
    expect(a.verdict.tupleHash.hash).toBe(b.verdict.tupleHash.hash);
    expect(a.artifacts.length).toBe(b.artifacts.length);
    expect(a.artifacts.length).toBeGreaterThanOrEqual(9);
    expect(a.artifacts.some((x) => x.title === 'Шифрограмма')).toBe(true);
    expect(a.suspects?.length).toBe(4);
    expect(a.suspects?.every((s) => s.confrontations.length >= 2)).toBe(true);
    expect(a.sealedNodes.length).toBe(1);

    const receipt6 = a.artifacts.find((x) => x.kind === 'receipt');
    expect(receipt6?.body).toBeTruthy();
    expect(receipt6!.body!).not.toContain('====');
    expect(receipt6!.body!).not.toContain('[NODE]');
    expect(receipt6!.body!).not.toContain('[KEY-BLOCK]');

    const pngArt = a.artifacts.find((x) => x.kind === 'image');
    expect(pngArt?.binaryBase64).toBeTruthy();
    const info = inspectPng(base64ToBytes(pngArt!.binaryBase64!));
    expect(info.isValidPng).toBe(true);
    expect(info.trailingBytes.length).toBeGreaterThan(0);

    const wavArt = a.artifacts.find((x) => x.kind === 'audio');
    expect(wavArt?.binaryBase64).toBeTruthy();
    const wb = base64ToBytes(wavArt!.binaryBase64!);
    expect(String.fromCharCode(wb[0], wb[1], wb[2], wb[3])).toBe('RIFF');

    const d4 = await generateProceduralCase('TEST-SEED-4', 4, { iterations: 1000 });
    expect(d4.artifacts.length).toBeGreaterThanOrEqual(8);
    expect(d4.verdict.fields.length).toBe(3);
    expect(d4.sealedNodes.length).toBe(1);

    const d2 = await generateProceduralCase('TEST-SEED-2', 2, { iterations: 1000 });
    expect(d2.artifacts.length).toBeGreaterThanOrEqual(5);
    expect(d2.verdict.fields.length).toBe(2);
    expect(d2.sealedNodes.length).toBe(0);
  });

  it('produces distinct hashes for distinct seeds', async () => {
    const a = await generateProceduralCase('ALPHA-1', 4, { iterations: 1000 });
    const b = await generateProceduralCase('BETA-2', 4, { iterations: 1000 });
    expect(a.verdict.tupleHash.hash).not.toBe(b.verdict.tupleHash.hash);
  });
});
