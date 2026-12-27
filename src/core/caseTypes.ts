import type { SealedHash, SealedPayload } from './cryptoSeal';

export type ArtifactKind = 'note' | 'receipt' | 'log' | 'excerpt' | 'image' | 'audio' | 'locked';

export interface SurfaceArtifact {
  id: string;
  title: string;
  kind: ArtifactKind;
  subtitle?: string;
  /** Plaintext body for visible text artifacts */
  body?: string;
  /** Use monospace layout (logs, receipts, cipher blocks) */
  mono?: boolean;
  /** Base64 binary payload for PNG / WAV forensic artifacts */
  binaryBase64?: string;
  mimeType?: string;
  fileName?: string;
  /** For locked documents: PBKDF2 hash of passphrase & AES-256-GCM encrypted JSON {title,body,kind} */
  lockHash?: SealedHash;
  sealedContent?: SealedPayload;
}

export interface SealedNode {
  /** Salted PBKDF2 hash of the normalized node address (e.g. "xxxx.node") */
  addressHash: SealedHash;
  /** AES-256-GCM encrypted response, keyed by "address" or "address key" */
  sealedResponse: SealedPayload;
  /** True if node requires both address and secondary passphrase */
  requiresKey?: boolean;
  /** Optional salted PBKDF2 hash of secondary key */
  keyHash?: SealedHash;
}

export interface SealedConfrontationTrigger {
  hash: SealedHash;
  sealedReply: SealedPayload;
}

export interface SealedConfrontation {
  id: string;
  triggers: SealedConfrontationTrigger[];
}

export interface SuspectDossier {
  id: string;
  fullName: string;
  surname: string;
  role: string;
  department: string;
  cardNumber: string;
  phoneExt: string;
  claimedCity: string;
  statementSummary: string;
  confrontations: SealedConfrontation[];
}

export interface VerdictFieldSpec {
  id: string;
  label: string;
  placeholder: string;
}

export interface SealedVerdict {
  fields: VerdictFieldSpec[];
  tupleHash: SealedHash;
  sealedEpilogue: SealedPayload;
}

export interface InvestigationCase {
  id: string;
  title: string;
  seed: string;
  summary: string;
  artifacts: SurfaceArtifact[];
  suspects?: SuspectDossier[];
  sealedNodes: SealedNode[];
  verdict: SealedVerdict;
}
