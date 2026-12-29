import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SYNTHETIC_SOLAPUR_CLAIMS,
  type AttestationRecord,
  type SyntheticClaim,
} from '../data/syntheticSolapur';
import {
  appendEvent,
  tamperRow,
  verifyChain,
  type ChainVerificationResult,
  type LedgerEntry,
  type LedgerPayload,
} from '../lib/ledger';
import {
  DEFAULT_WEIGHTS,
  scoreClaim,
  type BlockingFlag,
  type ClaimScoreResult,
  type EvidenceKey,
  type EvidenceState,
  type WeightMap,
} from '../lib/scoring';

export type AppRoute = 'overview' | 'queues' | 'workbench' | 'intake' | 'attest' | 'verify';
export type Language = 'en' | 'mr';
export type FontScale = 'sm' | 'md' | 'lg';

export interface EnrichedClaim extends SyntheticClaim {
  scoreResult: ClaimScoreResult;
}

export interface WitnessInvite {
  id: string;
  claimId: string;
  role: 'neighbour' | 'officer';
  label: string;
  code: string;
  expiresAt: string;
  consumed: boolean;
  consumedAt?: string;
  claimantLabel: string;
  volunteerName?: string;
}

interface AppContextValue {
  claims: EnrichedClaim[];
  selectedClaimId: string;
  selectedClaim: EnrichedClaim;
  setSelectedClaimId: (id: string) => void;
  activeRoute: AppRoute;
  setActiveRoute: (route: AppRoute) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  customWeights: WeightMap;
  setCustomWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  resetWeights: () => void;
  ledgers: Record<string, LedgerEntry[]>;
  verifications: Record<string, ChainVerificationResult>;
  ledgersReady: boolean;
  updateEvidence: (
    claimId: string,
    key: EvidenceKey,
    state: EvidenceState,
    actor?: string
  ) => Promise<void>;
  addAttestation: (claimId: string, attestation: AttestationRecord) => Promise<void>;
  toggleBlockingFlag: (claimId: string, flag: BlockingFlag) => Promise<void>;
  addFieldClaim: (claim: SyntheticClaim) => Promise<void>;
  recordOfficerDecision: (claimId: string, outcome: string, reason: string) => Promise<void>;
  resetState: () => Promise<void>;
  appendLedgerEvent: (claimId: string, payload: Omit<LedgerPayload, 'claimId' | 'timestamp'>) => Promise<void>;
  tamperClaimLedger: (claimId: string, rowIndex: number, summaryPatch: string) => Promise<void>;
  restoreClaimLedger: (claimId: string) => Promise<void>;
  invites: WitnessInvite[];
  activeInviteCode: string;
  setActiveInviteCode: (code: string) => void;
  registerInvites: (newInvites: WitnessInvite[]) => void;
  consumeInvite: (
    code: string,
    attestation: Omit<AttestationRecord, 'id' | 'timestamp' | 'role' | 'status'>
  ) => Promise<{ ok: true; claimId: string } | { ok: false; reason: 'invalid' | 'already_used' | 'separation_of_duties' }>;
}

const AppContext = createContext<AppContextValue | null>(null);

