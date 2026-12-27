export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://127.0.0.1:8000';

export type TenureType = 'owner' | 'tenant' | 'sharecropper';
export type EventType = 'flood' | 'fire';
export type ParcelSource = 'drawn' | 'gps_walk' | 'synthetic';
export type ReadinessBand =
  | 'READY FOR OFFICER REVIEW'
  | 'NEEDS MORE EVIDENCE'
  | 'NEEDS FIELD HELP';

export interface EventRow {
  id: string;
  title: string;
  event_type: EventType;
  start_date: string;
  end_date: string;
  district: string;
  area_geojson: Record<string, unknown> | null;
  created_at: string;
}

export interface ClaimantRow {
  id: string;
  name_synthetic: string;
  phone_masked: string;
  tenure_type: TenureType;
  assisted_entry: boolean;
  consent_recorded: boolean;
  created_at: string;
}

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface GeoJsonFeaturePolygon {
  type: 'Feature';
  geometry: GeoJsonPolygon;
  properties?: Record<string, unknown>;
}

export interface ParcelRow {
  id: string;
  geojson: GeoJsonPolygon | GeoJsonFeaturePolygon;
  source: ParcelSource;
  area_ha: number;
  created_at?: string;
}

export interface ClaimFlag {
  code: string;
  message: string;
  blocking: boolean;
  overlapping_parcel_ids?: string[];
}

export interface NdviPoint {
  date: string;
  ndvi: number | null;
  cloud_masked: boolean;
  clear_pixels: number;
  total_pixels: number;
}

export interface SatelliteNdviResult {
  source: string;
  series: NdviPoint[];
  clear_scene_count: number;
  cloud_gap_count: number;
  latest_clear_ndvi: number | null;
  uncertainties: string[];
}

export interface SatelliteSarResult {
  source: string;
  water_share_pct: number | null;
  pre_db_median: number | null;
  during_db_min_median: number | null;
  db_drop: number | null;
  threshold_db: number;
  orbit_state?: string | null;
  pre_scene_count: number;
  during_scene_count: number;
  pass_date: string | null;
  newly_flooded_pixels?: number;
  valid_pixels?: number;
  label: string;
  uncertainties: string[];
}

export interface SatelliteBundle {
  ndvi: SatelliteNdviResult;
  sar: SatelliteSarResult;
  summary: {
    area_ha: number;
    pre_flood_ndvi_median: number | null;
    pre_flood_ndvi_peak: number | null;
    post_flood_ndvi_median: number | null;
    pre_flood_clear_count: number;
    post_flood_clear_count: number;
    water_share_pct: number | null;
    sar_label: string;
  };
  recommended_items: {
    pre_crop: string;
    post_damage: string;
  };
  flags: ClaimFlag[];
}

export interface EvidenceRow {
  id: string;
  claim_id: string;
  kind: string;
  value: SatelliteBundle | Record<string, unknown>;
  source: string;
  sha256: string;
  captured_at: string;
}

export interface AttestationRow {
  id: string;
  claim_id: string;
  invite_id: string | null;
  role: 'neighbour' | 'official';
  attester_name: string;
  phone_hash: string;
  relationship: string;
  crop_before: string;
  observation: string;
  is_relative: boolean;
  agrees: boolean;
  assisted_entry: boolean;
  created_at: string;
}

export interface PacketRow {
  id: string;
  claim_id: string;
  version: number;
  pdf_sha256: string;
  ledger_head: string;
  storage_path: string;
  created_at: string;
}

export interface LedgerRow {
  seq: number;
  claim_id: string;
  event_canonical: string;
  prev_hash: string;
  hash: string;
  created_at: string;
}

