import * as THREE from "three";
import { SceneResourceScope } from "./SceneResourceManager";
import type { QualityProfile } from "./QualityManager";

export interface V3MaterialKit {
  brushedAluminum: THREE.MeshStandardMaterial;
  anodizedTitanium: THREE.MeshStandardMaterial;
  titaniumCold: THREE.MeshStandardMaterial;
  brassCopper: THREE.MeshStandardMaterial;
  opticalGlass: THREE.MeshPhysicalMaterial;
  industrialRubber: THREE.MeshStandardMaterial;
  laserScaleRing: THREE.MeshStandardMaterial;
  spectralCore: THREE.MeshBasicMaterial;
  cadEdgeLine: THREE.LineBasicMaterial;
  sectionPlane: THREE.Plane;
  envMap: THREE.Texture;
  scope: SceneResourceScope;
}

function buildCompactStudioEnv(
  renderer: THREE.WebGLRenderer,
  scope: SceneResourceScope
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x23252d);

  const geo = new THREE.PlaneGeometry(1, 1);
  const panels: Array<[[number, number, number], [number, number, number], [number, number, number], number]> = [
    [[0, 7, 2], [Math.PI / 2, 0, 0], [10, 7, 1], 0xfff6e5], // Warm Jiangnan morning sky key
    [[-8, 2, -3], [0, Math.PI / 2, 0], [8, 5, 1], 0xd5dfec], // Cool titanium rim
    [[8, -2, 3], [0, -Math.PI / 2, 0], [7, 4, 1], 0xd29c64], // Bronze industrial bounce
    [[0, -5, -7], [0, 0, 0], [12, 2, 1], 0x8d67ec],          // Subtle violet optical strip
  ];
  const mats: THREE.Material[] = [];
  for (const [pos, rot, scale, color] of panels) {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  geo.dispose();
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  scope.onDispose(() => rt.dispose());
  return rt.texture;
}

function buildLaserScaleTexture(scope: SceneResourceScope): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512; // Halved vs V2 (4x less decoded RAM)
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#9C9E9A";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#18191D";
  ctx.fillStyle = "#18191D";
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";

  const ticks = 72;
  for (let i = 0; i < ticks; i++) {
    const x = (i / ticks) * 512;
    const major = i % 6 === 0;
    ctx.lineWidth = major ? 1.6 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, major ? 20 : 10);
    ctx.moveTo(x, 64);
    ctx.lineTo(x, major ? 44 : 54);
    ctx.stroke();
    if (major) {
      ctx.fillText(`${(i * 5).toString().padStart(3, "0")}°`, x + 9, 36);
    }
  }

  const tex = scope.trackTex(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createV3MaterialKit(
  renderer: THREE.WebGLRenderer,
  profile: QualityProfile
): V3MaterialKit {
  const scope = new SceneResourceScope();
  const envMap = buildCompactStudioEnv(renderer, scope);
  const loader = new THREE.TextureLoader();

  const loadTex = (url: string, repX = 2, repY = 2) => {
    const t = scope.trackTex(loader.load(url));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.generateMipmaps = true;
    return t;
  };

  const brushedAlbedo = loadTex("/textures/brushed-metal/albedo.png", 2, 2);
  const brushedRough = loadTex("/textures/brushed-metal/roughness.png", 2, 2);
  const copperTex = loadTex("/textures/copper/brushed.png", 2, 1);
  const scaleTex = buildLaserScaleTexture(scope);
  const sectionPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

  const brushedAluminum = scope.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6d8d4,
      map: brushedAlbedo,
      roughnessMap: brushedRough,
      metalness: 0.88,
      roughness: 0.29,
      envMap,
      envMapIntensity: 1.3,
    })
  );

  const anodizedTitanium = scope.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262830,
      roughnessMap: brushedRough,
      metalness: 0.72,
      roughness: 0.44,
      envMap,
      envMapIntensity: 1.05,
    })
  );

  const titaniumCold = scope.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xadb1ae,
      map: brushedAlbedo,
      metalness: 0.9,
      roughness: 0.24,
      envMap,
      envMapIntensity: 1.4,
    })
  );

  const brassCopper = scope.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2935d,
      map: copperTex,
      metalness: 0.9,
      roughness: 0.25,
      envMap,
      envMapIntensity: 1.35,
    })
  );

  const opticalGlass = scope.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9d2ff,
      metalness: 0.04,
      roughness: 0.07,
      ior: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transmission: profile.enableTransmission ? 0.78 : 0,
      thickness: 0.6,
      transparent: true,
      opacity: profile.enableTransmission ? 0.94 : 0.64,
      envMap,
      envMapIntensity: 1.55,
    })
  );

  const industrialRubber = scope.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15161a,
      metalness: 0.04,
      roughness: 0.88,
      envMap,
      envMapIntensity: 0.35,
    })
  );

  const laserScaleRing = scope.trackMat(
    new THREE.MeshStandardMaterial({
      map: scaleTex,
      metalness: 0.82,
      roughness: 0.31,
      envMap,
      envMapIntensity: 1.25,
    })
  );

  const spectralCore = scope.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xaf8aff,
      transparent: true,
      opacity: 0.88,
    })
  );

  const cadEdgeLine = scope.trackMat(
    new THREE.LineBasicMaterial({
      color: 0x151515,
      transparent: true,
      opacity: 0.72,
    })
  );

  return {
    brushedAluminum,
    anodizedTitanium,
    titaniumCold,
    brassCopper,
    opticalGlass,
    industrialRubber,
    laserScaleRing,
    spectralCore,
    cadEdgeLine,
    sectionPlane,
    envMap,
    scope,
  };
}
