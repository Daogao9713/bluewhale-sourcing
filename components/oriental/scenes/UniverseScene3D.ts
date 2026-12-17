import * as THREE from "three";
import type { OrientalMaterialKit } from "../materials/pbrMaterials";
import type { PerformanceProfile } from "../experience/PerformanceManager";

export interface UniverseRig {
  group: THREE.Group;
  update: (opts: { elapsed: number; localProgress: number; reducedMotion: boolean }) => void;
  dispose: () => void;
}

const ATMOSPHERE_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAG = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.2);
    vec3 col = mix(vec3(0.47, 0.32, 0.84), vec3(0.93, 0.62, 0.27), fresnel * 0.35);
    gl_FragColor = vec4(col, fresnel * 0.68);
  }
`;

export function buildUniverseScene3D(
  kit: OrientalMaterialKit,
  profile: PerformanceProfile
): UniverseRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // 1. GPU Starfield Particle System (depth distributed)
  const starCount = profile.starCount;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 6 + Math.random() * 18;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xe4e6ea,
      size: 0.055,
      transparent: true,
      opacity: 0.72,
    })
  );
  const starField = new THREE.Points(starGeo, starMat);
  group.add(starField);

  // 2. Mechanical Planet Core (Rock-Metallic Surface + Exposed Titanium Lattice)
  const planetGroup = new THREE.Group();
  group.add(planetGroup);

  const coreMesh = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(1.55, 4)),
    kit.anodizedTitanium
  );
  planetGroup.add(coreMesh);

  // Exposed Mechanical Structural Ring Cage around the planet
  const cageGeo = trackGeo(new THREE.IcosahedronGeometry(1.62, 1));
  const cageEdges = trackGeo(new THREE.EdgesGeometry(cageGeo));
  const cageLines = new THREE.LineSegments(
    cageEdges,
    trackMat(
      new THREE.LineBasicMaterial({
        color: 0xb07846,
        transparent: true,
        opacity: 0.48,
      })
    )
  );
  planetGroup.add(cageLines);

  // Custom GLSL Fresnel Atmospheric Rim
  const atmoMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  const atmosphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.74, 48, 36)),
    atmoMat
  );
  planetGroup.add(atmosphere);

  // InstancedMesh Industrial Surface Light Nodes (Amber & Violet)
  const nodeCount = profile.tier === "mobile" ? 48 : 110;
  const nodeGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.035, 0.035));
  const nodeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xed9f45 }));
  const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nodeCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
    const r = 1.58;
    dummy.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
    dummy.lookAt(0, 0, 0);
    dummy.updateMatrix();
    nodesMesh.setMatrixAt(i, dummy.matrix);
  }
  nodesMesh.instanceMatrix.needsUpdate = true;
  planetGroup.add(nodesMesh);

  // 3. Giant Inclined Planetary Mechanical Orbits (rhyming with Armillary rings)
  const orbitCopper = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.65, 0.025, 12, 96)),
    kit.brassCopper
  );
  orbitCopper.rotation.set(Math.PI / 2.6, 0.3, 0);
  group.add(orbitCopper);

  const orbitPurple = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.15, 0.014, 10, 96)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaf8aff,
        transparent: true,
        opacity: 0.55,
      })
    )
  );
  orbitPurple.rotation.set(Math.PI / 3.4, -0.45, 0.2);
  group.add(orbitPurple);

  const update: UniverseRig["update"] = ({
    elapsed,
    localProgress,
    reducedMotion,
  }) => {
    if (!reducedMotion) {
      planetGroup.rotation.y = elapsed * 0.08;
      orbitCopper.rotation.z = elapsed * 0.05;
      orbitPurple.rotation.z = -elapsed * 0.04;
      starField.rotation.y = elapsed * 0.015;
    }
    const scale = 0.85 + localProgress * 0.25;
    planetGroup.scale.setScalar(scale);
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