export interface ClaimRow {
  id: string;
  claim_code: string;
  event_id: string;
  claimant_id: string;
  parcel_id: string | null;
  status: 'DRAFT' | 'COLLECTING' | 'SCORED' | 'IN_REVIEW' | 'DECIDED';
  completeness: number;
  band: ReadinessBand;
  evidence_state: Record<string, string>;
  flags: ClaimFlag[];
  custom_weights: Record<string, number> | null;
  decision_outcome: string | null;
  decision_reason: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface ClaimListItem extends ClaimRow {
  claimant: ClaimantRow | null;
  parcel: ParcelRow | null;
  event: EventRow | null;
  attestation_count: number;
  packet_count: number;
  latest_packet_id: string | null;
  waiting_days: number;
}

export interface ScoreDetail {
  completeness: number;
  band: ReadinessBand;
  gaps: string[];
  uncertainties: ClaimFlag[];
  weights_used: Record<string, number>;
}

export interface ClaimBundle {
  claim: ClaimRow;
  event: EventRow | null;
  claimant: ClaimantRow | null;
  parcel: ParcelRow | null;
  evidence: EvidenceRow[];
  attestations: AttestationRow[];
  score_detail: ScoreDetail;
  packets: PacketRow[];
  ledger_rows: LedgerRow[];
  overlapping_parcels: ParcelRow[];
}

export interface GeneratedInvite {
  id: string | null;
  label: string;
  role: 'neighbour' | 'official';
  token: string;
  code: string;
  attest_url: string;
  full_url: string;
  expires_at: string;
}

export interface InviteInfo {
  valid: boolean;
  used: boolean;
  expired: boolean;
  role: 'neighbour' | 'official';
  claim_code: string;
  farmer_display: string;
  district: string;
  event_title: string;
}

export interface VerifyPacketResponse {
  packet_id: string;
  claim_code: string;
  version: number;
  pdf_sha256: string;
  created_at: string;
  ledger_verification: {
    valid: boolean;
    broken_seq: number | null;
    expected_hash: string | null;
    actual_hash: string | null;
    total_events: number;
  };
  timeline: Array<{
    seq: number;
    event_type: string;
    prev_hash: string;
    hash: string;
    created_at: string;
    tampered: boolean;
  }>;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      `Cannot reach BIFROST API at ${API_BASE_URL}. Ensure the FastAPI server is running.`
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail.map((d: { msg: string }) => d.msg).join('; ');
      }
    } catch {
      // keep fallback HTTP error text
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<{ ok: boolean }> {
  return requestJson('/health');
}

export function getEvents(): Promise<EventRow[]> {
  return requestJson('/events');
}

export function createEvent(payload: {
  title: string;
  event_type: EventType;
  start_date: string;
  end_date: string;
  district: string;
  area_geojson?: Record<string, unknown> | null;
}): Promise<EventRow> {
  return requestJson('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getClaims(): Promise<ClaimListItem[]> {
  return requestJson('/claims');
}

export function createClaim(payload: {
  event_id: string;
  name_synthetic: string;
  phone_masked?: string;
  tenure_type: TenureType;
  assisted_entry?: boolean;
  consent_recorded: boolean;
  tenure_doc_present?: boolean | null;
}): Promise<ClaimBundle> {
  return requestJson('/claims', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getClaim(id: string): Promise<ClaimBundle> {
  return requestJson(`/claims/${encodeURIComponent(id)}`);
}

export function saveParcel(
  claimId: string,
  geojson: Record<string, unknown>,
  source: ParcelSource = 'drawn'
): Promise<ClaimBundle> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/parcel`, {
    method: 'PUT',
    body: JSON.stringify({ geojson, source }),
  });
}

export function analyseClaim(claimId: string): Promise<ClaimBundle> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/analyse`, {
    method: 'POST',
  });
}

export function updateWeights(
  claimId: string,
  customWeights: Record<string, number>
): Promise<{ score_detail: ScoreDetail; claim_bundle: ClaimBundle }> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/weights`, {
    method: 'POST',
    body: JSON.stringify({ custom_weights: customWeights }),
  });
}

export function createInvites(claimId: string): Promise<{
  claim_id: string;
  claim_code: string;
  invites: GeneratedInvite[];
}> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/invites`, {
    method: 'POST',
  });
}

export function getInviteInfo(token: string): Promise<InviteInfo> {
  return requestJson(`/attest/${encodeURIComponent(token)}`);
}

export function submitAttestation(
  token: string,
  payload: {
    code: string;
    attester_name: string;
    phone: string;
    relationship: string;
    crop_before: string;
    observation: string;
    is_relative: boolean;
    agrees?: boolean;
    assisted_entry?: boolean;
  }
): Promise<{
  ok: boolean;
  claim_id: string;
  claim_code: string;
  role: 'neighbour' | 'official';
  score_detail: ScoreDetail;
}> {
  return requestJson(`/attest/${encodeURIComponent(token)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function generatePacket(claimId: string): Promise<{
  packet: PacketRow;
  download_path: string;
  verify_url: string;
}> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/packet`, {
    method: 'POST',
  });
}

export function getPacketDownloadUrl(packetId: string): string {
  return `${API_BASE_URL}/packets/${encodeURIComponent(packetId)}/download`;
}

export function recordDecision(
  claimId: string,
  outcome: string,
  reason: string
): Promise<ClaimBundle> {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/decision`, {
    method: 'POST',
    body: JSON.stringify({
      decision_outcome: outcome,
      decision_reason: reason,
    }),
  });
}

export function verifyPacket(packetId: string): Promise<VerifyPacketResponse> {
  return requestJson(`/verify/${encodeURIComponent(packetId)}`);
}

export function devTamper(
  claimId: string
): Promise<{ tampered: boolean; seq: number; claim_code: string }> {
  return requestJson(`/dev/tamper/${encodeURIComponent(claimId)}`, {
    method: 'POST',
  });
}

export function devRestore(
  claimId: string
): Promise<{ restored: boolean; restored_seqs: number[]; claim_code: string }> {
  return requestJson(`/dev/restore/${encodeURIComponent(claimId)}`, {
    method: 'POST',
  });
}
