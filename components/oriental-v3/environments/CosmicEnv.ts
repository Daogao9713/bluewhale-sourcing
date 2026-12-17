import * as THREE from "three";
import { SceneResourceScope } from "../core/SceneResourceManager";
import type { V3MaterialKit } from "../core/materialsV3";
import type { QualityProfile } from "../core/QualityManager";

export interface CosmicEnvInstance {
  group: THREE.Group;
  update: (opts: {
    elapsed: number;
    localProgress: number;
    reducedMotion: boolean;
  }) => boolean;
  dispose: () => void;
}

/**
 * V3.0 Budgeted Cosmic Environment:
 * Pre-rendered deep-space panorama handles the nebula at zero GPU cost.
 * Three.js renders only the mechanical planet, Fresnel rim, and sparse stars.
 */
export function buildCosmicEnv(
  kit: V3MaterialKit,
  profile: QualityProfile
): CosmicEnvInstance {
  const scope = new SceneResourceScope();
  const group = new THREE.Group();

  // Lightweight starfield
  const count = profile.starCount;
  if (count > 0) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 6 + ((i * 1.618) % 1) * 14;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = scope.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = scope.trackMat(
      new THREE.PointsMaterial({ color: 0xe4e6ea, size: 0.05, transparent: true, opacity: 0.68 })
    );
    group.add(new THREE.Points(geo, mat));
  }

  // Simplified mechanical planet
  const planet = new THREE.Group();
  group.add(planet);

  const core = new THREE.Mesh(
    scope.trackGeo(new THREE.IcosahedronGeometry(1.5, 3)),
    kit.anodizedTitanium
  );
  planet.add(core);

  const cage = new THREE.LineSegments(
    scope.trackGeo(new THREE.EdgesGeometry(scope.trackGeo(new THREE.IcosahedronGeometry(1.56, 1)))),
    scope.trackMat(
      new THREE.LineBasicMaterial({ color: 0xb07846, transparent: true, opacity: 0.45 })
    )
  );
  planet.add(cage);

  // Inclined armillary orbits rhyming with Act 01
  const orbitBrass = new THREE.Mesh(
    scope.trackGeo(new THREE.TorusGeometry(2.55, 0.022, 8, 64)),
    kit.brassCopper
  );
  orbitBrass.rotation.set(Math.PI / 2.6, 0.3, 0);
  group.add(orbitBrass);

  const orbitViolet = new THREE.Mesh(
    scope.trackGeo(new THREE.TorusGeometry(3.05, 0.014, 8, 64)),
    scope.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xaf8aff, transparent: true, opacity: 0.5 })
    )
  );
  orbitViolet.rotation.set(Math.PI / 3.4, -0.45, 0.2);
  group.add(orbitViolet);

  const update: CosmicEnvInstance["update"] = ({
    elapsed,
    localProgress,
    reducedMotion,
  }) => {
    const scale = 0.88 + localProgress * 0.2;
    planet.scale.setScalar(scale);
    if (!reducedMotion) {
      planet.rotation.y = elapsed * 0.04;
      orbitBrass.rotation.z = elapsed * 0.025;
      orbitViolet.rotation.z = -elapsed * 0.02;
    }
    return !reducedMotion;
  };

  return {
    group,
    update,
    dispose: () => scope.dispose(),
  };
}
