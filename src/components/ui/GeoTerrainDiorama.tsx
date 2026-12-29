import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type HazardMode = 'flood' | 'fire';

const SLAB_SIZE = 4.6;
const HALF_SLAB = SLAB_SIZE / 2;
const SEGMENTS = 48;
const BASE_Y = -0.48;

// Highlighted parcel center in world (x, z) coordinates
const TARGET_CENTER = { x: 0.42, z: 0.12 };

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Shared procedural terrain height function:
 * - Curving river valley across the central-eastern flank
 * - Elevated upland ridge on the opposite north-west corner
 */
function terrainHeight(x: number, z: number): number {
  const riverCenterZ = -0.22 + 0.52 * Math.sin(x * 0.78 + 0.35);
  const distToChannel = Math.abs(z - riverCenterZ);
  const channelDip = -0.26 * Math.exp(-(distToChannel * distToChannel) / 0.56);

  // Opposite elevated ridge corner (-x, -z)
  const dxRidge = x + 1.48;
  const dzRidge = z + 1.42;
  const uplandRidge = 0.48 * Math.exp(-(dxRidge * dxRidge + dzRidge * dzRidge) / 2.15);

  // Secondary gentle terrace (+x, +z)
  const dxTerrace = x - 1.55;
  const dzTerrace = z - 1.55;
  const southTerrace = 0.18 * Math.exp(-(dxTerrace * dxTerrace + dzTerrace * dzTerrace) / 1.9);

  // Subtle natural micro-undulation
  const micro = 0.025 * Math.sin(x * 2.4 + z * 1.7) * Math.cos(z * 2.1 - x * 0.9);

  return 0.04 + channelDip + uplandRidge + southTerrace + micro;
}

/**
 * Generates high-DPI daylight architectural farmland patchwork texture
 * with muted crop fields, subtle river bed shading, and one emerald target parcel.
 */
function createFarmlandTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base muted sage-soil ground
  ctx.fillStyle = '#D7E2CF';
  ctx.fillRect(0, 0, size, size);

  const worldToPx = (wx: number, wz: number): [number, number] => [
    ((wx + HALF_SLAB) / SLAB_SIZE) * size,
    ((wz + HALF_SLAB) / SLAB_SIZE) * size,
  ];

  // Grid of agricultural parcels across the slab
  const cols = 7;
  const rows = 7;
  const cellW = size / cols;
  const cellH = size / rows;

  const palette = [
    '#A7C4A0',
    '#B8CFA8',
    '#94B88F',
    '#D9D5BE',
    '#8EB897',
    '#C4D6B0',
    '#9EC4A4',
  ];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = (r * 13 + c * 7) % palette.length;
      const x = c * cellW + 4;
      const y = r * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;

      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, w, h);

      // Subtle crop-row micro-texture
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      const step = 12;
      for (let line = step; line < (r % 2 === 0 ? h : w); line += step) {
        ctx.beginPath();
        if (r % 2 === 0) {
          ctx.moveTo(x + 4, y + line);
          ctx.lineTo(x + w - 4, y + line);
        } else {
          ctx.moveTo(x + line, y + 4);
          ctx.lineTo(x + line, y + h - 4);
        }
        ctx.stroke();
      }

      // Clean white parcel bund divider
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
    }
  }

  // Subtle river silt corridor along terrain channel
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 80; i += 1) {
    const wx = -HALF_SLAB + (i / 80) * SLAB_SIZE;
    const wz = -0.22 + 0.52 * Math.sin(wx * 0.78 + 0.35);
    const [px, py] = worldToPx(wx, wz);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.lineWidth = 98;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
  ctx.lineWidth = 52;
  ctx.stroke();
  ctx.restore();

  // Highlighted target parcel straddling channel edge & bench
  const [tx0, ty0] = worldToPx(-0.08, -0.38);
  const [tx1, ty1] = worldToPx(0.92, 0.62);
  const tw = tx1 - tx0;
  const th = ty1 - ty0;

  ctx.fillStyle = 'rgba(16, 185, 129, 0.38)';
  ctx.fillRect(tx0, ty0, tw, th);

  // Target parcel internal subplot cross-bunds
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tx0 + tw * 0.5, ty0 + 4);
  ctx.lineTo(tx0 + tw * 0.5, ty1 - 4);
  ctx.moveTo(tx0 + 4, ty0 + th * 0.5);
  ctx.lineTo(tx1 - 4, ty0 + th * 0.5);
  ctx.stroke();

  // Crisp bright Emerald (#059669) outer border + white inner accent
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 9;
  ctx.strokeRect(tx0, ty0, tw, th);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(tx0 + 5, ty0 + 5, tw - 10, th - 10);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Subtle stratified architectural plinth texture for the 4 sliced terrain side walls.
 */
function createStrataTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#CBD5E1');
  grad.addColorStop(0.28, '#B8C4D4');
  grad.addColorStop(0.65, '#94A3B8');
  grad.addColorStop(1, '#7C8BA1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(0, 34, 64, 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.fillRect(0, 82, 64, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.14,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.08)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds closed architectural side-walls matching every perimeter vertex of the sculpted top mesh.
 */
function buildTerrainSkirtGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushQuad = (
    x1: number,
    z1: number,
    y1: number,
    x2: number,
    z2: number,
    y2: number
  ) => {
    // Outward winding triangles
    positions.push(
      x1, y1, z1,
      x1, BASE_Y, z1,
      x2, y2, z2,

      x2, y2, z2,
      x1, BASE_Y, z1,
      x2, BASE_Y, z2
    );
    uvs.push(
      0, 0, 0, 1, 1, 0,
      1, 0, 0, 1, 1, 1
    );
  };

  for (let i = 0; i < SEGMENTS; i += 1) {
    const t0 = -HALF_SLAB + (i / SEGMENTS) * SLAB_SIZE;
    const t1 = -HALF_SLAB + ((i + 1) / SEGMENTS) * SLAB_SIZE;

    // Front (+Z)
    pushQuad(t0, HALF_SLAB, terrainHeight(t0, HALF_SLAB), t1, HALF_SLAB, terrainHeight(t1, HALF_SLAB));
    // Back (-Z)
    pushQuad(t1, -HALF_SLAB, terrainHeight(t1, -HALF_SLAB), t0, -HALF_SLAB, terrainHeight(t0, -HALF_SLAB));
    // Right (+X)
    pushQuad(HALF_SLAB, t1, terrainHeight(HALF_SLAB, t1), HALF_SLAB, t0, terrainHeight(HALF_SLAB, t0));
    // Left (-X)
    pushQuad(-HALF_SLAB, t0, terrainHeight(-HALF_SLAB, t0), -HALF_SLAB, t1, terrainHeight(-HALF_SLAB, t1));
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function TerrainFallbackSvg() {
  return (
    <div className="h-[360px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center space-y-3">
      <svg viewBox="0 0 240 150" className="w-48 h-32" aria-hidden="true">
        <polygon points="30,90 120,52 210,90 120,128" fill="#A7C4A0" stroke="#059669" strokeWidth="2.5" />
        <polygon points="30,90 120,128 120,142 30,104" fill="#CBD5E1" />
        <polygon points="210,90 120,128 120,142 210,104" fill="#94A3B8" />
        <path d="M55 82 Q120 100 185 78" fill="none" stroke="#0284C7" strokeWidth="14" strokeOpacity="0.65" />
        <circle cx="120" cy="24" r="6" fill="#0F172A" />
        <polygon points="120,28 96,86 144,86" fill="#0284C7" fillOpacity="0.18" />
      </svg>
      <div className="text-xs font-semibold text-[#0F172A]">
        Multi-Sensor Terrain Model (NDVI + SAR / FIRMS)
      </div>
      <p className="text-[11px] text-[#475569] max-w-xs">
        Interactive 3D canvas unavailable in this browser context; core evidence tools remain active.
      </p>
    </div>
  );
}

const STAGES = [
  { label: 'Pre-Event Crop', value: 15 },
  { label: 'Satellite Pass', value: 60 },
  { label: 'Reconstructed', value: 100 },
];

export default function GeoTerrainDiorama() {
  const [mode, setMode] = useState<HazardMode>('flood');
  const [timeline, setTimeline] = useState<number>(72);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<{ mode: HazardMode; timeline: number }>({
    mode: 'flood',
    timeline: 72,
  });

  useEffect(() => {
    liveRef.current = { mode, timeline };
  }, [mode, timeline]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      requestAnimationFrame(() => setWebglFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(container.clientWidth || 440, container.clientHeight || 310);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 440) / (container.clientHeight || 310),
      0.1,
      40
    );

    // Daylight Architectural Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.38);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(5.5, 8.5, 4.8);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.58);
    rimLight.position.set(-5.0, 4.0, -4.5);
    scene.add(rimLight);

    const dioramaRoot = new THREE.Group();
    scene.add(dioramaRoot);

    const disposables: { dispose: () => void }[] = [];

    // 1. Contact shadow beneath slab
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(6.1, 6.1);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = BASE_Y - 0.02;
    dioramaRoot.add(shadowMesh);
    disposables.push(shadowTex, shadowGeo, shadowMat);

    // 2. Sculpted 3D Terrain Top
    const terrainGeo = new THREE.PlaneGeometry(SLAB_SIZE, SLAB_SIZE, SEGMENTS, SEGMENTS);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i += 1) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, terrainHeight(vx, vz));
    }
    terrainGeo.computeVertexNormals();

    const farmlandTex = createFarmlandTexture();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: farmlandTex,
      roughness: 0.86,
      metalness: 0.02,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    dioramaRoot.add(terrainMesh);
    disposables.push(terrainGeo, farmlandTex, terrainMat);

    // 3. Solid Architectural Cross-Section Base Walls
    const skirtGeo = buildTerrainSkirtGeometry();
    const strataTex = createStrataTexture();
    const skirtMat = new THREE.MeshStandardMaterial({
      map: strataTex,
      roughness: 0.9,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });
    const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    dioramaRoot.add(skirtMesh);
    disposables.push(skirtGeo, strataTex, skirtMat);

    // Bottom plinth cap
    const bottomGeo = new THREE.PlaneGeometry(SLAB_SIZE, SLAB_SIZE);
    bottomGeo.rotateX(Math.PI / 2);
    const bottomMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
    const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
    bottomMesh.position.y = BASE_Y;
    dioramaRoot.add(bottomMesh);
    disposables.push(bottomGeo, bottomMat);

    // 4. Floodwater Surface (Mode: flood)
    const waterGeo = new THREE.PlaneGeometry(SLAB_SIZE - 0.04, SLAB_SIZE - 0.04, 34, 34);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.72,
      roughness: 0.16,
      metalness: 0.12,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    dioramaRoot.add(waterMesh);
    disposables.push(waterGeo, waterMat);

    // 5. Thermal Fire Anomaly Clusters (Mode: fire)
    const fireGroup = new THREE.Group();
    dioramaRoot.add(fireGroup);
    const fireCoords: [number, number][] = [
      [0.34, -0.02],
      [0.64, 0.26],
      [0.14, 0.36],
      [0.72, -0.18],
    ];
    const fireMeshes: { core: THREE.Mesh; ring: THREE.Mesh; phase: number }[] = [];
    const fireCoreGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const fireRingGeo = new THREE.RingGeometry(0.11, 0.22, 28);
    fireRingGeo.rotateX(-Math.PI / 2);
    const fireCoreMat = new THREE.MeshBasicMaterial({
      color: 0xea580c,
      transparent: true,
      opacity: 0.92,
    });
    const fireRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(fireCoreGeo, fireRingGeo, fireCoreMat, fireRingMat);

    fireCoords.forEach(([fx, fz], idx) => {
      const fy = terrainHeight(fx, fz) + 0.03;
      const core = new THREE.Mesh(fireCoreGeo, fireCoreMat);
      core.position.set(fx, fy, fz);
      const ring = new THREE.Mesh(fireRingGeo, fireRingMat);
      ring.position.set(fx, fy - 0.01, fz);
      fireGroup.add(core, ring);
      fireMeshes.push({ core, ring, phase: idx * 1.35 });
    });

    // 6. Stylized 3D Sentinel Satellite + Scanning Cone Beam
    const satGroup = new THREE.Group();
    dioramaRoot.add(satGroup);

    const busGeo = new THREE.BoxGeometry(0.26, 0.16, 0.22);
    const busMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.65,
    });
    const foilGeo = new THREE.BoxGeometry(0.27, 0.055, 0.23);
    const foilMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.75,
    });
    const wingGeo = new THREE.BoxGeometry(0.56, 0.018, 0.18);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.55,
    });
    const sensorGeo = new THREE.CylinderGeometry(0.05, 0.065, 0.08, 12);
    const sensorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.7,
    });
    disposables.push(busGeo, busMat, foilGeo, foilMat, wingGeo, wingMat, sensorGeo, sensorMat);

    const bus = new THREE.Mesh(busGeo, busMat);
    const foil = new THREE.Mesh(foilGeo, foilMat);
    foil.position.y = -0.025;
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.x = -0.44;
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.x = 0.44;
    const sensorPod = new THREE.Mesh(sensorGeo, sensorMat);
    sensorPod.position.y = -0.11;
    satGroup.add(bus, foil, leftWing, rightWing, sensorPod);

    // Translucent Scanning Cone (origin at cone apex -> oriented toward parcel)
    const beamHeight = 1.0;
    const beamGeo = new THREE.ConeGeometry(0.58, beamHeight, 32, 1, true);
    beamGeo.translate(0, -beamHeight / 2, 0);
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    dioramaRoot.add(beamMesh);
    disposables.push(beamGeo, beamMat);

    // Ground Scan Target Ring
    const scanRingGeo = new THREE.RingGeometry(0.46, 0.51, 36);
    scanRingGeo.rotateX(-Math.PI / 2);
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanRing = new THREE.Mesh(scanRingGeo, scanRingMat);
    scanRing.position.set(
      TARGET_CENTER.x,
      terrainHeight(TARGET_CENTER.x, TARGET_CENTER.z) + 0.025,
      TARGET_CENTER.z
    );
    dioramaRoot.add(scanRing);
    disposables.push(scanRingGeo, scanRingMat);

    // 7. Three 3D Witness Attestation Pins + Tether Lines
    const witnessGroup = new THREE.Group();
    dioramaRoot.add(witnessGroup);

    const pinSpecs = [
      { x: -0.78, z: 0.92, color: 0x059669, role: 'neighbour' },
      { x: 1.48, z: -0.72, color: 0x059669, role: 'neighbour' },
      { x: -1.25, z: -0.68, color: 0xf59e0b, role: 'official' },
    ];

    const stemGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8);
    const headGeo = new THREE.OctahedronGeometry(0.075, 0);
    const baseRingGeo = new THREE.RingGeometry(0.055, 0.085, 20);
    baseRingGeo.rotateX(-Math.PI / 2);
    disposables.push(stemGeo, headGeo, baseRingGeo);

    const targetGroundY = terrainHeight(TARGET_CENTER.x, TARGET_CENTER.z) + 0.04;
    const pinNodes: {
      holder: THREE.Group;
      baseY: number;
      lineMat: THREE.LineDashedMaterial;
      headMat: THREE.MeshStandardMaterial;
      stemMat: THREE.MeshBasicMaterial;
    }[] = [];

    pinSpecs.forEach((spec) => {
      const groundY = terrainHeight(spec.x, spec.z);
      const holder = new THREE.Group();
      holder.position.set(spec.x, groundY, spec.z);

      const stemMat = new THREE.MeshBasicMaterial({
        color: spec.role === 'official' ? 0x0f172a : spec.color,
        transparent: true,
        opacity: 0,
      });
      const headMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.color,
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.3,
        transparent: true,
        opacity: 0,
      });

      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.24;
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.52;
      const ring = new THREE.Mesh(baseRingGeo, stemMat);
      ring.position.y = 0.015;

      holder.add(stem, head, ring);
      witnessGroup.add(holder);

      const linePoints = [
        new THREE.Vector3(spec.x, groundY + 0.48, spec.z),
        new THREE.Vector3(TARGET_CENTER.x, targetGroundY + 0.06, TARGET_CENTER.z),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
      const lineMat = new THREE.LineDashedMaterial({
        color: spec.color,
        dashSize: 0.08,
        gapSize: 0.05,
        transparent: true,
        opacity: 0,
      });
      const tether = new THREE.Line(lineGeo, lineMat);
      tether.computeLineDistances();
      witnessGroup.add(tether);

      disposables.push(stemMat, headMat, lineGeo, lineMat);
      pinNodes.push({ holder, baseY: groundY, lineMat, headMat, stemMat });
    });

    // Camera Orbit State (clamped pitch 28° -> 60°, free azimuth, smooth damping)
    const MIN_PITCH = THREE.MathUtils.degToRad(28);
    const MAX_PITCH = THREE.MathUtils.degToRad(60);
    const CAMERA_RADIUS = 7.45;

    let targetAzimuth = THREE.MathUtils.degToRad(38);
    let currentAzimuth = targetAzimuth;
    let targetPitch = THREE.MathUtils.degToRad(38);
    let currentPitch = targetPitch;

    let isPointerDown = false;
    let lastX = 0;
    let lastY = 0;

    const canvasEl = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvasEl.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isPointerDown) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetAzimuth -= dx * 0.0075;
      targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, targetPitch + dy * 0.0055));
    };
    const onPointerUp = (e: PointerEvent) => {
      isPointerDown = false;
      if (canvasEl.hasPointerCapture(e.pointerId)) {
        canvasEl.releasePointerCapture(e.pointerId);
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointercancel', onPointerUp);

    // Responsive ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.round(entry.contentRect.width));
        const h = Math.max(240, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation Loop
    let rafId = 0;
    const startTime = performance.now();
    const targetVec = new THREE.Vector3(TARGET_CENTER.x, targetGroundY, TARGET_CENTER.z);

    const animate = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const { mode: activeMode, timeline: rawT } = liveRef.current;
      const tl = rawT / 100;

      // Calm idle breathing sway when not actively dragged
      const idleOffset = !isPointerDown ? Math.sin(elapsed * 0.42) * 0.08 : 0;
      currentAzimuth += (targetAzimuth - currentAzimuth) * 0.1;
      currentPitch += (targetPitch - currentPitch) * 0.1;

      const az = currentAzimuth + idleOffset;
      camera.position.set(
        CAMERA_RADIUS * Math.cos(currentPitch) * Math.sin(az),
        CAMERA_RADIUS * Math.sin(currentPitch) + 0.18,
        CAMERA_RADIUS * Math.cos(currentPitch) * Math.cos(az)
      );
      camera.lookAt(0, 0.05, 0);

      // Update Satellite Orbit & Nadir Orientation
      const orbitAngle = elapsed * 0.45 + tl * 1.4;
      const satX = 0.42 + Math.cos(orbitAngle) * 0.72;
      const satZ = 0.12 + Math.sin(orbitAngle) * 0.58;
      const satY = 1.98 + Math.sin(elapsed * 1.3) * 0.04;
      satGroup.position.set(satX, satY, satZ);
      satGroup.rotation.y = -orbitAngle + Math.PI / 2;

      // Update Scanning Cone Beam (>= 25%)
      const beamAlpha = smoothstep(0.25, 0.45, tl);
      const beamColor = activeMode === 'flood' ? 0x0284c7 : 0xf59e0b;
      beamMat.color.setHex(beamColor);
      beamMat.opacity = beamAlpha * (0.18 + 0.04 * Math.sin(elapsed * 3.0));
      beamMesh.visible = beamAlpha > 0.01;
      scanRingMat.color.setHex(beamColor);
      scanRingMat.opacity = beamAlpha * (0.4 + 0.15 * Math.sin(elapsed * 2.8));
      scanRing.visible = beamAlpha > 0.01;

      if (beamMesh.visible) {
        const originVec = new THREE.Vector3(satX, satY - 0.14, satZ);
        const dist = originVec.distanceTo(targetVec);
        beamMesh.position.copy(originVec);
        beamMesh.lookAt(targetVec);
        beamMesh.scale.set(1, 1, dist);
      }

      // Update Floodwater Surface vs FIRMS Thermal Anomalies
      if (activeMode === 'flood') {
        waterMesh.visible = true;
        fireGroup.visible = false;

        // Water level rises from dry channel floor (-0.28) to peak (-0.015) across timeline
        const floodRise = smoothstep(0.18, 0.92, tl);
        const waterLevel = -0.28 + floodRise * 0.265;
        const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < wPos.count; i += 1) {
          const wx = wPos.getX(i);
          const wz = wPos.getZ(i);
          const ripple =
            0.011 * Math.sin(wx * 3.2 + elapsed * 2.1) * Math.cos(wz * 3.0 + elapsed * 1.7);
          wPos.setY(i, waterLevel + ripple);
        }
        wPos.needsUpdate = true;
        waterGeo.computeVertexNormals();
        waterMat.opacity = 0.52 + floodRise * 0.24;
      } else {
        waterMesh.visible = false;
        const fireStrength = smoothstep(0.2, 0.55, tl);
        fireGroup.visible = fireStrength > 0.02;

        fireMeshes.forEach(({ core, ring, phase }) => {
          const pulse = (elapsed * 1.15 + phase) % 1;
          core.scale.setScalar(fireStrength * (0.85 + 0.25 * Math.sin(elapsed * 4 + phase)));
          ring.scale.setScalar(fireStrength * (0.65 + pulse * 1.4));
        });
        fireRingMat.opacity = fireStrength * 0.65;
      }

      // Update 3D Witness Attestation Pins (>= 65%)
      const witnessRise = smoothstep(0.65, 0.88, tl);
      witnessGroup.visible = witnessRise > 0.01;
      pinNodes.forEach((node, idx) => {
        const hover = Math.sin(elapsed * 2.2 + idx * 1.1) * 0.025 * witnessRise;
        node.holder.position.y = node.baseY - (1 - witnessRise) * 0.35 + hover;
        node.holder.scale.setScalar(Math.max(0.01, witnessRise));
        node.stemMat.opacity = witnessRise * 0.92;
        node.headMat.opacity = witnessRise;
        node.lineMat.opacity = witnessRise * 0.72;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);

      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  if (webglFailed) {
    return <TerrainFallbackSvg />;
  }

  const hasNdvi = timeline >= 10;
  const hasHazard = timeline >= 30;
  const hasWitnesses = timeline >= 65;

  return (
    <div className="flex flex-col w-full select-none">
      {/* Top Compact Bar */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="inline-flex items-center p-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setMode('flood')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
              mode === 'flood'
                ? 'bg-white text-[#0F172A] border border-[#CBD5E1] shadow-2xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Flood · SAR
          </button>
          <button
            type="button"
            onClick={() => setMode('fire')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
              mode === 'fire'
                ? 'bg-white text-[#0F172A] border border-[#CBD5E1] shadow-2xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Fire · FIRMS
          </button>
        </div>

        <span className="font-mono text-[10px] text-[#475569] tracking-tight">
          Drag to rotate
        </span>
      </div>

      {/* 3D WebGL Diorama Viewport */}
      <div
        ref={hostRef}
        className="relative h-[265px] sm:h-[300px] w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D geospatial claim reconstruction terrain"
      />

      {/* Bottom Compact Reconstruction Bar */}
      <div className="mt-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 shadow-2xs space-y-2">
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={100}
            value={timeline}
            aria-label="Disaster claim reconstruction timeline"
            onChange={(e) => setTimeline(Number(e.target.value))}
            className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-[#E2E8F0] ${
              mode === 'flood' ? 'accent-[#0284C7]' : 'accent-[#D97706]'
            }`}
          />
          <span className="font-mono text-[11px] font-bold text-[#0F172A] w-9 text-right shrink-0">
            {timeline}%
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          {STAGES.map((stage) => {
            const isActive = Math.abs(timeline - stage.value) <= 18;
            return (
              <button
                key={stage.label}
                type="button"
                onClick={() => setTimeline(stage.value)}
                className={`font-medium transition-colors ${
                  isActive
                    ? 'text-[#0F172A] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {stage.label}
              </button>
            );
          })}
        </div>

        <div className="pt-1.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          <span className={hasNdvi ? 'text-[#059669] font-semibold' : 'text-slate-400'}>
            ● NDVI Baseline
          </span>
          <span
            className={
              hasHazard
                ? mode === 'flood'
                  ? 'text-[#0284C7] font-semibold'
                  : 'text-[#D97706] font-semibold'
                : 'text-slate-400'
            }
          >
            ● {mode === 'flood' ? 'SAR Water' : 'FIRMS Thermal'}
          </span>
          <span className={hasWitnesses ? 'text-[#0F172A] font-semibold' : 'text-slate-400'}>
            ● 3 Witness Pins · SHA-256
          </span>
        </div>
      </div>
    </div>
  );
}