async function buildInitialLedgerForClaim(claim: SyntheticClaim): Promise<LedgerEntry[]> {
  let chain: LedgerEntry[] = [];
  chain = await appendEvent(chain, {
    claimId: claim.id,
    eventType: 'CLAIM_INITIALIZED',
    actor: 'BIFROST-INTAKE',
    summary: `Initialized synthetic dossier for ${claim.claimantLabel} (${claim.village}, ${claim.areaHectares} ha ${claim.crop})`,
    timestamp: '2025-09-25T08:00:00Z',
    metadata: {
      centroid: claim.centroid,
      tenureType: claim.tenureType,
    },
  });

  if (claim.evidence.parcel !== 'missing') {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: 'BOUNDARY_CAPTURED',
      actor: 'GEO-PARCEL-ENGINE',
      summary: `Captured parcel polygon (${claim.areaHectares} ha)${claim.overlapPct ? ` with ${claim.overlapPct}% overlap flag` : ''}`,
      timestamp: '2025-09-25T08:12:00Z',
      metadata: {
        overlapPct: claim.overlapPct ?? 0,
      },
    });
  }

  const latestPass = claim.sarPasses[claim.sarPasses.length - 1];
  if (latestPass) {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: 'SAR_PASS_ATTACHED',
      actor: 'SENTINEL-1-SAR',
      summary: `Attached ${latestPass.passId} (${latestPass.date}): ${latestPass.waterSharePct}% SAR water share, ${latestPass.backscatterDb} dB`,
      timestamp: '2025-09-25T14:30:00Z',
      metadata: {
        passId: latestPass.passId,
        waterSharePct: latestPass.waterSharePct,
      },
    });
  }

  for (const att of claim.attestations) {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: att.role === 'officer' ? 'OFFICER_ATTESTATION' : 'NEIGHBOUR_ATTESTATION',
      actor: att.name,
      summary: `${att.role.toUpperCase()} attestation (${att.status}): ${att.note}`,
      timestamp: att.timestamp,
      metadata: {
        attestationId: att.id,
      },
    });
  }

  return chain;
}

const STORAGE_KEY = 'bifrost_fh3_v1';

interface PersistedState {
  rawClaims?: SyntheticClaim[];
  selectedClaimId?: string;
  customWeights?: WeightMap;
  invites?: WitnessInvite[];
  activeInviteCode?: string;
  ledgers?: Record<string, LedgerEntry[]>;
}

function createDefaultInvites(): WitnessInvite[] {
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
  return [
    {
      id: 'INV-009-N2',
      claimId: 'CLM-009',
      role: 'neighbour',
      label: 'Neighbour Witness #2 (CLM-009)',
      code: '482916',
      expiresAt,
      consumed: false,
      claimantLabel: 'Farmer B (Synthetic)',
      volunteerName: 'Village Volunteer V. (Synthetic)',
    },
    {
      id: 'INV-031-N2',
      claimId: 'CLM-031',
      role: 'neighbour',
      label: 'Neighbour Witness #2 (CLM-031)',
      code: '482915',
      expiresAt,
      consumed: false,
      claimantLabel: 'Farmer C (Synthetic)',
      volunteerName: 'Village Volunteer V. (Synthetic)',
    },
    {
      id: 'INV-031-OFF',
      claimId: 'CLM-031',
      role: 'officer',
      label: 'Village Official Attester',
      code: '739204',
      expiresAt,
      consumed: false,
      claimantLabel: 'Farmer C (Synthetic)',
      volunteerName: 'Village Volunteer V. (Synthetic)',
    },
  ];
}

function loadPersistedState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

