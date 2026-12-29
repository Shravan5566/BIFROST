/**
 * Deterministic offscreen Canvas raster generator producing realistic
 * Sentinel-2 NDVI canopy greens, Sentinel-1 SAR shoreline floodwater masks,
 * and NASA FIRMS thermal burn-scar overlays clipped to parcel polygons.
 */

export interface ParcelRasterResult {
  bounds: [[number, number], [number, number]];
  ndviUrl: string;
  sarUrl: string;
  fireUrl: string;
}

function hash2d(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number): number {
  let val = 0;
  let amp = 0.52;
  let freq = 1;
  for (let i = 0; i < 4; i += 1) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 97);
    freq *= 2.08;
    amp *= 0.48;
  }
  return val;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

function isPointInPolygon(lat: number, lng: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Generates a subtle tileable monochrome Sentinel-1 SAR radar speckle grain texture.
 */
let cachedSpeckleUrl: string | null = null;
export function getSarSpeckleUrl(): string {
  if (cachedSpeckleUrl || typeof document === 'undefined') {
    return cachedSpeckleUrl ?? '';
  }
  const s = 144;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(s, s);
  const data = img.data;
  for (let y = 0; y < s; y += 1) {
    for (let x = 0; x < s; x += 1) {
      const idx = (y * s + x) * 4;
      const g = hash2d(x, y, 4219);
      const grain = Math.round(115 + (g - 0.5) * 90);
      data[idx] = grain;
      data[idx + 1] = grain + 4;
      data[idx + 2] = grain + 10;
      data[idx + 3] = 28;
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedSpeckleUrl = canvas.toDataURL('image/png');
  return cachedSpeckleUrl;
}

export function generateParcelRasters({
  polygon,
  seedKey,
  preFloodNdvi,
  sarWaterSharePct,
}: {
  polygon: [number, number][];
  seedKey: string;
  preFloodNdvi: number;
  sarWaterSharePct: number;
}): ParcelRasterResult {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const [lat, lng] of polygon) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const latSpan = Math.max(0.0005, maxLat - minLat);
  const lngSpan = Math.max(0.0005, maxLng - minLng);

  // Pad around parcel so subtle overflow water pockets match adjacent terrain
  const padLat = latSpan * 0.24;
  const padLng = lngSpan * 0.24;
  const sLat = minLat - padLat;
  const nLat = maxLat + padLat;
  const wLng = minLng - padLng;
  const eLng = maxLng + padLng;

  const bounds: [[number, number], [number, number]] = [
    [sLat, wLng],
    [nLat, eLng],
  ];

  if (typeof document === 'undefined' || polygon.length < 3) {
    return { bounds, ndviUrl: '', sarUrl: '', fireUrl: '' };
  }

  const SIZE = 260;
  const seed = hashString(seedKey);

  // Principal axes from polygon vertices for crop-row & bund alignment
  const p0 = polygon[0];
  const p1 = polygon[1] ?? polygon[0];
  const p3 = polygon[polygon.length - 1] ?? polygon[0];
  const axLng = p1[1] - p0[1];
  const axLat = p1[0] - p0[0];
  const ayLng = p3[1] - p0[1];
  const ayLat = p3[0] - p0[0];
  const det = axLng * ayLat - axLat * ayLng || 1e-12;

  const insideMask = new Uint8Array(SIZE * SIZE);
  const elevation = new Float32Array(SIZE * SIZE);
  const canopyField = new Float32Array(SIZE * SIZE);
  const uArr = new Float32Array(SIZE * SIZE);
  const vArr = new Float32Array(SIZE * SIZE);
  const insideElevations: number[] = [];

  for (let py = 0; py < SIZE; py += 1) {
    const lat = nLat - (py / (SIZE - 1)) * (nLat - sLat);
    for (let px = 0; px < SIZE; px += 1) {
      const lng = wLng + (px / (SIZE - 1)) * (eLng - wLng);
      const idx = py * SIZE + px;

      const dlng = lng - p0[1];
      const dlat = lat - p0[0];
      const u = (dlng * ayLat - dlat * ayLng) / det;
      const v = (axLng * dlat - axLat * dlng) / det;
      uArr[idx] = u;
      vArr[idx] = v;

      // Natural organic flood topography + slight cross-bund ridges dividing sub-plots
      const n1 = fbm(u * 3.8 + 1.2, v * 3.8 + 2.4, seed);
      const n2 = fbm(u * 10.5 + 4.1, v * 10.5 + 0.7, seed + 31);
      const bundU = Math.exp(-Math.pow((u - 0.52) * 32, 2)) * 0.19;
      const bundV = Math.exp(-Math.pow((v - 0.49) * 32, 2)) * 0.19;
      const rim =
        u >= 0 && u <= 1 && v >= 0 && v <= 1
          ? Math.max(0, 0.12 - Math.min(u, 1 - u, v, 1 - v) * 2.1)
          : 0.25;

      // Gentle floodplain slope toward east/south-east + natural pockets
      const basinSlope = 0.22 * (1 - u) + 0.14 * v;
      const elev = n1 * 0.58 + n2 * 0.22 + basinSlope + bundU + bundV + rim;
      elevation[idx] = elev;

      // Crop row texture & NDVI canopy variation
      const rowsWave = 0.5 + 0.5 * Math.sin(u * 125 + n2 * 4);
      const bundDry = Math.max(bundU, bundV) * 2.2;
      const vigor = preFloodNdvi + (n1 - 0.5) * 0.2 + (rowsWave - 0.5) * 0.08 - bundDry * 0.35;
      canopyField[idx] = vigor;

      if (isPointInPolygon(lat, lng, polygon)) {
        insideMask[idx] = 1;
        insideElevations.push(elev);
      }
    }
  }

  let waterThreshold = -Infinity;
  if (sarWaterSharePct > 0 && insideElevations.length > 0) {
    insideElevations.sort((a, b) => a - b);
    const targetIdx = Math.min(
      insideElevations.length - 1,
      Math.max(0, Math.round((insideElevations.length * sarWaterSharePct) / 100))
    );
    waterThreshold = insideElevations[targetIdx];
  }

  // 1. Pre-Flood Sentinel-2 NDVI Canvas
  const ndviCanvas = document.createElement('canvas');
  ndviCanvas.width = SIZE;
  ndviCanvas.height = SIZE;
  const ndviCtx = ndviCanvas.getContext('2d')!;
  const ndviImg = ndviCtx.createImageData(SIZE, SIZE);
  const nd = ndviImg.data;

  // 2. Post-Flood Sentinel-1 SAR Flood Canvas
  const sarCanvas = document.createElement('canvas');
  sarCanvas.width = SIZE;
  sarCanvas.height = SIZE;
  const sarCtx = sarCanvas.getContext('2d')!;
  const sarImg = sarCtx.createImageData(SIZE, SIZE);
  const sd = sarImg.data;

  // 3. Post-Fire NASA FIRMS + Burn Scar Canvas
  const fireCanvas = document.createElement('canvas');
  fireCanvas.width = SIZE;
  fireCanvas.height = SIZE;
  const fireCtx = fireCanvas.getContext('2d')!;
  const fireImg = fireCtx.createImageData(SIZE, SIZE);
  const fd = fireImg.data;

  const hotspots = [
    { u: 0.62, v: 0.36, r: 0.14 },
    { u: 0.74, v: 0.56, r: 0.16 },
    { u: 0.44, v: 0.64, r: 0.13 },
    { u: 0.56, v: 0.22, r: 0.1 },
  ];

  for (let py = 0; py < SIZE; py += 1) {
    for (let px = 0; px < SIZE; px += 1) {
      const idx = py * SIZE + px;
      const p4 = idx * 4;
      const inside = insideMask[idx] === 1;
      const elev = elevation[idx];
      const u = uArr[idx];
      const v = vArr[idx];

      // --- NDVI layer inside parcel ---
      if (inside) {
        const vig = Math.max(0.25, Math.min(0.88, canopyField[idx]));
        const t = (vig - 0.3) / 0.55;
        const bundMask =
          Math.exp(-Math.pow((u - 0.52) * 36, 2)) +
          Math.exp(-Math.pow((v - 0.49) * 36, 2));

        // Vibrant Sentinel-2 crop green with natural dry bund transparency
        nd[p4] = Math.round(74 - t * 50);
        nd[p4 + 1] = Math.round(170 + t * 42);
        nd[p4 + 2] = Math.round(62 - t * 18);
        nd[p4 + 3] = Math.round(Math.max(18, (132 + t * 44) * Math.max(0.2, 1 - bundMask)));
      }

      // --- SAR Flood layer (inside parcel + natural adjacent depression spillover) ---
      if (sarWaterSharePct > 0) {
        // Organic adjacent spillover pond in northeast/east depression matching real floodplain geometry
        const spillCenterDist = Math.hypot(u - 1.08, v - 0.18);
        const spillMask = !inside && sarWaterSharePct >= 40 && spillCenterDist < 0.26;
        const effectiveDepth = inside
          ? waterThreshold - elev
          : spillMask
          ? waterThreshold - 0.04 - elev - spillCenterDist * 0.42
          : -1;

        if (effectiveDepth > 0) {
          const isShoreline = effectiveDepth < 0.024;
          const depthNorm = Math.min(1, effectiveDepth / 0.24);
          const speckle = (hash2d(px, py, seed + 7) - 0.5) * 16;

          if (isShoreline) {
            // Crisp dark-cyan coastline rim around unflooded bunds & islands
            sd[p4] = 8;
            sd[p4 + 1] = 82;
            sd[p4 + 2] = 122;
            sd[p4 + 3] = inside ? 220 : 165;
          } else {
            // Rich Copernicus cyan-teal SAR floodwater
            sd[p4] = Math.max(0, Math.min(255, Math.round(28 - depthNorm * 18 + speckle)));
            sd[p4 + 1] = Math.max(0, Math.min(255, Math.round(182 - depthNorm * 42 + speckle)));
            sd[p4 + 2] = Math.max(0, Math.min(255, Math.round(218 - depthNorm * 22 + speckle)));
            sd[p4 + 3] = inside ? Math.round(185 + depthNorm * 35) : Math.round(150 * (1 - spillCenterDist * 2.5));
          }
        }
      }

      // --- NASA FIRMS Burn Scar + Thermal Hotspots layer ---
      if (inside) {
        const burnEdge = waterThreshold > -Infinity ? elev < waterThreshold + 0.05 : elev < 0.62;
        if (burnEdge) {
          fd[p4] = 18;
          fd[p4 + 1] = 20;
          fd[p4 + 2] = 26;
          fd[p4 + 3] = 175;
        }
        let maxHeat = 0;
        for (const hs of hotspots) {
          const d = Math.hypot(u - hs.u, v - hs.v) / hs.r;
          if (d < 1) {
            const heat = Math.pow(1 - d, 1.5);
            if (heat > maxHeat) maxHeat = heat;
          }
        }
        if (maxHeat > 0.08) {
          fd[p4] = Math.round(220 + maxHeat * 35);
          fd[p4 + 1] = Math.round(68 + maxHeat * 145);
          fd[p4 + 2] = Math.round(18 + maxHeat * 32);
          fd[p4 + 3] = Math.round(125 + maxHeat * 125);
        }
      }
    }
  }

  ndviCtx.putImageData(ndviImg, 0, 0);
  sarCtx.putImageData(sarImg, 0, 0);
  fireCtx.putImageData(fireImg, 0, 0);

  return {
    bounds,
    ndviUrl: ndviCanvas.toDataURL('image/png'),
    sarUrl: sarCanvas.toDataURL('image/png'),
    fireUrl: fireCanvas.toDataURL('image/png'),
  };
}
