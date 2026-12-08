import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';

interface GlobalScrollArtworkProps {
  pinnedSectionRef: RefObject<HTMLElement | null>;
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Brand colours are passed to custom shaders as display-ready (no colour management). */
function rawColor(hex: number): THREE.Color {
  return new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
}

const BLUE = rawColor(0x2563eb);
const CYAN = rawColor(0x06b6d4);
const VIOLET = rawColor(0x7c3aed);

function varianceColor(u: number, out: THREE.Color): THREE.Color {
  return u < 0.5
    ? out.copy(BLUE).lerp(CYAN, u * 2)
    : out.copy(CYAN).lerp(VIOLET, (u - 0.5) * 2);
}

/* -------------------------------------------------------------------------- */
/*  Shaders                                                                   */
/* -------------------------------------------------------------------------- */

/** Liquid-glass blob: radius displaced by smooth noise, normals via finite differences. */
const GLASS_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uRadius;
  varying vec3 vN;
  varying vec3 vView;

  vec3 disp(vec3 dir) {
    float t = uTime;
    float n = sin(dir.x * 2.3 + t * 0.7) * sin(dir.y * 2.1 - t * 0.6) * sin(dir.z * 2.6 + t * 0.5);
    n += 0.5 * sin(dir.x * 4.1 - t * 0.9 + dir.y * 3.0) * sin(dir.z * 3.7 + t * 0.8);
    return dir * uRadius * (1.0 + uAmp * n);
  }

  void main() {
    vec3 dir = normalize(position);
    vec3 t1 = normalize(cross(dir, vec3(0.0, 1.0, 0.001)));
    vec3 t2 = normalize(cross(dir, t1));
    float e = 0.02;
    vec3 p0 = disp(dir);
    vec3 p1 = disp(normalize(dir + t1 * e));
    vec3 p2 = disp(normalize(dir + t2 * e));
    vec3 nrm = normalize(cross(p1 - p0, p2 - p0));
    if (dot(nrm, dir) < 0.0) nrm = -nrm;
    vN = normalize(normalMatrix * nrm);
    vec4 mv = modelViewMatrix * vec4(p0, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const GLASS_PALETTE = /* glsl */ `
  vec3 pal(float x) {
    vec3 a = vec3(0.145, 0.388, 0.922);
    vec3 b = vec3(0.024, 0.714, 0.831);
    vec3 c = vec3(0.486, 0.227, 0.929);
    x = abs(fract(x) * 2.0 - 1.0) * 2.0;
    return x < 1.0 ? mix(a, b, x) : mix(b, c, x - 1.0);
  }
`;

/** Translucent outer shell: Fresnel rim with a blue-cyan-violet iridescent sweep + specular glints. */
const GLASS_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vView;
  ${GLASS_PALETTE}
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(vView);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.4);
    vec3 L = normalize(vec3(-0.4, 0.7, 0.8));
    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 90.0);
    float spec2 = pow(max(dot(N, normalize(vec3(0.6, -0.3, 0.7) + V)), 0.0), 40.0) * 0.35;
    vec3 rim = pal(fres * 0.9 + N.x * 0.25 + N.y * 0.2 + uTime * 0.04);
    vec3 body = mix(vec3(0.90, 0.96, 1.0), vec3(0.72, 0.92, 1.0), 1.0 - ndv);
    vec3 col = mix(body, rim, clamp(fres * 1.25, 0.0, 1.0)) + vec3(spec + spec2);
    float a = (0.20 + fres * 0.62 + spec * 0.7 + spec2) * uOpacity;
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.96));
  }
`;

/** Soft glowing inner core seen through the glass. */
const CORE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vView;
  ${GLASS_PALETTE}
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(vView);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    vec3 c = mix(pal(uTime * 0.05 + 0.1 + N.y * 0.4), pal(0.55 + N.x * 0.3), 0.5);
    vec3 col = mix(c, vec3(1.0), pow(ndv, 3.0) * 0.55);
    float a = (0.55 + 0.3 * (1.0 - ndv)) * uOpacity;
    gl_FragColor = vec4(col, a);
  }
`;