function parseRouteFromPath(pathname: string): {
  route: AppRoute;
  claimId?: string;
  inviteCode?: string;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/queues') return { route: 'queues' };
  if (clean === '/intake') return { route: 'intake' };
  if (clean.startsWith('/claims/')) {
    const id = decodeURIComponent(clean.slice('/claims/'.length));
    return { route: 'workbench', claimId: id || undefined };
  }
  if (clean === '/claims' || clean === '/workbench') return { route: 'workbench' };
  if (clean.startsWith('/attest/')) {
    const token = decodeURIComponent(clean.slice('/attest/'.length));
    return { route: 'attest', inviteCode: token || undefined };
  }
  if (clean === '/attest') return { route: 'attest' };
  if (clean.startsWith('/verify/')) {
    const id = decodeURIComponent(clean.slice('/verify/'.length));
    return { route: 'verify', claimId: id || undefined };
  }
  if (clean === '/verify') return { route: 'verify' };
  return { route: 'overview' };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialPersisted = useMemo(() => loadPersistedState(), []);
  const initialUrl = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseRouteFromPath(window.location.pathname)
        : { route: 'overview' as AppRoute },
    []
  );

  const [rawClaims, setRawClaims] = useState<SyntheticClaim[]>(
    () => initialPersisted?.rawClaims ?? SYNTHETIC_SOLAPUR_CLAIMS
  );
  const [selectedClaimId, setSelectedClaimIdState] = useState<string>(
    () => initialUrl.claimId ?? initialPersisted?.selectedClaimId ?? 'CLM-009'
  );
  const [activeRoute, setActiveRouteState] = useState<AppRoute>(() => initialUrl.route);
  const [language, setLanguage] = useState<Language>('en');
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [customWeights, setCustomWeights] = useState<WeightMap>(
    () => initialPersisted?.customWeights ?? DEFAULT_WEIGHTS
  );
  const [ledgers, setLedgers] = useState<Record<string, LedgerEntry[]>>(
    () => initialPersisted?.ledgers ?? {}
  );
  const [verifications, setVerifications] = useState<Record<string, ChainVerificationResult>>({});
  const [ledgersReady, setLedgersReady] = useState<boolean>(false);
  const [invites, setInvites] = useState<WitnessInvite[]>(
    () => initialPersisted?.invites ?? createDefaultInvites()
  );
  const [activeInviteCode, setActiveInviteCode] = useState<string>(
    () => initialUrl.inviteCode ?? initialPersisted?.activeInviteCode ?? '482916'
  );

  const setSelectedClaimId = useCallback(
    (id: string) => {
      setSelectedClaimIdState(id);
      if (typeof window !== 'undefined') {
        if (activeRoute === 'workbench') {
          window.history.pushState({}, '', `/claims/${id}`);
        } else if (activeRoute === 'verify') {
          window.history.pushState({}, '', `/verify/${id}`);
        }
      }
    },
    [activeRoute]
  );

  const setActiveRoute = useCallback(
    (route: AppRoute) => {
      setActiveRouteState(route);
      if (typeof window !== 'undefined') {
        const pathMap: Record<AppRoute, string> = {
          overview: '/',
          queues: '/queues',
          workbench: `/claims/${selectedClaimId}`,
          intake: '/intake',
          attest: '/attest',
          verify: `/verify/${selectedClaimId}`,
        };
        const targetPath = pathMap[route];
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
    },
    [selectedClaimId]
  );

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setActiveRouteState(parsed.route);
      if (parsed.claimId) setSelectedClaimIdState(parsed.claimId);
      if (parsed.inviteCode) setActiveInviteCode(parsed.inviteCode);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync root font size for A- / A / A+ accessibility scaler
  useEffect(() => {
    const px = fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '18px' : '16px';
    document.documentElement.style.fontSize = px;
  }, [fontScale]);

  // Initialize or verify real SHA-256 ledgers for every claim on mount
  useEffect(() => {
    let cancelled = false;
    async function initAllLedgers() {
      const nextLedgers: Record<string, LedgerEntry[]> = {};
      const nextVerifications: Record<string, ChainVerificationResult> = {};

      await Promise.all(
        rawClaims.map(async (claim) => {
          const existing = initialPersisted?.ledgers?.[claim.id];
          const chain =
            existing && existing.length > 0
              ? existing
              : await buildInitialLedgerForClaim(claim);
          const check = await verifyChain(chain);
          nextLedgers[claim.id] = chain;
          nextVerifications[claim.id] = check;
        })
      );

      if (!cancelled) {
        setLedgers(nextLedgers);
        setVerifications(nextVerifications);
        setLedgersReady(true);
      }
    }
    initAllLedgers();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist workspace state to localStorage
  useEffect(() => {
    if (!ledgersReady) return;
    try {
      const payload: PersistedState = {
        rawClaims,
        selectedClaimId,
        customWeights,
        invites,
        activeInviteCode,
        ledgers,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [ledgersReady, rawClaims, selectedClaimId, customWeights, invites, activeInviteCode, ledgers]);

  const claims: EnrichedClaim[] = useMemo(() => {
    return rawClaims.map((claim) => ({
      ...claim,
      scoreResult: scoreClaim(claim.evidence, customWeights, claim.blockingFlags),
    }));
  }, [rawClaims, customWeights]);

  const selectedClaim = useMemo(() => {
    return claims.find((c) => c.id === selectedClaimId) ?? claims[0];
  }, [claims, selectedClaimId]);

  const resetWeights = useCallback(() => {
    setCustomWeights(DEFAULT_WEIGHTS);
  }, []);

  const appendLedgerEvent = useCallback(
    async (claimId: string, payload: Omit<LedgerPayload, 'claimId' | 'timestamp'>) => {
      const current = ledgers[claimId] ?? [];
      const nextChain = await appendEvent(current, {
        ...payload,
        claimId,
        timestamp: new Date().toISOString(),
      });
      const check = await verifyChain(nextChain);
      setLedgers((prev) => ({ ...prev, [claimId]: nextChain }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [ledgers]
  );

  const updateEvidence = useCallback(
    async (claimId: string, key: EvidenceKey, state: EvidenceState, actor = 'Officer Desk') => {
      setRawClaims((prev) =>
        prev.map((c) =>
          c.id === claimId
            ? {
                ...c,
                evidence: {
                  ...c.evidence,
                  [key]: state,
                },
              }
            : c
        )
      );
      await appendLedgerEvent(claimId, {
        eventType: 'EVIDENCE_UPDATED',
        actor,
        summary: `Updated evidence '${key}' to '${state}'`,
        metadata: { key, state },
      });
    },
    [appendLedgerEvent]
  );

  const addAttestation = useCallback(
    async (claimId: string, attestation: AttestationRecord) => {
      setRawClaims((prev) =>
        prev.map((c) => {
          if (c.id !== claimId) return c;
          const evKey: EvidenceKey =
            attestation.role === 'officer' ? 'officer_attest' : 'neighbour_attest';
          return {
            ...c,
            attestations: [...c.attestations, attestation],
            evidence: {
              ...c.evidence,
              [evKey]: attestation.status === 'verified' ? 'present' : 'partial',
            },
          };
        })
      );
      await appendLedgerEvent(claimId, {
        eventType:
          attestation.role === 'officer' ? 'OFFICER_ATTESTATION' : 'NEIGHBOUR_ATTESTATION',
        actor: attestation.name,
        summary: `Recorded ${attestation.role} attestation (${attestation.status}): ${attestation.note}`,
        metadata: { attestationId: attestation.id },
      });
    },
    [appendLedgerEvent]
  );

  const toggleBlockingFlag = useCallback(
    async (claimId: string, flag: BlockingFlag) => {
      let added = false;
      setRawClaims((prev) =>
        prev.map((c) => {
          if (c.id !== claimId) return c;
          const exists = c.blockingFlags.includes(flag);
          added = !exists;
          const nextFlags = exists
            ? c.blockingFlags.filter((f) => f !== flag)
            : [...c.blockingFlags, flag];
          return { ...c, blockingFlags: nextFlags };
        })
      );
      await appendLedgerEvent(claimId, {
        eventType: 'BLOCK_FLAG_UPDATED',
        actor: 'Officer Desk',
        summary: `${added ? 'Applied' : 'Cleared'} blocking flag '${flag}'`,
        metadata: { flag, active: added },
      });
    },
    [appendLedgerEvent]
  );

  const addFieldClaim = useCallback(async (newClaim: SyntheticClaim) => {
    setRawClaims((prev) => [newClaim, ...prev]);
    const chain = await buildInitialLedgerForClaim(newClaim);
    const check = await verifyChain(chain);
    setLedgers((prev) => ({ ...prev, [newClaim.id]: chain }));
    setVerifications((prev) => ({ ...prev, [newClaim.id]: check }));
    setSelectedClaimIdState(newClaim.id);
  }, []);

  const tamperClaimLedger = useCallback(
    async (claimId: string, rowIndex: number, summaryPatch: string) => {
      const current = ledgers[claimId] ?? [];
      if (!current[rowIndex]) return;
      const tampered = tamperRow(current, rowIndex, { summary: summaryPatch });
      const check = await verifyChain(tampered);
      setLedgers((prev) => ({ ...prev, [claimId]: tampered }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [ledgers]
  );

  const restoreClaimLedger = useCallback(
    async (claimId: string) => {
      const claim = rawClaims.find((c) => c.id === claimId);
      if (!claim) return;
      const clean = await buildInitialLedgerForClaim(claim);
      const check = await verifyChain(clean);
      setLedgers((prev) => ({ ...prev, [claimId]: clean }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [rawClaims]
  );

  const recordOfficerDecision = useCallback(
    async (claimId: string, outcome: string, reason: string) => {
      const cleanReason = reason.trim();
      const decidedAt = new Date().toISOString();
      setRawClaims((prev) =>
        prev.map((c) =>
          c.id === claimId
            ? {
                ...c,
                decisionOutcome: outcome,
                decisionReason: cleanReason,
                decidedAt,
              }
            : c
        )
      );
      await appendLedgerEvent(claimId, {
        eventType: 'OFFICER_DECISION_RECORDED',
        actor: 'Authorised Officer',
        summary: `Officer decision recorded: ${outcome} — ${cleanReason}`,
        metadata: { outcome, decidedAt },
      });
    },
    [appendLedgerEvent]
  );

  const resetState = useCallback(async () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setRawClaims(SYNTHETIC_SOLAPUR_CLAIMS);
    setSelectedClaimIdState('CLM-009');
    setCustomWeights(DEFAULT_WEIGHTS);
    setInvites(createDefaultInvites());
    setActiveInviteCode('482916');

    const nextLedgers: Record<string, LedgerEntry[]> = {};
    const nextVerifications: Record<string, ChainVerificationResult> = {};
    await Promise.all(
      SYNTHETIC_SOLAPUR_CLAIMS.map(async (claim) => {
        const chain = await buildInitialLedgerForClaim(claim);
        const check = await verifyChain(chain);
        nextLedgers[claim.id] = chain;
        nextVerifications[claim.id] = check;
      })
    );
    setLedgers(nextLedgers);
    setVerifications(nextVerifications);
  }, []);

  const registerInvites = useCallback((newInvites: WitnessInvite[]) => {
    setInvites((prev) => [...newInvites, ...prev]);
    if (newInvites.length > 0) {
      setActiveInviteCode(newInvites[0].code);
    }
  }, []);

  const consumeInvite = useCallback(
    async (
      code: string,
      attestation: Omit<AttestationRecord, 'id' | 'timestamp' | 'role' | 'status'>
    ): Promise<
      | { ok: true; claimId: string }
      | { ok: false; reason: 'invalid' | 'already_used' | 'separation_of_duties' }
    > => {
      const target = invites.find((inv) => inv.code === code.trim());
      if (!target) return { ok: false, reason: 'invalid' };
      if (target.consumed) return { ok: false, reason: 'already_used' };

      const normName = attestation.name.trim().toLowerCase();
      if (
        normName === target.claimantLabel.trim().toLowerCase() ||
        (target.role === 'officer' &&
          target.volunteerName &&
          normName === target.volunteerName.trim().toLowerCase())
      ) {
        return { ok: false, reason: 'separation_of_duties' };
      }

      setInvites((prev) =>
        prev.map((inv) =>
          inv.id === target.id
            ? { ...inv, consumed: true, consumedAt: new Date().toISOString() }
            : inv
        )
      );

      await addAttestation(target.claimId, {
        id: `ATT-${Date.now()}`,
        role: target.role,
        name: attestation.name,
        maskedPhone: attestation.maskedPhone,
        timestamp: new Date().toISOString(),
        status: 'verified',
        note: attestation.note,
      });

      return { ok: true, claimId: target.claimId };
    },
    [invites, addAttestation]
  );

  const value: AppContextValue = {
    claims,
    selectedClaimId,
    selectedClaim,
    setSelectedClaimId,
    activeRoute,
    setActiveRoute,
    language,
    setLanguage,
    fontScale,
    setFontScale,
    customWeights,
    setCustomWeights,
    resetWeights,
    ledgers,
    verifications,
    ledgersReady,
    updateEvidence,
    addAttestation,
    toggleBlockingFlag,
    addFieldClaim,
    recordOfficerDecision,
    resetState,
    appendLedgerEvent,
    tamperClaimLedger,
    restoreClaimLedger,
    invites,
    activeInviteCode,
    setActiveInviteCode,
    registerInvites,
    consumeInvite,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
