import type { BlockingFlag, EvidenceMap } from '../lib/scoring';

export interface NdviPoint {
  date: string;
  ndvi: number | null;
  cloudMasked: boolean;
  note?: string;
}

export interface SarPass {
  date: string;
  waterSharePct: number;
  backscatterDb: number;
  passId: string;
}

export interface AttestationRecord {
  id: string;
  role: 'officer' | 'neighbour';
  name: string;
  maskedPhone: string;
  timestamp: string;
  status: 'verified' | 'pending' | 'contradiction';
  note: string;
}

export interface SyntheticClaim {
  id: string;
  claimantLabel: string;
  maskedPhone: string;
  village: string;
  taluka: string;
  district: 'Solapur';
  crop: string;
  tenureType: 'Registered 7/12' | 'Written Lease' | 'Verbal Lease' | 'Shared Cultivation';
  areaHectares: number;
  waitingDays: number;
  centroid: [number, number];
  polygon: [number, number][];
  overlapPolygon?: [number, number][];
  overlapPct?: number;
  sarWaterSharePct: number;
  sarPasses: SarPass[];
  ndviSeries: NdviPoint[];
  evidence: EvidenceMap;
  blockingFlags: BlockingFlag[];
  attestations: AttestationRecord[];
  fieldSummary: string;
  isControlParcel?: boolean;
  decisionOutcome?: string;
  decisionReason?: string;
  decidedAt?: string;
}

const DEFAULT_FLOOD_WINDOW_NDVI = (
  pre: number,
  aug1: number | null,
  aug2: number | null,
  preFlood: number,
  postFlood: number,
  recovery: number
): NdviPoint[] => [
  { date: '2025-07-18', ndvi: pre, cloudMasked: false, note: 'Early Kharif establishment' },
  {
    date: '2025-08-05',
    ndvi: aug1,
    cloudMasked: aug1 === null,
    note: aug1 === null ? 'Monsoon cloud cover masked' : 'Mid-season canopy',
  },
  {
    date: '2025-08-21',
    ndvi: aug2,
    cloudMasked: aug2 === null,
    note: aug2 === null ? 'Dense cloud cover masked' : 'Peak vegetative stage',
  },
  { date: '2025-09-06', ndvi: preFlood, cloudMasked: false, note: 'Pre-flood baseline' },
  { date: '2025-09-24', ndvi: postFlood, cloudMasked: false, note: 'Sina flood peak impact' },
  { date: '2025-10-08', ndvi: recovery, cloudMasked: false, note: 'Post-recession assessment' },
];