/** Instanced shard / bird: wings flap by lifting wing-tip vertices; folded when assembled. */
const BIRD_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aDir;
  attribute float aF;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uShardScale;
  uniform float uBirdScale;
  varying vec3 vColor;
  varying vec3 vViewPos;
  varying float vF;

  void main() {
    vec3 f = normalize(aDir + vec3(0.0, 0.0, 0.0001));
    vec3 r = cross(vec3(0.0, 1.0, 0.0), f);
    if (length(r) < 0.001) r = vec3(1.0, 0.0, 0.0);
    r = normalize(r);
    vec3 u = cross(f, r);

    vec3 p = position;
    float flap = sin(uTime * 9.0 + aPhase) * aF;
    float w = abs(p.x);
    p.y += flap * w * 0.85 * step(0.2, w);
    p.z -= abs(flap) * w * 0.15;

    float s = mix(uShardScale, uBirdScale, smoothstep(0.0, 1.0, aF));
    vec3 world = aOffset + (r * p.x + u * p.y + f * p.z) * s;
    vec4 mv = modelViewMatrix * vec4(world, 1.0);
    vViewPos = mv.xyz;
    vColor = aColor;
    vF = aF;
    gl_Position = projectionMatrix * mv;
  }
`;

const BIRD_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying vec3 vViewPos;
  varying float vF;
  void main() {
    vec3 n = normalize(cross(dFdx(vViewPos), dFdy(vViewPos)));
    vec3 L = normalize(vec3(0.4, 0.8, 0.6));
    float diff = abs(dot(n, L));
    float rim = pow(1.0 - abs(dot(n, normalize(-vViewPos))), 2.0);
    vec3 glass = mix(vColor, vec3(1.0), 0.45);
    vec3 base = mix(glass, vColor, smoothstep(0.0, 1.0, vF));
    vec3 col = base * (0.62 + 0.5 * diff) + rim * 0.25;
    float a = mix(0.82, 0.95, vF) * uOpacity;
    gl_FragColor = vec4(col, a);
  }
`;

/** Stardust sparkle sprites that trail the cursor. */
const DUST_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uPx;
  varying float vA;
  varying vec3 vC;
  void main() {
    vA = aAlpha;
    vC = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPx * (10.0 / -mv.z);
  }
`;

const DUST_FRAG = /* glsl */ `
  varying float vA;
  varying vec3 vC;
  void main() {
    if (vA < 0.01) discard;
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    float core = smoothstep(0.5, 0.0, r);
    float cross = smoothstep(0.07, 0.0, min(abs(p.x), abs(p.y))) * smoothstep(0.5, 0.1, r) * 0.85;
    float a = clamp(core * 0.75 + cross, 0.0, 1.0) * vA;
    vec3 col = mix(vC, vec3(1.0), core * 0.35);
    gl_FragColor = vec4(col, a);
  }
