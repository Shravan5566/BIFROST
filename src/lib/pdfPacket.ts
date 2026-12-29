import { jsPDF } from 'jspdf';
import type { EnrichedClaim } from '../context/AppContext';
import { canonicalize } from './ledger';
import { EVIDENCE_LABELS } from './scoring';

async function computePacketSha256(payload: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalize(payload));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface SealedPacketResult {
  packetHash: string;
  fileName: string;
}

export async function generateSealedPdfPacket(
  claim: EnrichedClaim,
  ledgerHeadHash: string,
  qrDataUrl?: string
): Promise<SealedPacketResult> {
  const generatedAt = new Date().toISOString();
  const packetPayload = {
    claimId: claim.id,
    version: 'v1.0-FH3',
    event: 'Sina River Floods (13-28 Sep 2025)',
    score: claim.scoreResult.score,
    band: claim.scoreResult.band,
    sarWaterSharePct: claim.sarWaterSharePct,
    ledgerHeadHash,
    generatedAt,
  };

  const packetHash = await computePacketSha256(packetPayload);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // Top 3px-equivalent spectral bar (Emerald -> Cyan -> Amber)
  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, 70, 2.5, 'F');
  doc.setFillColor(2, 132, 199);
  doc.rect(70, 0, 70, 2.5, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(140, 0, 70, 2.5, 'F');

  // Header
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('BIFROST • DRAFT CLAIM PACKET (FH-3)', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated: ${generatedAt} • Version: v1.0-FH3`, 14, 20);

  // Bold red-bordered disclaimer box
  doc.setDrawColor(220, 38, 38);
  doc.setLineWidth(0.7);
  doc.setFillColor(254, 242, 242);
  doc.rect(14, 24, 182, 11, 'FD');
  doc.setTextColor(220, 38, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    'NOT A DECISION OR PROOF OF OWNERSHIP — FOR AUTHORISED OFFICER REVIEW ONLY',
    105,
    31,
    { align: 'center' }
  );

  // Claim Metadata Strip
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 39, 182, 22, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Claim ID: ${claim.id}   |   Band: ${claim.scoreResult.band}`, 18, 46);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Event: Sina River Floods (13-28 Sep 2025)   |   Completeness: ${claim.scoreResult.score}%`,
    18,
    52
  );
  doc.text(
    `Claimant: ${claim.claimantLabel} (${claim.tenureType}) • ${claim.village} • ${claim.areaHectares} ha ${claim.crop}`,
    18,
    58
  );

  // 1. Evidence Present
  let y = 70;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(5, 150, 105);
  doc.text('1. Evidence Present', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);

  const presentItems = claim.scoreResult.breakdown.filter((b) => b.state === 'present');
  if (presentItems.length === 0) {
    doc.text('- None recorded yet.', 18, y);
    y += 5;
  } else {
    for (const item of presentItems) {
      doc.text(
        `- ${EVIDENCE_LABELS[item.key].en}: ${item.contribution}/${item.weight} pts`,
        18,
        y
      );
      y += 5;
    }
  }
  const latestSarPass = claim.sarPasses[claim.sarPasses.length - 1];
  const sarPassDate = latestSarPass?.date ?? '2025-09-30';
  doc.text(
    `- Sentinel-1 SAR: Share of parcel showing water on pass of ${sarPassDate}: ${claim.sarWaterSharePct}%`,
    18,
    y
  );
  y += 8;

  // 2. Missing Records / Gaps
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(220, 38, 38);
  doc.text('2. Missing Records / Gaps', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);

  const gapItems = claim.scoreResult.breakdown.filter(
    (b) => b.state === 'missing' || b.state === 'partial'
  );
  if (gapItems.length === 0 && !claim.scoreResult.blocked) {
    doc.text('- No missing evidence items or blocking flags.', 18, y);
    y += 5;
  } else {
    for (const item of gapItems) {
      doc.text(
        `- ${EVIDENCE_LABELS[item.key].en} (${item.state.toUpperCase()}): ${item.contribution}/${item.weight} pts`,
        18,
        y
      );
      y += 5;
    }
    if (claim.scoreResult.blocked) {
      doc.text(
        `- BLOCKING FLAG: ${claim.scoreResult.blockingReasons.join(', ')}`,
        18,
        y
      );
      y += 5;
    }
  }
  y += 4;

  // 3. Uncertainties & Limitations
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(217, 119, 6);
  doc.text('3. Uncertainties & Limitations', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  const cloudGaps = claim.ndviSeries.filter((p) => p.cloudMasked || p.ndvi === null).length;
  doc.text(
    `- Optical cloud cover masked ${cloudGaps} August dates (shown as gaps, never 0 NDVI).`,
    18,
    y
  );
  y += 5;
  doc.text('- Parcel boundary drawn by field volunteer, not official revenue survey.', 18, y);
  y += 5;
  doc.text('- Sentinel-1 SAR radar may miss standing water beneath tall crop canopy.', 18, y);
  y += 9;

  // 4. Officer Decision Sign-Off
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Officer Decision Sign-Off (Authorised Officer Decides)', 14, y);
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, 182, 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  if (claim.decisionOutcome) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Outcome: ${claim.decisionOutcome}`, 18, y + 8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Reason: ${(claim.decisionReason ?? '').slice(0, 82)}`, 18, y + 16);
    doc.text(`Decided At: ${claim.decidedAt ?? ''}   |   Signature: ____________________`, 18, y + 23);
  } else {
    doc.text('Officer Signature: ___________________________     Date: _______________', 18, y + 9);
    doc.text('Written Reason: ____________________________________________________________', 18, y + 20);
  }

  // Footer with QR Code + Hashes
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 246, 196, 246);

  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', 14, 250, 32, 32);
  } else {
    doc.rect(14, 250, 32, 32);
    doc.setFontSize(7);
    doc.text('QR VERIFY', 21, 267);
  }

  const verifyOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://bifrost-fh3.vercel.app';
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Verify URL: ${verifyOrigin}/verify/${claim.id}`, 52, 255);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Packet SHA-256: ${packetHash}`, 52, 263);
  doc.text(`Ledger Head:    ${ledgerHeadHash}`, 52, 270);
  doc.text('Solapur Sina River FH-3 Case File • INCURSION 2027', 52, 278);

  const fileName = `${claim.id}-draft-claim-packet.pdf`;
  doc.save(fileName);

  return { packetHash, fileName };
}
