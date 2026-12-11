export type EvidenceKey =
  | 'claimant'
  | 'parcel'
  | 'tenure'
  | 'pre_crop'
  | 'post_damage'
  | 'officer_attest'
  | 'neighbour_attest';

export type EvidenceState = 'present' | 'partial' | 'missing' | 'na';

export type EvidenceMap = Record<EvidenceKey, EvidenceState>;

export type WeightMap = Record<EvidenceKey, number>;

export type BlockingFlag = 'overlapping_parcel' | 'contradicting_attestations';

export type ReadinessBand =
  | 'READY FOR OFFICER REVIEW'
  | 'NEEDS MORE EVIDENCE'
  | 'NEEDS FIELD HELP';

export const DEFAULT_WEIGHTS: WeightMap = {
  claimant: 10,
  parcel: 15,
  tenure: 15,
  pre_crop: 20,
  post_damage: 20,
  officer_attest: 10,
  neighbour_attest: 10,
};

export const EVIDENCE_STATE_MULTIPLIER: Record<EvidenceState, number | null> = {
  present: 1.0,
  partial: 0.5,
  missing: 0.0,
  na: null,
};

export const EVIDENCE_LABELS: Record<EvidenceKey, { en: string; mr: string }> = {
  claimant: { en: 'Claimant Identity', mr: 'दावेदार ओळख' },
  parcel: { en: 'Parcel Boundary', mr: 'शेतजमीन सीमा' },
  tenure: { en: 'Tenure / Lease Record', mr: 'मालकी / भाडेकरार नोंद' },
  pre_crop: { en: 'Pre-Flood Crop Signal (NDVI)', mr: 'पूरपूर्व पीक स्थिती (NDVI)' },
  post_damage: { en: 'Post-Flood SAR Water / Damage', mr: 'पूरानंतर SAR पाणी / नुकसान' },
  officer_attest: { en: 'Field Officer Attestation', mr: 'क्षेत्रीय अधिकारी साक्ष' },
  neighbour_attest: { en: 'Neighbour / Witness Attestation', mr: 'शेजारी / साक्षीदार साक्ष' },
};

export interface ScoreBreakdownItem {
  key: EvidenceKey;
  state: EvidenceState;
  weight: number;
  multiplier: number | null;
  contribution: number;
}

export interface ClaimScoreResult {
  score: number;
  rawWeightedSum: number;
  maxApplicableWeight: number;
  band: ReadinessBand;
  blocked: boolean;
  blockingReasons: BlockingFlag[];
  breakdown: ScoreBreakdownItem[];
}

/**
 * Deterministic FH-3 rule engine for claim evidence reconstruction readiness.
 * Zero black-box ML: every point is traceable to an explicit item state and weight.
 * Never produces a "REJECTED" band — only officer review, more evidence, or field help.
 */
export function scoreClaim(
  evidence: EvidenceMap,
  weightOverrides?: Partial<WeightMap>,
  blockingFlags: BlockingFlag[] = []
): ClaimScoreResult {
  const weights: WeightMap = {
    ...DEFAULT_WEIGHTS,
    ...weightOverrides,
  };

  let rawWeightedSum = 0;
  let maxApplicableWeight = 0;

  const breakdown: ScoreBreakdownItem[] = (Object.keys(DEFAULT_WEIGHTS) as EvidenceKey[]).map(
    (key) => {
      const state = evidence[key];
      const weight = Math.max(0, weights[key] ?? DEFAULT_WEIGHTS[key]);
      const multiplier = EVIDENCE_STATE_MULTIPLIER[state];

      if (multiplier === null) {
        return {
          key,
          state,
          weight,
          multiplier: null,
          contribution: 0,
        };
      }

      maxApplicableWeight += weight;
      const contribution = weight * multiplier;
      rawWeightedSum += contribution;

      return {
        key,
        state,
        weight,
        multiplier,
        contribution,
      };
    }
  );

  const score =
    maxApplicableWeight > 0
      ? Math.round((rawWeightedSum / maxApplicableWeight) * 100)
      : 0;

  const uniqueFlags = Array.from(new Set(blockingFlags));
  const blocked =
    uniqueFlags.includes('overlapping_parcel') ||
    uniqueFlags.includes('contradicting_attestations');

  let band: ReadinessBand;
  if (score >= 75 && !blocked) {
    band = 'READY FOR OFFICER REVIEW';
  } else if (score >= 40) {
    band = 'NEEDS MORE EVIDENCE';
  } else {
    band = 'NEEDS FIELD HELP';
  }

  return {
    score,
    rawWeightedSum,
    maxApplicableWeight,
    band,
    blocked,
    blockingReasons: uniqueFlags,
    breakdown,
  };
}