export const SYNTHETIC_SOLAPUR_CLAIMS: SyntheticClaim[] = [
  {
    id: 'CLM-014',
    claimantLabel: 'Farmer A (Synthetic)',
    maskedPhone: '+91 98XXX XX104',
    village: 'Vairagwadi (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Soybean',
    tenureType: 'Registered 7/12',
    areaHectares: 1.12,
    waitingDays: 2,
    centroid: [17.8524, 75.4212],
    polygon: [
      [17.8531, 75.4203],
      [17.8532, 75.4221],
      [17.8517, 75.4222],
      [17.8516, 75.4204],
    ],
    sarWaterSharePct: 81,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 48, backscatterDb: -16.8, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 81, backscatterDb: -19.4, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.62, 0.71, 0.74, 0.72, 0.19, 0.22),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'present',
      neighbour_attest: 'present',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-014-O',
        role: 'officer',
        name: 'Talathi Officer S. (Synthetic)',
        maskedPhone: '+91 94XXX XX801',
        timestamp: '2025-09-26T10:15:00Z',
        status: 'verified',
        note: 'Standing water & lodged soybean verified along Sina bank.',
      },
      {
        id: 'ATT-014-N1',
        role: 'neighbour',
        name: 'Neighbour Plot 13 (Synthetic)',
        maskedPhone: '+91 97XXX XX412',
        timestamp: '2025-09-26T11:40:00Z',
        status: 'verified',
        note: 'Confirmed cultivation since June 2025.',
      },
    ],
    fieldSummary:
      'Complete dossier: 1.12 ha soybean plot with 81% Sentinel-1 SAR inundation on Sep 24 pass and full attestations.',
  },
  {
    id: 'CLM-009',
    claimantLabel: 'Farmer B (Synthetic)',
    maskedPhone: '+91 97XXX XX209',
    village: 'Sina Kolegaon (Synthetic)',
    taluka: 'Mohol',
    district: 'Solapur',
    crop: 'Tur (Pigeon Pea)',
    tenureType: 'Written Lease',
    areaHectares: 1.17,
    waitingDays: 3,
    centroid: [18.2155, 75.4795],
    polygon: [
      [18.2160, 75.4790],
      [18.2160, 75.4800],
      [18.2150, 75.4800],
      [18.2150, 75.4790],
    ],
    sarWaterSharePct: 68.1,
    sarPasses: [
      { date: '2025-09-18', waterSharePct: 41.2, backscatterDb: -16.1, passId: 'S1A-IW-0918' },
      { date: '2025-09-30', waterSharePct: 68.1, backscatterDb: -18.4, passId: 'S1A-IW-0930' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.58, null, null, 0.67, 0.23, 0.25),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'missing',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'present',
      neighbour_attest: 'partial',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-009-O',
        role: 'officer',
        name: 'Circle Inspector R. (Synthetic)',
        maskedPhone: '+91 94XXX XX805',
        timestamp: '2025-10-01T09:20:00Z',
        status: 'verified',
        note: 'Tenant cultivator verified on site; formal lease paper not uploaded yet.',
      },
      {
        id: 'ATT-009-N1',
        role: 'neighbour',
        name: 'Neighbour Plot 08 (Synthetic)',
        maskedPhone: '+91 98XXX XX311',
        timestamp: '2025-10-01T14:05:00Z',
        status: 'verified',
        note: 'Confirmed Kharif Tur cultivation before flood.',
      },
    ],
    fieldSummary:
      'Flagship tenant parcel (1.17 ha, Sina Kolegaon) missing formal lease paper. 68.1% Sentinel-1 SAR water on pass of 2025-09-30; 2 August optical dates cloud-masked; Neighbour #2 pending (code 482916).',
  },
  {
    id: 'CLM-031',
    claimantLabel: 'Farmer C (Synthetic)',
    maskedPhone: '+91 99XXX XX331',
    village: 'Takali Sina (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Maize',
    tenureType: 'Shared Cultivation',
    areaHectares: 0.96,
    waitingDays: 4,
    centroid: [17.8562, 75.4268],
    polygon: [
      [17.8569, 75.4260],
      [17.8568, 75.4276],
      [17.8555, 75.4275],
      [17.8556, 75.4259],
    ],
    sarWaterSharePct: 68,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 31, backscatterDb: -15.1, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 68, backscatterDb: -18.2, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.54, null, 0.61, 0.63, 0.27, 0.29),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'partial',
      pre_crop: 'partial',
      post_damage: 'present',
      officer_attest: 'missing',
      neighbour_attest: 'partial',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-031-N1',
        role: 'neighbour',
        name: 'Neighbour Plot 30 (Synthetic)',
        maskedPhone: '+91 96XXX XX774',
        timestamp: '2025-09-28T08:45:00Z',
        status: 'verified',
        note: 'First neighbour signed; 2nd neighbour witness pending.',
      },
    ],
    fieldSummary:
      '60% Needs More Evidence: missing 2nd neighbour attestation, officer sign-off pending, and August cloud gap.',
  },
  {
    id: 'CLM-022',
    claimantLabel: 'Farmer D (Synthetic)',
    maskedPhone: '+91 95XXX XX422',
    village: 'Nimgaon (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Bajra & Pulses',
    tenureType: 'Verbal Lease',
    areaHectares: 0.65,
    waitingDays: 6,
    centroid: [17.8442, 75.4245],
    polygon: [
      [17.8448, 75.4239],
      [17.8447, 75.4252],
      [17.8436, 75.4251],
      [17.8437, 75.4238],
    ],
    sarWaterSharePct: 79,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 44, backscatterDb: -16.2, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 79, backscatterDb: -19.1, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.49, null, null, 0.56, 0.20, 0.21),
    evidence: {
      claimant: 'present',
      parcel: 'missing',
      tenure: 'missing',
      pre_crop: 'partial',
      post_damage: 'partial',
      officer_attest: 'missing',
      neighbour_attest: 'missing',
    },
    blockingFlags: [],
    attestations: [],
    fieldSummary:
      '30% Needs Field Help: verbal-lease tenant with no drawn boundary, waiting 6 days for field intake assistance.',
  },
  {
    id: 'CLM-040',
    claimantLabel: 'Farmer E (Synthetic)',
    maskedPhone: '+91 98XXX XX540',
    village: 'Vairagwadi (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Sugarcane',
    tenureType: 'Registered 7/12',
    areaHectares: 1.45,
    waitingDays: 5,
    centroid: [17.8535, 75.4228],
    polygon: [
      [17.8543, 75.4219],
      [17.8542, 75.4237],
      [17.8528, 75.4236],
      [17.8529, 75.4218],
    ],
    overlapPolygon: [
      [17.8532, 75.4219],
      [17.8532, 75.4226],
      [17.8528, 75.4226],
      [17.8528, 75.4218],
    ],
    overlapPct: 24,
    sarWaterSharePct: 72,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 41, backscatterDb: -16.0, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 72, backscatterDb: -18.5, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.74, 0.78, 0.80, 0.79, 0.31, 0.34),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'present',
      neighbour_attest: 'partial',
    },
    blockingFlags: ['overlapping_parcel'],
    attestations: [
      {
        id: 'ATT-040-O',
        role: 'officer',
        name: 'Talathi Officer S. (Synthetic)',
        maskedPhone: '+91 94XXX XX801',
        timestamp: '2025-09-27T16:10:00Z',
        status: 'verified',
        note: '24% geometric overlap detected with adjacent parcel CLM-014; held for boundary reconciliation.',
      },
    ],
    fieldSummary:
      'Blocking Overlap Flag: 24% geometric overlap with adjacent parcel prevents auto-promotion to Ready.',
  },
  {
    id: 'CLM-044',
    claimantLabel: 'Farmer F (Synthetic)',
    maskedPhone: '+91 93XXX XX644',
    village: 'Uplai Ridge (Synthetic)',
    taluka: 'Mohol',
    district: 'Solapur',
    crop: 'Sorghum (Jowar)',
    tenureType: 'Registered 7/12',
    areaHectares: 1.20,
    waitingDays: 1,
    centroid: [17.810, 75.735],
    polygon: [
      [17.8105, 75.7344],
      [17.8105, 75.7356],
      [17.8095, 75.7356],
      [17.8095, 75.7344],
    ],
    sarWaterSharePct: 0.0,
    sarPasses: [
      { date: '2025-09-18', waterSharePct: 0.0, backscatterDb: -10.4, passId: 'S1A-IW-0918' },
      { date: '2025-09-30', waterSharePct: 0.0, backscatterDb: -10.2, passId: 'S1A-IW-0930' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.55, 0.59, 0.61, 0.60, 0.59, 0.58),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'missing',
      officer_attest: 'present',
      neighbour_attest: 'present',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-044-O',
        role: 'officer',
        name: 'Circle Inspector R. (Synthetic)',
        maskedPhone: '+91 94XXX XX805',
        timestamp: '2025-09-28T11:00:00Z',
        status: 'verified',
        note: 'Control hilltop parcel: 0% SAR floodwater and stable NDVI baseline.',
      },
    ],
    fieldSummary:
      'Control Hilltop Parcel: 0% SAR floodwater and stable NDVI (0.60 -> 0.59) — proves zero false-positive flood detection.',
    isControlParcel: true,
  },
  {
    id: 'CLM-018',
    claimantLabel: 'Farmer G (Synthetic)',
    maskedPhone: '+91 98XXX XX718',
    village: 'Kolegaon (Synthetic)',
    taluka: 'Mohol',
    district: 'Solapur',
    crop: 'Soybean',
    tenureType: 'Registered 7/12',
    areaHectares: 0.91,
    waitingDays: 2,
    centroid: [17.8498, 75.4192],
    polygon: [
      [17.8504, 75.4185],
      [17.8503, 75.4199],
      [17.8492, 75.4198],
      [17.8493, 75.4184],
    ],
    sarWaterSharePct: 77,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 45, backscatterDb: -16.3, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 77, backscatterDb: -18.9, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.60, 0.68, null, 0.69, 0.21, 0.24),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'present',
      neighbour_attest: 'missing',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-018-O',
        role: 'officer',
        name: 'Talathi Officer S. (Synthetic)',
        maskedPhone: '+91 94XXX XX801',
        timestamp: '2025-09-26T15:30:00Z',
        status: 'verified',
        note: 'Floodwater siltation observed across 77% of parcel.',
      },
    ],
    fieldSummary:
      'Ready for review (90%): strong SAR inundation and verified 7/12 record; neighbour attestation optional.',
  },
  {
    id: 'CLM-027',
    claimantLabel: 'Farmer H (Synthetic)',
    maskedPhone: '+91 97XXX XX827',
    village: 'Takali Sina (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Onion',
    tenureType: 'Written Lease',
    areaHectares: 0.72,
    waitingDays: 4,
    centroid: [17.8551, 75.4239],
    polygon: [
      [17.8557, 75.4232],
      [17.8556, 75.4246],
      [17.8545, 75.4245],
      [17.8546, 75.4231],
    ],
    sarWaterSharePct: 64,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 28, backscatterDb: -14.8, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 64, backscatterDb: -17.9, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.45, null, 0.53, 0.55, 0.24, 0.27),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'partial',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'missing',
      neighbour_attest: 'missing',
    },
    blockingFlags: [],
    attestations: [],
    fieldSummary:
      'Needs More Evidence (73%): awaiting officer site attestation and written lease stamp verification.',
  },
  {
    id: 'CLM-035',
    claimantLabel: 'Farmer I (Synthetic)',
    maskedPhone: '+91 96XXX XX935',
    village: 'Nimgaon (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Cotton',
    tenureType: 'Shared Cultivation',
    areaHectares: 1.30,
    waitingDays: 5,
    centroid: [17.8462, 75.4201],
    polygon: [
      [17.8469, 75.4193],
      [17.8468, 75.4209],
      [17.8455, 75.4208],
      [17.8456, 75.4192],
    ],
    sarWaterSharePct: 69,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 35, backscatterDb: -15.4, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 69, backscatterDb: -18.3, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.57, 0.63, null, 0.66, 0.28, 0.30),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'partial',
      neighbour_attest: 'partial',
    },
    blockingFlags: ['contradicting_attestations'],
    attestations: [
      {
        id: 'ATT-035-O',
        role: 'officer',
        name: 'Talathi Officer S. (Synthetic)',
        maskedPhone: '+91 94XXX XX801',
        timestamp: '2025-09-28T13:15:00Z',
        status: 'contradiction',
        note: 'Co-cultivator share ratio disputed between two witness statements.',
      },
    ],
    fieldSummary:
      'Blocked by contradicting attestations on co-cultivator share; requires officer mediation.',
  },
  {
    id: 'CLM-011',
    claimantLabel: 'Farmer J (Synthetic)',
    maskedPhone: '+91 98XXX XX111',
    village: 'Vairagwadi (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Soybean',
    tenureType: 'Registered 7/12',
    areaHectares: 0.88,
    waitingDays: 1,
    centroid: [17.8511, 75.4182],
    polygon: [
      [17.8517, 75.4175],
      [17.8516, 75.4189],
      [17.8505, 75.4188],
      [17.8506, 75.4174],
    ],
    sarWaterSharePct: 83,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 51, backscatterDb: -17.0, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 83, backscatterDb: -19.6, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.61, 0.69, 0.73, 0.71, 0.18, 0.20),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'present',
      officer_attest: 'present',
      neighbour_attest: 'present',
    },
    blockingFlags: [],
    attestations: [
      {
        id: 'ATT-011-O',
        role: 'officer',
        name: 'Talathi Officer S. (Synthetic)',
        maskedPhone: '+91 94XXX XX801',
        timestamp: '2025-09-26T12:00:00Z',
        status: 'verified',
        note: 'Complete floodwater immersion verified.',
      },
    ],
    fieldSummary:
      '100% Ready: 83% SAR water share along Sina bend with full documentation.',
  },
  {
    id: 'CLM-029',
    claimantLabel: 'Farmer K (Synthetic)',
    maskedPhone: '+91 94XXX XX229',
    village: 'Kolegaon (Synthetic)',
    taluka: 'Mohol',
    district: 'Solapur',
    crop: 'Groundnut',
    tenureType: 'Verbal Lease',
    areaHectares: 0.54,
    waitingDays: 7,
    centroid: [17.8473, 75.4148],
    polygon: [
      [17.8478, 75.4142],
      [17.8477, 75.4154],
      [17.8468, 75.4153],
      [17.8469, 75.4141],
    ],
    sarWaterSharePct: 71,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 37, backscatterDb: -15.6, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 71, backscatterDb: -18.4, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.48, null, null, 0.54, 0.22, 0.23),
    evidence: {
      claimant: 'partial',
      parcel: 'missing',
      tenure: 'missing',
      pre_crop: 'partial',
      post_damage: 'partial',
      officer_attest: 'missing',
      neighbour_attest: 'missing',
    },
    blockingFlags: [],
    attestations: [],
    fieldSummary:
      '25% Needs Field Help: verbal-lease farmer waiting 7 days; requires mobile GPS boundary walk.',
  },
  {
    id: 'CLM-041',
    claimantLabel: 'Farmer L (Synthetic)',
    maskedPhone: '+91 97XXX XX441',
    village: 'Takali Sina (Synthetic)',
    taluka: 'Madha',
    district: 'Solapur',
    crop: 'Tur (Pigeon Pea)',
    tenureType: 'Written Lease',
    areaHectares: 1.02,
    waitingDays: 3,
    centroid: [17.8578, 75.4220],
    polygon: [
      [17.8584, 75.4212],
      [17.8583, 75.4228],
      [17.8572, 75.4227],
      [17.8573, 75.4211],
    ],
    sarWaterSharePct: 59,
    sarPasses: [
      { date: '2025-09-14', waterSharePct: 26, backscatterDb: -14.5, passId: 'S1A-IW-0914' },
      { date: '2025-09-24', waterSharePct: 59, backscatterDb: -17.6, passId: 'S1A-IW-0924' },
    ],
    ndviSeries: DEFAULT_FLOOD_WINDOW_NDVI(0.56, 0.62, null, 0.64, 0.29, 0.33),
    evidence: {
      claimant: 'present',
      parcel: 'present',
      tenure: 'present',
      pre_crop: 'present',
      post_damage: 'partial',
      officer_attest: 'missing',
      neighbour_attest: 'missing',
    },
    blockingFlags: [],
    attestations: [],
    fieldSummary:
      '70% Needs More Evidence: partial drainage observed; officer and neighbour attestations pending.',
  },
];