`;

/* -------------------------------------------------------------------------- */
/*  Bird / shard geometry (local space: forward = +Z, wing span = X, up = Y)  */
/* -------------------------------------------------------------------------- */

function createBirdVertices(): Float32Array {
  const N: [number, number, number] = [0, 0, 0.75];
  const L: [number, number, number] = [-0.09, 0, -0.45];
  const R: [number, number, number] = [0.09, 0, -0.45];
  const K: [number, number, number] = [0, -0.14, -0.25];
  const T: [number, number, number] = [0, 0.1, -0.2];
  const triangles: [number, number, number][][] = [
    [N, L, T],
    [N, T, R],
    [N, K, L],
    [N, R, K],
    // left wing
    [[0, 0, 0.3], [-1.0, 0, -0.15], [0, 0, -0.45]],
    // right wing
    [[0, 0, 0.3], [1.0, 0, -0.15], [0, 0, -0.45]],
  ];
  const out: number[] = [];
  for (const tri of triangles) for (const v of tri) out.push(v[0], v[1], v[2]);
  return new Float32Array(out);
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * One continuous 3D hero artwork:
 *  - A liquid-glass core wrapped by orbiting glass shards.
 *  - Hovering scatters the shards like stardust and leaves a sparkle trail; they spring back.
 *  - Scrolling breaks the object apart and the shards take flight as a flocking bird swarm
 *    (boids: separation / alignment / cohesion), reassembling when scrolling back up.
 */
export const GlobalScrollArtwork = ({
  pinnedSectionRef,
}: GlobalScrollArtworkProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const container = containerRef.current;
    const mount = mountRef.current;
    if (!container || !mount) return;

    /* ---------------------------- renderer / scene ---------------------------- */
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setClearColor(0x000000, 0);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const FOV = 40;
    const CAM_DIST = 10;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    camera.position.set(0, 0, CAM_DIST);

    let halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST;
    let halfW = halfH;
    let isMobile = window.innerWidth < 900;
    let objCx = 0;
    let objCy = 0;
    let objScale = 1;

    const layout = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST;
      halfW = halfH * camera.aspect;
      isMobile = w < 900;
      const EXTENT = 2.85; // outer ring radius incl. jitter, in object units
      if (isMobile) {
        objCx = 0;
        objCy = -halfH * 0.3;
        objScale = Math.min(0.9, (halfW * 0.94) / EXTENT, (halfH * 0.62) / EXTENT);
      } else {
        objCx = halfW * 0.44;
        objCy = 0;
        objScale = Math.min(
          0.92,
          (halfW * 0.97 - objCx) / EXTENT,
          (halfH * 0.86) / EXTENT
        );
      }
    };
    layout();

    /* ------------------------------ glass core ------------------------------- */
    const group = new THREE.Group();
    scene.add(group);

    const sphereGeo = new THREE.IcosahedronGeometry(1, 20);
    const timeUniform = { value: 0 };
    const glassUniforms = {
      uTime: timeUniform,
      uAmp: { value: 0.085 },
      uRadius: { value: 1.3 },
      uOpacity: { value: 1 },
    };
    const coreUniforms = {
      uTime: timeUniform,
      uAmp: { value: 0.18 },
      uRadius: { value: 0.62 },
      uOpacity: { value: 1 },
    };
    const glassMat = new THREE.ShaderMaterial({
      uniforms: glassUniforms,
      vertexShader: GLASS_VERT,
      fragmentShader: GLASS_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const coreMat = new THREE.ShaderMaterial({
      uniforms: coreUniforms,
      vertexShader: GLASS_VERT,
      fragmentShader: CORE_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(sphereGeo, coreMat);
    coreMesh.renderOrder = 0;
    const glassMesh = new THREE.Mesh(sphereGeo, glassMat);
    glassMesh.renderOrder = 1;
    group.add(coreMesh, glassMesh);

    /* --------------------------- shards / birds (boids) ----------------------- */
    const COUNT = isMobile ? 240 : 520;
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const home = new Float32Array(COUNT * 3);
    const F = new Float32Array(COUNT); // 0 = assembled shard, 1 = free bird
    const thr = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);
    const colors = new Float32Array(COUNT * 3);
    const kind = new Uint8Array(COUNT); // 0 ring A, 1 ring B, 2 shell
    const theta0 = new Float32Array(COUNT);
    const omega = new Float32Array(COUNT);
    const ringR = new Float32Array(COUNT);
    const local = new Float32Array(COUNT * 3); // ring jitter offset or shell position

    const tiltA = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.95, 0, 0.35));
    const tiltB = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.55, 0, -0.5));

    const tmpColor = new THREE.Color();
    const GOLDEN = Math.PI * (3 - Math.sqrt(5));
    let shellIndex = 0;
    const shellCount = Math.floor(COUNT * 0.4);
    for (let i = 0; i < COUNT; i++) {
      const r = Math.random();
      kind[i] = r < 0.28 ? 0 : r < 0.6 ? 1 : 2;
      thr[i] = Math.random() * 0.72;
      phase[i] = Math.random() * Math.PI * 2;
      varianceColor(Math.random(), tmpColor);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;

      if (kind[i] === 2) {
        const y = 1 - ((shellIndex % shellCount) / Math.max(1, shellCount - 1)) * 2;
        const rr = Math.sqrt(Math.max(0, 1 - y * y));
        const phi = shellIndex * GOLDEN;
        const radius = 1.75 + (Math.random() - 0.5) * 0.25;
        local[i * 3] = Math.cos(phi) * rr * radius;
        local[i * 3 + 1] = y * radius;
        local[i * 3 + 2] = Math.sin(phi) * rr * radius;
        shellIndex++;
      } else {
        theta0[i] = Math.random() * Math.PI * 2;
        ringR[i] = kind[i] === 0 ? 2.2 : 2.7;
        omega[i] = (kind[i] === 0 ? 0.26 : -0.2) * (0.85 + Math.random() * 0.3);
        local[i * 3] = (Math.random() - 0.5) * 0.4;
        local[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
        local[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }
    }

    const tmpV = new THREE.Vector3();
    const computeHome = (i: number, t: number) => {
      if (kind[i] === 2) {
        tmpV.set(local[i * 3], local[i * 3 + 1], local[i * 3 + 2]);
      } else {
        const a = theta0[i] + omega[i] * t;
        const R = ringR[i];
        tmpV.set(
          Math.cos(a) * R + local[i * 3],
          local[i * 3 + 1],
          Math.sin(a) * R + local[i * 3 + 2]
        );
        tmpV.applyMatrix4(kind[i] === 0 ? tiltA : tiltB);
      }
      tmpV.applyMatrix4(group.matrixWorld);
      home[i * 3] = tmpV.x;
      home[i * 3 + 1] = tmpV.y;
      home[i * 3 + 2] = tmpV.z;
    };

    // Initial placement: shards start scattered and fly in to assemble the object.
    group.position.set(objCx, objCy, 0);
    group.scale.setScalar(objScale);
    group.updateMatrixWorld(true);
    for (let i = 0; i < COUNT; i++) {
      computeHome(i, 0);
      pos[i * 3] = home[i * 3] + (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = home[i * 3 + 1] + (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = home[i * 3 + 2] + (Math.random() - 0.5) * 4;
    }

    const birdGeo = new THREE.InstancedBufferGeometry();
    birdGeo.setAttribute('position', new THREE.BufferAttribute(createBirdVertices(), 3));
    const offsetAttr = new THREE.InstancedBufferAttribute(pos, 3);
    offsetAttr.setUsage(THREE.DynamicDrawUsage);
    const dirAttr = new THREE.InstancedBufferAttribute(vel, 3);
    dirAttr.setUsage(THREE.DynamicDrawUsage);
    const fAttr = new THREE.InstancedBufferAttribute(F, 1);
    fAttr.setUsage(THREE.DynamicDrawUsage);
    birdGeo.setAttribute('aOffset', offsetAttr);
    birdGeo.setAttribute('aDir', dirAttr);
    birdGeo.setAttribute('aF', fAttr);
    birdGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    birdGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
    birdGeo.instanceCount = COUNT;

    const birdMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: timeUniform,
        uShardScale: { value: 0.075 },
        uBirdScale: { value: 0.14 },
        uOpacity: { value: 1 },
      },
      vertexShader: BIRD_VERT,
      fragmentShader: BIRD_FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const birdMesh = new THREE.Mesh(birdGeo, birdMat);
    birdMesh.frustumCulled = false;
    birdMesh.renderOrder = 2;
    scene.add(birdMesh);

    /* ------------------------------ stardust trail --------------------------- */
    const DUST = 200;
    const dPos = new Float32Array(DUST * 3);
    const dVel = new Float32Array(DUST * 3);
    const dLife = new Float32Array(DUST);
    const dMax = new Float32Array(DUST).fill(1);
    const dSize = new Float32Array(DUST);
    const dAlpha = new Float32Array(DUST);
    const dColor = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) dPos[i * 3 + 2] = -50;

    const dustGeo = new THREE.BufferGeometry();
    const dPosAttr = new THREE.BufferAttribute(dPos, 3);
    dPosAttr.setUsage(THREE.DynamicDrawUsage);
    const dSizeAttr = new THREE.BufferAttribute(dSize, 1);
    dSizeAttr.setUsage(THREE.DynamicDrawUsage);
    const dAlphaAttr = new THREE.BufferAttribute(dAlpha, 1);
    dAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    const dColorAttr = new THREE.BufferAttribute(dColor, 3);
    dColorAttr.setUsage(THREE.DynamicDrawUsage);
    dustGeo.setAttribute('position', dPosAttr);
    dustGeo.setAttribute('aSize', dSizeAttr);
    dustGeo.setAttribute('aAlpha', dAlphaAttr);
    dustGeo.setAttribute('aColor', dColorAttr);
    const dustMat = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: pixelRatio } },
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    dustPoints.renderOrder = 3;
    scene.add(dustPoints);
    let dustCursor = 0;

    /* -------------------------------- pointer -------------------------------- */
    const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, active: false, speed: 0 };
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const ndc = new THREE.Vector2();
    const cursorWorld = new THREE.Vector3(999, 999, 0);
    let mxS = 0;
    let myS = 0;
    let hoverS = 0;

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!pointer.active) {
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
      }
      pointer.active = true;
      startLoop();
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    /* ------------------------------- main loop ------------------------------- */
    let rafId = 0;
    let last = performance.now();
    let t = 0;
    let bS = 0;
    let loaded = false;
    const tmpDir = new THREE.Vector3();

    const spawnDust = (wx: number, wy: number, vx: number, vy: number) => {
      const i = dustCursor;
      dustCursor = (dustCursor + 1) % DUST;
      // Place slightly in front of the scene (on the same camera ray).
      dPos[i * 3] = wx * 0.75 + (Math.random() - 0.5) * 0.12;
      dPos[i * 3 + 1] = wy * 0.75 + (Math.random() - 0.5) * 0.12;
      dPos[i * 3 + 2] = 2.5;
      dVel[i * 3] = vx + (Math.random() - 0.5) * 0.9;
      dVel[i * 3 + 1] = vy + (Math.random() - 0.5) * 0.9 - 0.2;
      dVel[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      dMax[i] = 0.8 + Math.random() * 0.9;
      dLife[i] = dMax[i];
      dSize[i] = 14 + Math.random() * 18;
      varianceColor(Math.random(), tmpColor);
      dColor[i * 3] = tmpColor.r;
      dColor[i * 3 + 1] = tmpColor.g;
      dColor[i * 3 + 2] = tmpColor.b;
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      /* Exit: leave with the pinned section, then stop rendering. */
      let exitOffset = 0;
      const pinnedEl = pinnedSectionRef.current;
      if (pinnedEl) {
        exitOffset = Math.max(0, vh - pinnedEl.getBoundingClientRect().bottom);
      }
      const exitFade = clamp(1 - exitOffset / (vh * 0.7), 0, 1);
      const baseOpacity = isMobile ? 0.6 : 1;
      container.style.transform = `translate3d(0, ${-exitOffset.toFixed(1)}px, 0)`;
      container.style.opacity = loaded ? (baseOpacity * exitFade).toFixed(3) : '0';
      if (exitFade <= 0.005) return; // fully gone: loop restarts on next scroll

      /* Scroll → break progress (smoothed). */
      const target = smoothstep(0.05, 0.85, window.scrollY / (vh * 0.95));
      bS += (target - bS) * (1 - Math.exp(-dt * 6));
      const b = bS;

      /* Cursor → world position on the object plane. */
      let cursorOn = false;
      let moveDist = 0;
      if (pointer.active) {
        ndc.set((pointer.x / vw) * 2 - 1, -((pointer.y / vh) * 2 - 1));
        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(plane, cursorWorld)) cursorOn = true;
        moveDist = Math.hypot(pointer.x - pointer.lastX, pointer.y - pointer.lastY);
        pointer.speed += (moveDist / dt - pointer.speed) * 0.25;
        mxS += ((pointer.x / vw - 0.5) - mxS) * 0.06;
        myS += ((pointer.y / vh - 0.5) - myS) * 0.06;
      } else {
        pointer.speed *= 0.9;
        mxS *= 0.97;
        myS *= 0.97;
      }
      const speedBoost = 0.55 + Math.min(pointer.speed / 1800, 1) * 0.8;

      /* Object transform (parallax tilt, breathing). */
      group.position.set(objCx, objCy, 0);
      group.rotation.set(0.18 + myS * 0.35, t * 0.2 + mxS * 0.6, 0.05 * Math.sin(t * 0.3));
      group.scale.setScalar(objScale * (1 + 0.025 * Math.sin(t * 0.9)));
      group.updateMatrixWorld(true);

      /* Glass core: hover swell, scroll break (shrink + fade as shards leave). */
      const objDist = cursorOn ? Math.hypot(cursorWorld.x - objCx, cursorWorld.y - objCy) : 99;
      hoverS += ((objDist < 2.6 * objScale ? 1 : 0) - hoverS) * Math.min(1, dt * 5);
      timeUniform.value = t;
      glassUniforms.uAmp.value = 0.085 + hoverS * 0.1 + b * 0.32;
      coreUniforms.uAmp.value = 0.18 + hoverS * 0.08 + b * 0.5;
      const coreScale = 1 - 0.92 * smoothstep(0.3, 0.95, b);
      glassMesh.scale.setScalar(coreScale);
      coreMesh.scale.setScalar(coreScale);
      const coreOpacity = 1 - smoothstep(0.35, 0.95, b);
      glassUniforms.uOpacity.value = coreOpacity;
      coreUniforms.uOpacity.value = coreOpacity;
      glassMesh.visible = coreMesh.visible = coreOpacity > 0.01;

      /* Flock goal wanders across the viewport and drifts with scroll. */
      const gx = halfW * (0.55 * Math.sin(0.21 * t + 0.5) + 0.12 * Math.sin(window.scrollY * 0.0012));
      const gy = halfH * 0.5 * Math.sin(0.27 * t);
      const gz = 1.2 * Math.sin(0.17 * t);
      const bx = halfW * 1.0;
      const by = halfH * 0.95;
      const bz = 3.2;

      const RS = 0.55;
      const RA = 1.6;
      const RC = 1.9;
      const RS2 = RS * RS;
      const RA2 = RA * RA;
      const RC2 = RC * RC;
      const CURSOR_R = 1.5;
      const FLEE_R = 1.7;

      /* Release factors. */
      for (let i = 0; i < COUNT; i++) F[i] = smoothstep(thr[i], thr[i] + 0.28, b);

      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        computeHome(i, t);
        const f = F[i];
        const ws = 1 - f;
        const px = pos[i3];
        const py = pos[i3 + 1];
        const pz = pos[i3 + 2];
        let vx = vel[i3];
        let vy = vel[i3 + 1];
        let vz = vel[i3 + 2];
        let ax = 0;
        let ay = 0;
        let az = 0;

        /* Spring back to the assembled shape (critically damped). */
        if (ws > 0.001) {
          let sx = (home[i3] - px) * 16 - vx * 7.5;
          let sy = (home[i3 + 1] - py) * 16 - vy * 7.5;
          let sz = (home[i3 + 2] - pz) * 16 - vz * 7.5;
          const sm = Math.hypot(sx, sy, sz);
          if (sm > 55) {
            const k = 55 / sm;
            sx *= k;
            sy *= k;
            sz *= k;
          }
          ax += sx * ws;
          ay += sy * ws;
          az += sz * ws;

          /* Stardust scatter around the cursor. */
          if (cursorOn) {
            const dx = px - cursorWorld.x;
            const dy = py - cursorWorld.y;
            const d = Math.hypot(dx, dy) + 1e-4;
            if (d < CURSOR_R) {
              const s = 1 - d / CURSOR_R;
              const push = 90 * s * s * speedBoost * ws;
              ax += (dx / d) * push + (-dy / d) * 35 * s * ws;
              ay += (dy / d) * push + (dx / d) * 35 * s * ws;
              az += (Math.sin(phase[i] * 7.3) * 0.5) * 60 * s * ws;
            }
          }
        }

        /* Burst outward from the object while releasing. */
        if (f > 0.001 && f < 0.999) {
          const rx = px - objCx;
          const ry = py - objCy;
          const rz = pz;
          const rl = Math.hypot(rx, ry, rz) + 1e-4;
          const burst = 9 * f * (1 - f) * 4;
          ax += (rx / rl) * burst;
          ay += (ry / rl) * burst;
          az += (rz / rl) * burst;
        }

        /* Boids for released birds. */
        if (f > 0.02) {
          let sepX = 0;
          let sepY = 0;
          let sepZ = 0;
          let aliX = 0;
          let aliY = 0;
          let aliZ = 0;
          let cohX = 0;
          let cohY = 0;
          let cohZ = 0;
          let nA = 0;
          let nC = 0;
          for (let j = 0; j < COUNT; j++) {
            if (j === i || F[j] < 0.35) continue;
            const j3 = j * 3;
            const dx = pos[j3] - px;
            const dy = pos[j3 + 1] - py;
            const dz = pos[j3 + 2] - pz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > RC2) continue;
            const d = Math.sqrt(d2) + 1e-5;
            if (d2 < RS2) {
              const w = 1 - d / RS;
              sepX -= (dx / d) * w;
              sepY -= (dy / d) * w;
              sepZ -= (dz / d) * w;
            }
            if (d2 < RA2) {
              aliX += vel[j3];
              aliY += vel[j3 + 1];
              aliZ += vel[j3 + 2];
              nA++;
            }
            cohX += pos[j3];
            cohY += pos[j3 + 1];
            cohZ += pos[j3 + 2];
            nC++;
          }
          let fx = sepX * 5.5;
          let fy = sepY * 5.5;
          let fz = sepZ * 5.5;
          if (nA > 0) {
            fx += (aliX / nA - vx) * 0.9;
            fy += (aliY / nA - vy) * 0.9;
            fz += (aliZ / nA - vz) * 0.9;
          }
          if (nC > 0) {
            fx += (cohX / nC - px) * 0.5;
            fy += (cohY / nC - py) * 0.5;
            fz += (cohZ / nC - pz) * 0.5;
          }
          // Wandering goal
          tmpDir.set(gx - px, gy - py, gz - pz);
          const gd = tmpDir.length();
          if (gd > 1) {
            fx += (tmpDir.x / gd) * 0.9;
            fy += (tmpDir.y / gd) * 0.9;
            fz += (tmpDir.z / gd) * 0.9;
          }
          // Gentle per-bird wander for variance
          fx += Math.sin(t * 0.9 + phase[i]) * 0.35;
          fy += Math.cos(t * 0.7 + phase[i] * 1.3) * 0.35;
          // Soft bounds
          if (px > bx) fx -= (px - bx) * 2.5;
          else if (px < -bx) fx -= (px + bx) * 2.5;
          if (py > by) fy -= (py - by) * 2.5;
          else if (py < -by) fy -= (py + by) * 2.5;
          if (pz > bz) fz -= (pz - bz) * 2.5;
          else if (pz < -bz) fz -= (pz + bz) * 2.5;
          // Flee the cursor
          if (cursorOn) {
            const dx = px - cursorWorld.x;
            const dy = py - cursorWorld.y;
            const d = Math.hypot(dx, dy) + 1e-4;
            if (d < FLEE_R) {
              const s = 1 - d / FLEE_R;
              fx += (dx / d) * 14 * s;
              fy += (dy / d) * 14 * s;
            }
          }
          ax += fx * f;
          ay += fy * f;
          az += fz * f;
        }

        vx += ax * dt;
        vy += ay * dt;
        vz += az * dt;

        /* Speed limits: birds cruise between min and max; everything is capped. */
        let sp = Math.hypot(vx, vy, vz);
        if (f > 0.35) {
          if (sp > 3.6) {
            const k = 3.6 / sp;
            vx *= k;
            vy *= k;
            vz *= k;
          } else if (sp < 1.4) {
            if (sp < 1e-4) {
              vx = Math.cos(phase[i]);
              vy = Math.sin(phase[i]);
              vz = 0;
              sp = 1;
            }
            const k = 1.4 / sp;
            vx *= k;
            vy *= k;
            vz *= k;
          }
        } else if (sp > 12) {
          const k = 12 / sp;
          vx *= k;
          vy *= k;
          vz *= k;
        }

        vel[i3] = vx;
        vel[i3 + 1] = vy;
        vel[i3 + 2] = vz;
        pos[i3] = px + vx * dt;
        pos[i3 + 1] = py + vy * dt;
        pos[i3 + 2] = pz + vz * dt;
      }

      offsetAttr.needsUpdate = true;
      dirAttr.needsUpdate = true;
      fAttr.needsUpdate = true;

      /* Stardust: emit along the cursor path, then integrate. */
      if (cursorOn && moveDist > 2 && exitFade > 0.3) {
        const unitsPerPx = (2 * halfH) / vh;
        const wvx = (pointer.x - pointer.lastX) / dt * unitsPerPx * 0.12;
        const wvy = -(pointer.y - pointer.lastY) / dt * unitsPerPx * 0.12;
        const n = Math.min(4, 1 + Math.floor(moveDist / 14));
        for (let k = 0; k < n; k++) spawnDust(cursorWorld.x, cursorWorld.y, wvx, wvy);
        dColorAttr.needsUpdate = true;
      }
      pointer.lastX = pointer.x;
      pointer.lastY = pointer.y;

      for (let i = 0; i < DUST; i++) {
        if (dLife[i] <= 0) {
          dAlpha[i] = 0;
          continue;
        }
        dLife[i] -= dt;
        const i3 = i * 3;
        dVel[i3 + 1] -= 0.9 * dt; // gentle fall
        dPos[i3] += dVel[i3] * dt;
        dPos[i3 + 1] += dVel[i3 + 1] * dt;
        dPos[i3 + 2] += dVel[i3 + 2] * dt;
        const life = Math.max(0, dLife[i] / dMax[i]);
        dAlpha[i] = life;
        dSize[i] *= 0.995;
      }
      dPosAttr.needsUpdate = true;
      dAlphaAttr.needsUpdate = true;
      dSizeAttr.needsUpdate = true;

      renderer.render(scene, camera);
      if (!document.hidden) rafId = window.requestAnimationFrame(tick);
    };

    function startLoop() {
      if (rafId || document.hidden) return;
      last = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    const onScroll = () => startLoop();
    const onResize = () => {
      layout();
      startLoop();
    };
    const onVisibility = () => {
      if (!document.hidden) startLoop();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    container.style.opacity = '0';
    startLoop();
    const loadTimer = window.setTimeout(() => {
      loaded = true;
    }, 60);

    return () => {
      window.clearTimeout(loadTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      sphereGeo.dispose();
      birdGeo.dispose();
      dustGeo.dispose();
      glassMat.dispose();
      coreMat.dispose();
      birdMat.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) mount.removeChild(canvas);
    };
  }, [pinnedSectionRef, reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        transition: 'opacity 0.5s ease-out',
        willChange: 'transform, opacity',
      }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      {failed && (
        <div className="liquid-glass-orb absolute right-[12%] top-1/2 h-72 w-72 -translate-y-1/2 rounded-full opacity-90" />
      )}
    </div>
  );
};
