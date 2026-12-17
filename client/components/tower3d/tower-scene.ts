import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Tòa Webie Tower dựng bằng Three.js (không cần file mô hình): mỗi tầng là một dải kính sáng đèn có sàn,
 * khung đứng và lam gỗ ở mặt trước; trên cùng là rooftop có pergola và dây đèn; xung quanh là khu phố lúc chạng vạng.
 * Chỉ chạy ở trình duyệt (import động trong tower-3d.tsx).
 */

export interface TowerLevel {
  id: number;
  /** Số tầng thật: âm là hầm, tầng cao nhất không đặt chỗ là rooftop */
  floorNumber: number;
  isBookable: boolean;
  isRoof: boolean;
}

export interface TowerSceneOptions {
  levels: TowerLevel[];
  reducedMotion: boolean;
  /** Dời tòa sang phải khung hình (0 = giữa, 0.2 = lệch 20% chiều rộng), dùng trên desktop khi chữ nằm bên trái */
  offsetX?: number;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
}

export interface TowerSceneHandle {
  setHighlighted: (id: number | null) => void;
  setOffsetX: (offset: number) => void;
  dispose: () => void;
}

const W = 9;
const D = 7;
const FLOOR_H = 3.4;
const LOBBY_H = 4.2;
const BASEMENT_H = 1.6;
const ROOF_H = 3.2;
const SLAB = 0.34;

const AMBER = new THREE.Color('#f59e0b');
const WARM_GLASS = new THREE.Color('#c9a77e');

interface Band {
  id: number;
  group: THREE.Group;
  glass: THREE.MeshStandardMaterial | null;
  outline: THREE.LineSegments;
  hit: THREE.Mesh;
  baseEmissive: number;
}

/** Số ngẫu nhiên có hạt giống để khu phố lần nào cũng giống nhau. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function windowTexture(seed: number, lit: number): THREE.CanvasTexture {
  const random = rng(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b1222';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) {
    for (let x = 3; x < 64; x += 8) {
      const r = random();
      if (r < lit) ctx.fillStyle = r < lit * 0.25 ? '#ffe2a8' : '#f7b45c';
      else ctx.fillStyle = '#18233a';
      ctx.fillRect(x, y, 4, 5);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,236,200,1)');
  g.addColorStop(0.25, 'rgba(255,200,120,0.55)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Đặt các thanh mảnh (khung kính, lam gỗ) bằng InstancedMesh cho nhẹ. */
