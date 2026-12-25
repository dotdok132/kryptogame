const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const PBKDF2_ITERATIONS = 120_000;

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:]+$/g, '')
    .trim();
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  return subtle;
}

export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export function toHex(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, '0');
  }
  return s;
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await getSubtle().digest('SHA-256', toArrayBuffer(encoder.encode(text)));
  return toHex(new Uint8Array(buf));
}

export interface SealedHash {
  salt: string;
  hash: string;
  iterations: number;
}

export interface SealedPayload {
  salt: string;
  iv: string;
  ct: string;
  iterations: number;
}

export async function hashAnswer(
  answer: string,
  saltBytes: Uint8Array = randomBytes(16),
  iterations = PBKDF2_ITERATIONS,
): Promise<SealedHash> {
  const subtle = getSubtle();
  const normalized = normalizeAnswer(answer);
  const baseKey = await subtle.importKey(
    'raw',
    toArrayBuffer(encoder.encode(normalized)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256,
  );
  return {
    salt: bytesToBase64(saltBytes),
    hash: bytesToBase64(new Uint8Array(bits)),
    iterations,
  };
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function verifyAnswerHash(answer: string, sealed: SealedHash): Promise<boolean> {
  const saltBytes = base64ToBytes(sealed.salt);
  const expected = base64ToBytes(sealed.hash);
  const computed = await hashAnswer(answer, saltBytes, sealed.iterations);
  return constantTimeEqual(base64ToBytes(computed.hash), expected);
}

async function deriveAesKey(
  passphrase: string,
  saltBytes: Uint8Array,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const normalized = normalizeAnswer(passphrase);
  const baseKey = await subtle.importKey(
    'raw',
    toArrayBuffer(encoder.encode(normalized)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

export async function encryptPayload(
  plaintext: string,
  passphrase: string,
  iterations = PBKDF2_ITERATIONS,
  saltBytes: Uint8Array = randomBytes(16),
  ivBytes: Uint8Array = randomBytes(12),
): Promise<SealedPayload> {
  const subtle = getSubtle();
  const key = await deriveAesKey(passphrase, saltBytes, iterations, ['encrypt']);
  const ct = await subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(ivBytes) },
    key,
    toArrayBuffer(encoder.encode(plaintext)),
  );
  return {
    salt: bytesToBase64(saltBytes),
    iv: bytesToBase64(ivBytes),
    ct: bytesToBase64(new Uint8Array(ct)),
    iterations,
  };
}

export async function decryptPayload(
  sealed: SealedPayload,
  passphrase: string,
): Promise<string | null> {
  try {
    const subtle = getSubtle();
    const saltBytes = base64ToBytes(sealed.salt);
    const ivBytes = base64ToBytes(sealed.iv);
    const ctBytes = base64ToBytes(sealed.ct);
    const key = await deriveAesKey(passphrase, saltBytes, sealed.iterations, ['decrypt']);
    const pt = await subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(ivBytes) },
      key,
      toArrayBuffer(ctBytes),
    );
    return decoder.decode(pt);
  } catch {
    return null;
  }
}

export async function hashVerdictTuple(
  fields: string[],
  saltBytes: Uint8Array = randomBytes(16),
  iterations = PBKDF2_ITERATIONS,
): Promise<SealedHash> {
  const joined = fields.map(normalizeAnswer).join('\u001f');
  return hashAnswer(joined, saltBytes, iterations);
}

export function verdictPassphrase(fields: string[]): string {
  return fields.map(normalizeAnswer).join('\u001f');
}

export { bytesToBase64, base64ToBytes };
