import * as THREE from "three";
import type { OrientalMaterialKit } from "../materials/pbrMaterials";

export type CadDisplayMode = "solid" | "translucent" | "cad" | "section";

export interface ArmillaryRig {
  group: THREE.Group;
  update: (opts: {
    elapsed: number;
    explode: number; // 0..1
    mode: CadDisplayMode;
    reducedMotion: boolean;
  }) => void;
  dispose: () => void;
}

export function buildArmillaryAssembly(kit: OrientalMaterialKit): ArmillaryRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const edgeLines: THREE.LineSegments[] = [];
  const solidMeshes: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const addMachinedPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    addCadEdges = true
  ) => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
    solidMeshes.push(mesh);

    if (addCadEdges) {
      const edges = new THREE.EdgesGeometry(geo, 22);
      geometries.push(edges);
      const line = new THREE.LineSegments(edges, kit.cadEdgeLine);
      line.visible = false;
      mesh.add(line);
      edgeLines.push(line);
    }
    return mesh;
  };

  // =========================================================================
  // 1. OUTER ARMILLARY ASSEMBLY (3 Independent Rings + Bearings + Trunnions)
  // =========================================================================
  const outerRingGroup = new THREE.Group();
  group.add(outerRingGroup);

  // Outer Laser-Engraved Meridian Ring (hollow machined band)
  const meridianBand = addMachinedPart(
    new THREE.CylinderGeometry(2.62, 2.62, 0.24, 72, 1, true),
    kit.laserScaleRing,
    outerRingGroup
  );
  meridianBand.rotation.x = Math.PI / 2;

  // Front & rear bevel flanges on meridian ring
  addMachinedPart(
    new THREE.TorusGeometry(2.62, 0.045, 16, 96),
    kit.titaniumCold,
    outerRingGroup
  ).position.z = 0.12;
  addMachinedPart(
    new THREE.TorusGeometry(2.62, 0.045, 16, 96),
    kit.titaniumCold,
    outerRingGroup
  ).position.z = -0.12;

  // 4 Bearing Housings & Trunnion Lock Nuts at 90-deg intervals
  const bearingsGroup = new THREE.Group();
  outerRingGroup.add(bearingsGroup);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const housing = addMachinedPart(
      new THREE.CylinderGeometry(0.16, 0.18, 0.34, 16),
      kit.anodizedTitanium,
      bearingsGroup
    );
    housing.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0);
    housing.rotation.z = a + Math.PI / 2;

    // Brass lock nut
    const nut = addMachinedPart(
      new THREE.CylinderGeometry(0.11, 0.11, 0.42, 6),
      kit.brassCopper,
      bearingsGroup
    );
    nut.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0);
    nut.rotation.z = a + Math.PI / 2;
  }

  // Ecliptic Brass/Copper Ring with Stiffening Ribs
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.set(Math.PI / 3.1, Math.PI / 6, 0);
  group.add(eclipticGroup);

  addMachinedPart(
    new THREE.TorusGeometry(2.22, 0.055, 18, 96),
    kit.brassCopper,
    eclipticGroup
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = addMachinedPart(
      new THREE.BoxGeometry(0.12, 0.04, 0.14),
      kit.titaniumCold,
      eclipticGroup
    );
    rib.position.set(Math.cos(a) * 2.22, Math.sin(a) * 2.22, 0);
    rib.rotation.z = a;
  }

  // Inner Horizon Anodized Ring
  const horizonGroup = new THREE.Group();
  horizonGroup.rotation.x = Math.PI / 2;
  group.add(horizonGroup);

  addMachinedPart(
    new THREE.TorusGeometry(1.82, 0.042, 16, 84),
    kit.anodizedTitanium,
    horizonGroup
  );

  // =========================================================================
  // 2. INTERNAL PRECISION OPTICAL SPECTROMETER ASSEMBLY (Explodable along Z)
  // =========================================================================
  const opticalCore = new THREE.Group();
  opticalCore.rotation.z = -Math.PI / 14;
  group.add(opticalCore);

  // Main CNC Anodized Housing Barrel
  const barrel = addMachinedPart(
    new THREE.CylinderGeometry(0.94, 1.0, 1.4, 48, 1, true),
    kit.anodizedTitanium,
    opticalCore
  );
  barrel.rotation.x = Math.PI / 2;

  // Focusing Grip Ring (Industrial Rubber)
  const gripRing = addMachinedPart(
    new THREE.TorusGeometry(0.99, 0.055, 14, 64),
    kit.industrialRubber,
    opticalCore,
    false
  );
  gripRing.position.z = 0.15;

  // Front Retaining Flange + 12 Hex Socket Bolts
  const frontFlangeGroup = new THREE.Group();
  frontFlangeGroup.position.z = 0.72;
  opticalCore.add(frontFlangeGroup);

  addMachinedPart(
    new THREE.TorusGeometry(0.94, 0.065, 16, 64),
    kit.brushedAluminum,
    frontFlangeGroup
  );

  const boltsGroup = new THREE.Group();
  frontFlangeGroup.add(boltsGroup);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bolt = addMachinedPart(
      new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6),
      kit.brassCopper,
      boltsGroup
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.06);
  }

  // Multi-Element Optical Lenses
  const frontLens = addMachinedPart(
    new THREE.SphereGeometry(0.84, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.34),
    kit.opticalGlass,
    opticalCore,
    false
  );
  frontLens.rotation.x = Math.PI / 2;
  frontLens.position.z = 0.42;

  // 8-Blade Precision Iris Diaphragm
  const irisGroup = new THREE.Group();
  irisGroup.position.z = 0.08;
  opticalCore.add(irisGroup);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const blade = addMachinedPart(
      new THREE.BoxGeometry(0.52, 0.16, 0.025),
      kit.anodizedTitanium,
      irisGroup
    );
    blade.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0);
    blade.rotation.z = a + 0.65;
  }

  // Secondary Refractive Doublet Lens
  const midLens = addMachinedPart(
    new THREE.CylinderGeometry(0.74, 0.74, 0.16, 40),
    kit.opticalGlass,
    opticalCore,
    false
  );
  midLens.rotation.x = Math.PI / 2;
  midLens.position.z = -0.18;

  // Copper Electromagnetic Windings + Detection Cavity
  const coilGroup = new THREE.Group();
  coilGroup.position.z = -0.56;
  opticalCore.add(coilGroup);
  for (let i = 0; i < 4; i++) {
    const coil = addMachinedPart(
      new THREE.TorusGeometry(0.72, 0.032, 12, 48),
      kit.copperCoil,
      coilGroup,
      false
    );
    coil.position.z = -i * 0.07;
  }

  // Core Spectral Sensor Crystal & Rear Cap
  const sensorGroup = new THREE.Group();
  sensorGroup.position.z = -0.78;
  opticalCore.add(sensorGroup);

  addMachinedPart(
    new THREE.TorusGeometry(0.98, 0.06, 16, 64),
    kit.brassCopper,
    sensorGroup
  );
  const sensorCore = addMachinedPart(
    new THREE.OctahedronGeometry(0.28, 1),
    kit.spectralCore,
    sensorGroup,
    false
  );

  // Continuous Optical Laser Beam (The unifying light thread)
  const beamGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 6.2, 12));
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xaf8aff,
    transparent: true,
    opacity: 0.78,
  });
  const opticalBeam = new THREE.Mesh(beamGeo, beamMat);
  opticalBeam.rotation.x = Math.PI / 2;
  opticalCore.add(opticalBeam);

  // =========================================================================
  // UPDATE LOOP (Zero React state mutations)
  // =========================================================================
  const pbrMats = [
    kit.brushedAluminum,
    kit.anodizedTitanium,
    kit.titaniumCold,
    kit.brassCopper,
    kit.copperCoil,
    kit.industrialRubber,
    kit.laserScaleRing,
  ];

  const update: ArmillaryRig["update"] = ({
    elapsed,
    explode,
    mode,
    reducedMotion,
  }) => {
    // 1. Display Mode Switching (Solid / Translucent / CAD Edges / Section)
    const isCad = mode === "cad";
    const isTranslucent = mode === "translucent";
    const isSection = mode === "section";

    for (const m of pbrMats) {
      m.transparent = isTranslucent || isCad;
      m.opacity = isCad ? 0.14 : isTranslucent ? 0.42 : 1.0;
      m.depthWrite = !isCad && !isTranslucent;
      m.clippingPlanes = isSection ? [kit.sectionPlane] : [];
    }
    kit.opticalGlass.clippingPlanes = isSection ? [kit.sectionPlane] : [];

    for (const line of edgeLines) {
      line.visible = isCad || isTranslucent;
    }

    // 2. True Mechanical Explosion Sequence along Assembly Axes
    const e = Math.max(0, Math.min(1, explode));
    outerRingGroup.scale.setScalar(1 + e * 0.14);
    eclipticGroup.scale.setScalar(1 + e * 0.1);
    horizonGroup.scale.setScalar(1 + e * 0.06);

    frontFlangeGroup.position.z = 0.72 + e * 1.15;
    boltsGroup.position.z = e * 0.45;
    frontLens.position.z = 0.42 + e * 0.72;
    irisGroup.position.z = 0.08 + e * 0.25;
    midLens.position.z = -0.18 - e * 0.35;
    coilGroup.position.z = -0.56 - e * 0.72;
    sensorGroup.position.z = -0.78 - e * 1.25;

    // 3. Smooth Armillary Kinematics (slows down when exploded for CAD inspection)
    if (!reducedMotion) {
      const spinScale = 1 - e * 0.75;
      outerRingGroup.rotation.y = elapsed * 0.11 * spinScale;
      eclipticGroup.rotation.z = elapsed * 0.16 * spinScale;
      horizonGroup.rotation.z = -elapsed * 0.09 * spinScale;
      sensorCore.rotation.y = elapsed * 0.6;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      beamMat.dispose();
    },
  };
}