function bars(geometry: THREE.BufferGeometry, material: THREE.Material, positions: THREE.Vector3[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const m = new THREE.Matrix4();
  positions.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function createTowerScene(canvas: HTMLCanvasElement, options: TowerSceneOptions): TowerSceneHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#7a4632', 95, 230);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);

  // Ánh sáng chạng vạng: trời cam phía tây, đất tối xanh navy
  scene.add(new THREE.HemisphereLight('#ffb27a', '#0b1020', 0.9));
  const sun = new THREE.DirectionalLight('#ff9a4d', 2.2);
  sun.position.set(-40, 18, 30);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#7d93c9', 0.5);
  fill.position.set(30, 25, -20);
  scene.add(fill);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  // ---------- Vật liệu dùng chung ----------
  const slabMat = track(new THREE.MeshStandardMaterial({ color: '#dfe3ea', roughness: 0.5, metalness: 0.05, emissive: '#3a3f4a', emissiveIntensity: 0.35 }));
  const mullionMat = track(new THREE.MeshStandardMaterial({ color: '#1c2230', roughness: 0.5, metalness: 0.4 }));
  const woodMat = track(new THREE.MeshStandardMaterial({ color: '#8b5a3a', roughness: 0.8 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: '#202838', roughness: 0.9 }));
  const plantMat = track(new THREE.MeshStandardMaterial({ color: '#2f5a3a', roughness: 0.9 }));
  const outlineMat = track(new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.95 }));
  const hitMat = track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  const glow = track(glowTexture());

  const tower = new THREE.Group();
  scene.add(tower);

  // ---------- Các tầng ----------
  const levels = [...options.levels].sort((a, b) => a.floorNumber - b.floorNumber);
  const bands: Band[] = [];
  let y = 0;
  levels.forEach((level, index) => {
    const isBasement = level.floorNumber < 0;
    const h = level.isRoof ? ROOF_H : isBasement ? BASEMENT_H : level.floorNumber === 1 ? LOBBY_H : FLOOR_H;
    const group = new THREE.Group();
    group.position.y = y;
    tower.add(group);

    // Sàn (rooftop có sàn dày hơn, hầm không có sàn nổi)
    if (!isBasement) {
      const slab = new THREE.Mesh(track(new THREE.BoxGeometry(W + 0.5, SLAB, D + 0.5)), slabMat);
      slab.position.y = SLAB / 2;
      group.add(slab);
    }

    let glass: THREE.MeshStandardMaterial | null = null;
    let baseEmissive = 0;
    if (!level.isRoof) {
      // Kính sáng đèn: mỗi tầng một độ sáng khác chút cho có sức sống
      baseEmissive = isBasement ? 0.12 : 0.16 + ((index * 37) % 10) / 70;
      glass = track(
        new THREE.MeshStandardMaterial({
          color: isBasement ? '#3a4152' : WARM_GLASS,
          emissive: isBasement ? '#4a3a2a' : '#ffae5c',
          emissiveIntensity: baseEmissive,
          roughness: 0.25,
          metalness: 0.35,
          transparent: true,
          opacity: 0.92,
        }),
      );
      const gh = h - (isBasement ? 0 : SLAB);
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(W - 0.2, gh, D - 0.2)), glass);
      box.position.y = (isBasement ? 0 : SLAB) + gh / 2;
      group.add(box);

      // Khung đứng quanh 4 mặt
      const mullions: THREE.Vector3[] = [];
      const mid = (isBasement ? 0 : SLAB) + gh / 2;
      for (let x = -W / 2 + 0.05; x <= W / 2; x += 1.12) {
        mullions.push(new THREE.Vector3(x, mid, D / 2 - 0.05), new THREE.Vector3(x, mid, -D / 2 + 0.05));
      }
      for (let z = -D / 2 + 1.1; z < D / 2; z += 1.1) {
        mullions.push(new THREE.Vector3(W / 2 - 0.05, mid, z), new THREE.Vector3(-W / 2 + 0.05, mid, z));
      }
      const m = bars(track(new THREE.BoxGeometry(0.14, gh, 0.14)), mullionMat, mullions);
      group.add(m);

      // Lam gỗ đứng ở mặt trước và mặt bên phải (trừ hầm và sảnh)
      if (!isBasement && level.floorNumber !== 1) {
        const louvers: THREE.Vector3[] = [];
        for (let x = -0.4; x <= 2.8; x += 0.42) louvers.push(new THREE.Vector3(x, mid, D / 2 + 0.2));
        for (let z = -2.4; z <= 0.4; z += 0.42) louvers.push(new THREE.Vector3(W / 2 + 0.2, mid, z));
        const l = bars(track(new THREE.BoxGeometry(0.12, gh, 0.22)), woodMat, louvers);
        group.add(l);
      }
    } else {
      buildRoof(group);
    }

    // Viền amber khi được chọn
    const edges = track(new THREE.EdgesGeometry(track(new THREE.BoxGeometry(W + 0.6, h, D + 0.6))));
    const outline = new THREE.LineSegments(edges, outlineMat);
    outline.position.y = h / 2;
    outline.visible = false;
    group.add(outline);

    // Khối vô hình để bắt chuột
    const hit = new THREE.Mesh(track(new THREE.BoxGeometry(W + 1, h, D + 1)), hitMat);
    hit.position.y = h / 2;
    hit.userData.levelId = level.id;
    group.add(hit);

    bands.push({ id: level.id, group, glass, outline, hit, baseEmissive });
    y += h;
  });
  const towerHeight = y;

  function buildRoof(group: THREE.Group) {
    // Lan can kính thấp
    const rail = track(new THREE.MeshStandardMaterial({ color: '#9fb4c8', transparent: true, opacity: 0.25, roughness: 0.1 }));
    const railGeo = track(new THREE.BoxGeometry(W + 0.4, 1.1, 0.05));
    const railSideGeo = track(new THREE.BoxGeometry(0.05, 1.1, D + 0.4));
    for (const z of [D / 2 + 0.2, -D / 2 - 0.2]) {
      const r = new THREE.Mesh(railGeo, rail);
      r.position.set(0, SLAB + 0.55, z);
      group.add(r);
    }
    for (const x of [W / 2 + 0.2, -W / 2 - 0.2]) {
      const r = new THREE.Mesh(railSideGeo, rail);
      r.position.set(x, SLAB + 0.55, 0);
      group.add(r);
    }
    // Pergola gỗ: 4 cột + dầm ngang
    const postGeo = track(new THREE.BoxGeometry(0.18, 2.6, 0.18));
    const px = [-1, 3.8];
    const pz = [-2.6, 2.6];
    for (const x of px)
      for (const z of pz) {
        const p = new THREE.Mesh(postGeo, woodMat);
        p.position.set(x, SLAB + 1.3, z);
        group.add(p);
      }
    const beamGeo = track(new THREE.BoxGeometry(0.12, 0.14, 5.6));
    for (let x = -1; x <= 3.85; x += 0.45) {
      const b = new THREE.Mesh(beamGeo, woodMat);
      b.position.set(x, SLAB + 2.65, 0);
      group.add(b);
    }
    // Quầy bar
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(3, 1, 0.7)), darkMat);
    bar.position.set(1.4, SLAB + 0.5, -2);
    group.add(bar);
    // Chậu cây
    const potGeo = track(new THREE.CylinderGeometry(0.35, 0.3, 0.6, 10));
    const leafGeo = track(new THREE.IcosahedronGeometry(0.75, 0));
    for (const [x, z] of [
      [-3.6, 2.6],
      [-3.6, -2.4],
      [-1.8, 2.8],
      [4, -2.8],
    ]) {
      const pot = new THREE.Mesh(potGeo, darkMat);
      pot.position.set(x, SLAB + 0.3, z);
      const leaf = new THREE.Mesh(leafGeo, plantMat);
      leaf.position.set(x, SLAB + 1.1, z);
      group.add(pot, leaf);
    }
    // Dây đèn: các đường võng giữa hai mép, mỗi bóng là một sprite phát sáng
    const bulbMat = track(new THREE.SpriteMaterial({ map: glow, color: '#ffe0a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const strands: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-W / 2, 3.1, -D / 2 + 0.5), new THREE.Vector3(W / 2, 3.1, -D / 2 + 1.5)],
      [new THREE.Vector3(-W / 2, 3.1, -0.5), new THREE.Vector3(W / 2, 3.1, 0.8)],
      [new THREE.Vector3(-W / 2, 3.1, D / 2 - 1.2), new THREE.Vector3(W / 2, 3.1, D / 2 - 0.2)],
    ];
    for (const [a, b] of strands) {
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const p = a.clone().lerp(b, t);
        p.y -= Math.sin(Math.PI * t) * 0.7;
        const s = new THREE.Sprite(bulbMat);
        s.position.copy(p);
        s.scale.setScalar(0.55);
        group.add(s);
      }
    }
  }

  // ---------- Mặt đất, đường, đèn đường ----------
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(400, 400)), track(new THREE.MeshStandardMaterial({ color: '#1a1f2c', roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  scene.add(ground);
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(400, 9)), track(new THREE.MeshStandardMaterial({ color: '#12151d', roughness: 0.95 })));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, D / 2 + 8);
  scene.add(road);
  const dashMat = track(new THREE.MeshBasicMaterial({ color: '#5b6070' }));
  const dashGeo = track(new THREE.PlaneGeometry(2.2, 0.16));
  for (let x = -120; x <= 120; x += 6) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.01, D / 2 + 8);
    scene.add(dash);
  }
  const lampMat = track(new THREE.SpriteMaterial({ map: glow, color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const poleGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 6));
  for (let x = -60; x <= 60; x += 12) {
    for (const z of [D / 2 + 3, D / 2 + 13]) {
      const pole = new THREE.Mesh(poleGeo, mullionMat);
      pole.position.set(x + (z > 10 ? 6 : 0), 2.25, z);
      const light = new THREE.Sprite(lampMat);
      light.position.set(x + (z > 10 ? 6 : 0), 4.6, z);
      light.scale.setScalar(2.2);
      scene.add(pole, light);
    }
  }

  // ---------- Khu phố xung quanh ----------
  const random = rng(7);
  const cityMats = [0.18, 0.28, 0.4].map((lit, i) => {
    const tex = track(windowTexture(11 + i * 31, lit));
    return track(new THREE.MeshStandardMaterial({ color: '#1b2438', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.9, map: tex, roughness: 0.9 }));
  });
  const roofMat = track(new THREE.MeshStandardMaterial({ color: '#141b2b', roughness: 1 }));
  // Vòng gần (trong tầm camera quay quanh) chỉ có nhà thấp để không che tòa; vòng xa có nhà cao làm nền.
  const addBuilding = (x: number, z: number, w: number, d: number, h: number, i: number) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * Math.max(w, d)) / 4, (uv.getY(k) * h) / 6);
    const mat = cityMats[i % cityMats.length];
    const building = new THREE.Mesh(geo, [mat, mat, roofMat, roofMat, mat, mat]);
    building.position.set(x, h / 2, z);
    scene.add(building);
  };
  for (let i = 0; i < 64; i++) {
    const near = i < 30;
    const angle = random() * Math.PI * 2;
    const dist = near ? 15 + random() * 32 : 100 + random() * 70;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    // chừa khoảng trống cho con đường trước tòa
    if (z > D / 2 + 1 && z < D / 2 + 15) continue;
    const w = 6 + random() * 9;
    const d = 6 + random() * 9;
    const h = near ? 3 + random() * (2 + dist * 0.1) : 18 + random() * 40;
    addBuilding(x, z, w, d, h, i);
  }

  // ---------- Camera + điều khiển ----------
  const target = new THREE.Vector3(0, towerHeight * 0.48, 0);
  camera.position.set(34, towerHeight * 0.72, 46);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = Math.PI * 0.32;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.rotateSpeed = 0.5;
  controls.autoRotate = !options.reducedMotion;
  controls.autoRotateSpeed = 0.5;
  controls.update();

  let offsetX = options.offsetX ?? 0;
  let width = 1;
  let height = 1;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Lùi camera trên màn hình hẹp để cả tòa lọt khung
    const fit = width / height < 1.2 ? 1.5 : 1;
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).add(dir.multiplyScalar(64 * fit));
    if (offsetX !== 0) camera.setViewOffset(width, height, -offsetX * width, 0, width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    dirty = true;
  }

  // ---------- Rê chuột / bấm ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hits = bands.map((b) => b.hit);
  let hoveredByPointer: number | null = null;
  let highlighted: number | null = null;
  let downAt: { x: number; y: number } | null = null;
  let pointerInside = false;

  function pick(event: PointerEvent): number | null {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hits, false)[0];
    return hit ? (hit.object.userData.levelId as number) : null;
  }

  function onMove(event: PointerEvent) {
    pointerInside = true;
    if (event.pointerType !== 'mouse') return;
    const id = pick(event);
    if (id !== hoveredByPointer) {
      hoveredByPointer = id;
      canvas.style.cursor = id === null ? 'grab' : 'pointer';
      options.onHover(id);
    }
  }
  function onLeave() {
    pointerInside = false;
    if (hoveredByPointer !== null) {
      hoveredByPointer = null;
      options.onHover(null);
    }
  }
  function onDown(event: PointerEvent) {
    downAt = { x: event.clientX, y: event.clientY };
    controls.autoRotate = false;
  }
  function onUp(event: PointerEvent) {
    if (!downAt) return;
    const moved = Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y);
    downAt = null;
    resumeAt = performance.now() + 6000;
    if (moved > 6) return;
    const id = pick(event);
    if (id !== null) options.onSelect(id);
  }
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';

  function applyHighlight() {
    for (const band of bands) {
      const on = band.id === highlighted;
      band.outline.visible = on;
      if (band.glass) {
        band.glass.emissive.set(on ? AMBER : band.glass.color.equals(WARM_GLASS) ? '#ffae5c' : '#4a3a2a');
        band.glass.emissiveIntensity = on ? 0.75 : band.baseEmissive;
      }
    }
    dirty = true;
  }

  // ---------- Vòng vẽ: dừng khi khung không hiện trên màn hình ----------
  let dirty = true;
  let visible = true;
  let frame = 0;
  let resumeAt = 0;
  controls.addEventListener('change', () => (dirty = true));
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loop();
  });
  observer.observe(canvas);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  function loop() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    frame = requestAnimationFrame(loop);
    if (!options.reducedMotion && !controls.autoRotate && !downAt && !pointerInside && performance.now() > resumeAt) controls.autoRotate = true;
    controls.update();
    if (dirty || controls.autoRotate) {
      renderer.render(scene, camera);
      dirty = false;
    }
  }
  const onVisibility = () => loop();
  document.addEventListener('visibilitychange', onVisibility);
  loop();

  return {
    setHighlighted(id) {
      if (id === highlighted) return;
      highlighted = id;
      applyHighlight();
    },
    setOffsetX(next) {
      if (next === offsetX) return;
      offsetX = next;
      resize();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}
