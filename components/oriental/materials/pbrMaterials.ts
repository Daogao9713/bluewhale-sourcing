import * as THREE from "three";
import type { PerformanceProfile } from "../experience/PerformanceManager";

export interface OrientalMaterialKit {
  brushedAluminum: THREE.MeshStandardMaterial;
  anodizedTitanium: THREE.MeshStandardMaterial;
  titaniumCold: THREE.MeshStandardMaterial;
  brassCopper: THREE.MeshStandardMaterial;
  copperCoil: THREE.MeshStandardMaterial;
  opticalGlass: THREE.MeshPhysicalMaterial;
  industrialRubber: THREE.MeshStandardMaterial;
  laserScaleRing: THREE.MeshStandardMaterial;
  spectralCore: THREE.MeshBasicMaterial;
  cadEdgeLine: THREE.LineBasicMaterial;
  sectionPlane: THREE.Plane;
  envMap: THREE.Texture | null;
  dispose: () => void;
}

/**
 * Creates a procedural industrial studio environment map via PMREMGenerator
 * so metallic surfaces get realistic softbox reflections without external HDR files.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b1d24);

  const panels: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
    color: number;
  }> = [
    // Overhead softbox key
    { pos: [0, 8, 2], rot: [Math.PI / 2, 0, 0], scale: [12, 8, 1], color: 0xfff8ec },
    // Cool silver rim panel
    { pos: [-9, 2, -4], rot: [0, Math.PI / 2, 0], scale: [10, 6, 1], color: 0xd9e3f0 },
    // Warm copper industrial bounce
    { pos: [9, -2, 3], rot: [0, -Math.PI / 2, 0], scale: [9, 5, 1], color: 0xd9a874 },
    // Subtle spectral violet accent strip
    { pos: [0, -6, -8], rot: [0, 0, 0], scale: [14, 2.5, 1], color: 0x8e66f0 },
  ];

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const panelMats: THREE.Material[] = [];
  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: p.color,
      side: THREE.DoubleSide,
    });
    panelMats.push(mat);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }

  const rt = pmrem.fromScene(envScene, 0.035);
  planeGeo.dispose();
  panelMats.forEach((m) => m.dispose());
  pmrem.dispose();
  return rt.texture;
}

/** Generates a procedural laser-engraved degree scale texture for the armillary ring */
function createLaserScaleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#9A9D99";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle brushed streaks
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let y = 0; y < 128; y += 3) {
    ctx.fillRect(0, y, 1024, 1);
  }

  // Laser-engraved degree ticks (0..360)
  ctx.strokeStyle = "#1B1C20";
  ctx.fillStyle = "#1B1C20";
  ctx.font = "bold 18px monospace";
  ctx.textAlign = "center";

  const totalTicks = 72;
  for (let i = 0; i < totalTicks; i++) {
    const x = (i / totalTicks) * 1024;
    const isMajor = i % 6 === 0;
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, isMajor ? 42 : 22);
    ctx.moveTo(x, 128);
    ctx.lineTo(x, isMajor ? 86 : 106);
    ctx.stroke();

    if (isMajor) {
      const deg = (i * 5).toString().padStart(3, "0");
      ctx.fillText(`${deg}°`, x + 16, 70);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = 4;
  return tex;
}

export function createOrientalMaterialKit(
  renderer: THREE.WebGLRenderer,
  profile: PerformanceProfile
): OrientalMaterialKit {
  const envMap = createStudioEnvironment(renderer);
  const loader = new THREE.TextureLoader();

  const brushedAlbedo = loader.load("/textures/brushed-metal/albedo.png");
  brushedAlbedo.wrapS = brushedAlbedo.wrapT = THREE.RepeatWrapping;
  brushedAlbedo.repeat.set(3, 3);

  const brushedRough = loader.load("/textures/brushed-metal/roughness.png");
  brushedRough.wrapS = brushedRough.wrapT = THREE.RepeatWrapping;
  brushedRough.repeat.set(3, 3);

  const copperTex = loader.load("/textures/copper/brushed.png");
  copperTex.wrapS = copperTex.wrapT = THREE.RepeatWrapping;
  copperTex.repeat.set(3, 2);

  const scaleTex = createLaserScaleTexture();
  const sectionPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

  const brushedAluminum = new THREE.MeshStandardMaterial({
    color: 0xd8dad6,
    map: brushedAlbedo,
    roughnessMap: brushedRough,
    metalness: 0.88,
    roughness: 0.28,
    envMap,
    envMapIntensity: 1.35,
  });

  const anodizedTitanium = new THREE.MeshStandardMaterial({
    color: 0x262830,
    roughnessMap: brushedRough,
    metalness: 0.74,
    roughness: 0.42,
    envMap,
    envMapIntensity: 1.1,
  });

  const titaniumCold = new THREE.MeshStandardMaterial({
    color: 0xaeb2b0,
    map: brushedAlbedo,
    metalness: 0.9,
    roughness: 0.24,
    envMap,
    envMapIntensity: 1.45,
  });

  const brassCopper = new THREE.MeshStandardMaterial({
    color: 0xc2935d,
    map: copperTex,
    metalness: 0.9,
    roughness: 0.24,
    envMap,
    envMapIntensity: 1.4,
  });

  const copperCoil = new THREE.MeshStandardMaterial({
    color: 0xb07846,
    map: copperTex,
    metalness: 0.92,
    roughness: 0.22,
    envMap,
    envMapIntensity: 1.35,
  });

  const opticalGlass = new THREE.MeshPhysicalMaterial({
    color: 0xd9d2ff,
    metalness: 0.04,
    roughness: 0.06,
    ior: 1.52,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transmission: profile.enableTransmission ? 0.86 : 0,
    thickness: 0.75,
    transparent: true,
    opacity: profile.enableTransmission ? 0.95 : 0.62,
    envMap,
    envMapIntensity: 1.6,
  });

  const industrialRubber = new THREE.MeshStandardMaterial({
    color: 0x141519,
    metalness: 0.05,
    roughness: 0.86,
    envMap,
    envMapIntensity: 0.4,
  });

  const laserScaleRing = new THREE.MeshStandardMaterial({
    map: scaleTex,
    metalness: 0.82,
    roughness: 0.3,
    envMap,
    envMapIntensity: 1.3,
  });

  const spectralCore = new THREE.MeshBasicMaterial({
    color: 0xaf8aff,
    transparent: true,
    opacity: 0.9,
  });

  const cadEdgeLine = new THREE.LineBasicMaterial({
    color: 0x151515,
    transparent: true,
    opacity: 0.78,
  });

  const textures = [envMap, brushedAlbedo, brushedRough, copperTex, scaleTex];
  const materials = [
    brushedAluminum,
    anodizedTitanium,
    titaniumCold,
    brassCopper,
    copperCoil,
    opticalGlass,
    industrialRubber,
    laserScaleRing,
    spectralCore,
    cadEdgeLine,
  ];

  return {
    brushedAluminum,
    anodizedTitanium,
    titaniumCold,
    brassCopper,
    copperCoil,
    opticalGlass,
    industrialRubber,
    laserScaleRing,
    spectralCore,
    cadEdgeLine,
    sectionPlane,
    envMap,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
