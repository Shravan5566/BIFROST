export const GENESIS = '0'.repeat(64);

export interface LedgerPayload {
  claimId: string;
  eventType:
    | 'CLAIM_INITIALIZED'
    | 'EVIDENCE_UPDATED'
    | 'BOUNDARY_CAPTURED'
    | 'SAR_PASS_ATTACHED'
    | 'OFFICER_ATTESTATION'
    | 'NEIGHBOUR_ATTESTATION'
    | 'WEIGHT_OVERRIDE'
    | 'POLICY_WEIGHTS_UPDATED'
    | 'BLOCK_FLAG_UPDATED'
    | 'DOSSIER_EXPORTED'
    | 'DISASTER_EVENT_CREATED'
    | 'OFFICER_DECISION_RECORDED'
    | 'PACKET_SEALED';
  actor: string;
  summary: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface LedgerEntry {
  index: number;
  payload: LedgerPayload;
  prevHash: string;
  hash: string;
}

export interface ChainVerificationResult {
  valid: boolean;
  brokenIndex: number | null;
  expectedHash: string | null;
  actualHash: string | null;
}

/**
 * Produces deterministic canonical JSON with recursively sorted object keys.
 */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalize(item)).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalize(obj[k])}`);
  return '{' + entries.join(',') + '}';
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const arr = Array.from(new Uint8Array(digest));
  return arr.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeEntryHash(
  index: number,
  prevHash: string,
  payload: LedgerPayload
): Promise<string> {
  const canonical = canonicalize({
    index,
    prevHash,
    payload,
  });
  return sha256Hex(canonical);
}

/**
 * Appends a new cryptographically chained event to a claim's SHA-256 ledger.
 */
export async function appendEvent(
  chain: LedgerEntry[],
  payload: LedgerPayload
): Promise<LedgerEntry[]> {
  const index = chain.length;
  const prevHash = index === 0 ? GENESIS : chain[index - 1].hash;
  const hash = await computeEntryHash(index, prevHash, payload);

  const entry: LedgerEntry = {
    index,
    payload,
    prevHash,
    hash,
  };

  return [...chain, entry];
}

/**
 * Verifies every link in the SHA-256 hash chain from GENESIS forward.
 */
export async function verifyChain(
  chain: LedgerEntry[]
): Promise<ChainVerificationResult> {
  for (let i = 0; i < chain.length; i++) {
    const entry = chain[i];
    const expectedPrev = i === 0 ? GENESIS : chain[i - 1].hash;

    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        brokenIndex: i,
        expectedHash: expectedPrev,
        actualHash: entry.prevHash,
      };
    }

    const expectedHash = await computeEntryHash(entry.index, entry.prevHash, entry.payload);
    if (entry.hash !== expectedHash) {
      return {
        valid: false,
        brokenIndex: i,
        expectedHash,
        actualHash: entry.hash,
      };
    }
  }

  return {
    valid: true,
    brokenIndex: null,
    expectedHash: null,
    actualHash: null,
  };
}

/**
 * Deliberately mutates a row's payload without updating its hash so judges
 * can test live cryptographic tamper detection.
 */
export function tamperRow(
  chain: LedgerEntry[],
  index: number,
  patch: Partial<LedgerPayload>
): LedgerEntry[] {
  return chain.map((entry, i) => {
    if (i !== index) return entry;
    return {
      ...entry,
      payload: {
        ...entry.payload,
        ...patch,
      },
    };
  });
}
