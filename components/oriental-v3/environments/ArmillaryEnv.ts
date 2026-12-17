import * as THREE from "three";
import { SceneResourceScope } from "../core/SceneResourceManager";
import type { V3MaterialKit } from "../core/materialsV3";

export type CadModeV3 = "solid" | "translucent" | "cad" | "section";

export interface EnvInstance {
  group: THREE.Group;
  update: (opts: {
    elapsed: number;
    localProgress: number;
    explode: number;
    cadMode: CadModeV3;
    pointerX: number;
    pointerY: number;
    reducedMotion: boolean;
  }) => boolean; // returns true if visual state changed and needs redraw
  dispose: () => void;
}

/**
 * V3.0 Optimized Armillary Optical Assembly:
 * - Uses InstancedMesh for 12 hex bolts & 8 stiffening ribs (cuts ~18 draw calls)
 * - Deliberate resting orientation instead of continuous 360° turntable rotation
 * - Proper GPU disposal via SceneResourceScope
 */
export function buildArmillaryEnv(kit: V3MaterialKit): EnvInstance {
  const scope = new SceneResourceScope();
  const group = new THREE.Group();
  const edgeLines: THREE.LineSegments[] = [];

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    withCad = true
  ) => {
    scope.trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
    if (withCad) {
      const edges = scope.trackGeo(new THREE.EdgesGeometry(geo, 24));
      const line = new THREE.LineSegments(edges, kit.cadEdgeLine);
      line.visible = false;
      mesh.add(line);
      edgeLines.push(line);
    }
    return mesh;
  };

  // Outer Laser-Engraved Meridian Ring (reduced radial segments: 48 vs 96)
  const outerRingGroup = new THREE.Group();
  group.add(outerRingGroup);

  const meridian = addMesh(
    new THREE.CylinderGeometry(2.58, 2.58, 0.22, 48, 1, true),
    kit.laserScaleRing,
    outerRingGroup
  );
  meridian.rotation.x = Math.PI / 2;

  addMesh(
    new THREE.TorusGeometry(2.58, 0.042, 10, 56),
    kit.titaniumCold,
    outerRingGroup
  ).position.z = 0.11;
  addMesh(
    new THREE.TorusGeometry(2.58, 0.042, 10, 56),
    kit.titaniumCold,
    outerRingGroup
  ).position.z = -0.11;

  // InstancedMesh: 4 Bearing Lock Nuts (single draw call)
  const nutGeo = scope.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 6));
  const nutInst = new THREE.InstancedMesh(nutGeo, kit.brassCopper, 4);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.updateMatrix();
    nutInst.setMatrixAt(i, dummy.matrix);
  }
  nutInst.instanceMatrix.needsUpdate = true;
  outerRingGroup.add(nutInst);

  // Ecliptic Brass Ring + InstancedMesh 8 Stiffening Ribs
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.set(Math.PI / 3.1, Math.PI / 6, 0);
  group.add(eclipticGroup);

  addMesh(
    new THREE.TorusGeometry(2.18, 0.05, 10, 56),
    kit.brassCopper,
    eclipticGroup
  );

  const ribGeo = scope.trackGeo(new THREE.BoxGeometry(0.11, 0.038, 0.12));
  const ribInst = new THREE.InstancedMesh(ribGeo, kit.titaniumCold, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0);
    dummy.rotation.set(0, 0, a);
    dummy.updateMatrix();
    ribInst.setMatrixAt(i, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  eclipticGroup.add(ribInst);

  // Inner Horizon Ring
  const horizonGroup = new THREE.Group();
  horizonGroup.rotation.x = Math.PI / 2;
  group.add(horizonGroup);
  addMesh(
    new THREE.TorusGeometry(1.78, 0.038, 10, 48),
    kit.anodizedTitanium,
    horizonGroup
  );

  // Central Optical Spectrometer Core (explodable along Z)
  const opticalCore = new THREE.Group();
  opticalCore.rotation.z = -Math.PI / 14;
  group.add(opticalCore);

  const barrel = addMesh(
    new THREE.CylinderGeometry(0.92, 0.96, 1.32, 32, 1, true),
    kit.anodizedTitanium,
    opticalCore
  );
  barrel.rotation.x = Math.PI / 2;

  addMesh(
    new THREE.TorusGeometry(0.95, 0.05, 10, 40),
    kit.industrialRubber,
    opticalCore,
    false
  ).position.z = 0.12;

  // Front Flange + InstancedMesh 12 Hex Socket Bolts (single draw call!)
  const frontFlangeGroup = new THREE.Group();
  frontFlangeGroup.position.z = 0.68;
  opticalCore.add(frontFlangeGroup);

  addMesh(
    new THREE.TorusGeometry(0.92, 0.06, 10, 40),
    kit.brushedAluminum,
    frontFlangeGroup
  );

  const boltGeo = scope.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 6));
  const boltsInst = new THREE.InstancedMesh(boltGeo, kit.brassCopper, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.06);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    boltsInst.setMatrixAt(i, dummy.matrix);
  }
  boltsInst.instanceMatrix.needsUpdate = true;
  frontFlangeGroup.add(boltsInst);

  // Primary Coated Optical Lens
  const frontLens = addMesh(
    new THREE.SphereGeometry(0.82, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.34),
    kit.opticalGlass,
    opticalCore,
    false
  );
  frontLens.rotation.x = Math.PI / 2;
  frontLens.position.z = 0.4;

  // Rear Sensor Core & Beam
  const sensorGroup = new THREE.Group();
  sensorGroup.position.z = -0.74;
  opticalCore.add(sensorGroup);
  addMesh(
    new THREE.TorusGeometry(0.94, 0.055, 10, 40),
    kit.brassCopper,
    sensorGroup
  );
  addMesh(
    new THREE.OctahedronGeometry(0.24, 0),
    kit.spectralCore,
    sensorGroup,
    false
  );

  const beamGeo = scope.trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 5.8, 8));
  const beamMat = scope.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xaf8aff, transparent: true, opacity: 0.78 })
  );
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.rotation.x = Math.PI / 2;
  opticalCore.add(beam);

  const pbrMats = [
    kit.brushedAluminum,
    kit.anodizedTitanium,
    kit.titaniumCold,
    kit.brassCopper,
    kit.industrialRubber,
    kit.laserScaleRing,
  ];

  // Deliberate resting composition (no constant turntable spin!)
  const REST_ROT_Y = -0.42;
  const REST_ROT_X = 0.16;
  group.rotation.set(REST_ROT_X, REST_ROT_Y, 0);

  let prevExplode = -1;
  let prevMode: CadModeV3 | "" = "";

  const update: EnvInstance["update"] = ({
    elapsed,
    explode,
    cadMode,
    pointerX,
    pointerY,
    reducedMotion,
  }) => {
    let dirty = false;

    if (cadMode !== prevMode) {
      prevMode = cadMode;
      const isCad = cadMode === "cad";
      const isTrans = cadMode === "translucent";
      const isSec = cadMode === "section";
      for (const m of pbrMats) {
        m.transparent = isCad || isTrans;
        m.opacity = isCad ? 0.16 : isTrans ? 0.44 : 1.0;
        m.depthWrite = !isCad && !isTrans;
        m.clippingPlanes = isSec ? [kit.sectionPlane] : [];
      }
      kit.opticalGlass.clippingPlanes = isSec ? [kit.sectionPlane] : [];
      edgeLines.forEach((l) => (l.visible = isCad || isTrans));
      dirty = true;
    }

    if (Math.abs(explode - prevExplode) > 0.002) {
      prevExplode = explode;
      const e = Math.max(0, Math.min(1, explode));
      outerRingGroup.scale.setScalar(1 + e * 0.14);
      eclipticGroup.scale.setScalar(1 + e * 0.09);
      horizonGroup.scale.setScalar(1 + e * 0.05);
      frontFlangeGroup.position.z = 0.68 + e * 1.1;
      frontLens.position.z = 0.4 + e * 0.68;
      sensorGroup.position.z = -0.74 - e * 1.18;
      dirty = true;
    }

    // Gentle precision instrument response to pointer (settles smoothly)
    const targetY = REST_ROT_Y + pointerX * 0.18;
    const targetX = REST_ROT_X + pointerY * 0.12;
    const dy = targetY - group.rotation.y;
    const dx = targetX - group.rotation.x;
    if (Math.abs(dy) > 0.0008 || Math.abs(dx) > 0.0008) {
      group.rotation.y += dy * 0.08;
      group.rotation.x += dx * 0.08;
      dirty = true;
    }

    // Subtle calibration breathing on ecliptic ring only (not 360° spin)
    if (!reducedMotion) {
      const targetRingZ = Math.sin(elapsed * 0.25) * 0.12;
      if (Math.abs(targetRingZ - eclipticGroup.rotation.z) > 0.001) {
        eclipticGroup.rotation.z = targetRingZ;
        dirty = true;
      }
    }

    return dirty;
  };

  return {
    group,
    update,
    dispose: () => {
      scope.dispose();
    },
  };
}
