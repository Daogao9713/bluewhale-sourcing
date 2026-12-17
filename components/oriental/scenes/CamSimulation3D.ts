import * as THREE from "three";
import type { OrientalMaterialKit } from "../materials/pbrMaterials";

export interface CamRig {
  group: THREE.Group;
  update: (opts: { progress: number; elapsed: number; reducedMotion: boolean }) => {
    x: number;
    y: number;
    z: number;
    operation: string;
  };
  dispose: () => void;
}

interface ToolWaypoint {
  pos: [number, number, number];
  op: "G00 RAPID" | "G01 ROUGHING" | "G01 FINISHING";
}

// 3D CNC Milling Waypoints for Optical Lens Mount Flange
const WAYPOINTS: ToolWaypoint[] = [
  { pos: [-1.8, 1.4, -1.2], op: "G00 RAPID" },
  { pos: [-1.3, 0.55, -0.9], op: "G00 RAPID" },
  { pos: [1.3, 0.55, -0.9], op: "G01 ROUGHING" },
  { pos: [1.3, 0.55, 0.9], op: "G01 ROUGHING" },
  { pos: [-1.3, 0.55, 0.9], op: "G01 ROUGHING" },
  { pos: [-1.3, 0.55, -0.55], op: "G01 ROUGHING" },
  { pos: [0.95, 0.42, -0.55], op: "G01 ROUGHING" },
  { pos: [0.95, 0.42, 0.55], op: "G01 ROUGHING" },
  { pos: [-0.95, 0.42, 0.55], op: "G01 ROUGHING" },
  { pos: [0.68, 0.34, 0.0], op: "G01 FINISHING" },
  { pos: [0.0, 0.34, 0.68], op: "G01 FINISHING" },
  { pos: [-0.68, 0.34, 0.0], op: "G01 FINISHING" },
  { pos: [0.0, 0.34, -0.68], op: "G01 FINISHING" },
  { pos: [0.68, 0.34, 0.0], op: "G01 FINISHING" },
  { pos: [0.68, 1.4, 0.0], op: "G00 RAPID" },
];

export function buildCamSimulation3D(kit: OrientalMaterialKit): CamRig {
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

  // 1. CNC Cast-Iron Worktable & Vise Fixture Jaws
  const table = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.2, 0.24, 3.6)),
    kit.anodizedTitanium
  );
  table.position.y = -0.35;
  group.add(table);

  const jawFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.32, 0.28)),
    kit.industrialRubber
  );
  jawFront.position.set(0, -0.05, 1.28);
  group.add(jawFront);

  const jawBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.32, 0.28)),
    kit.industrialRubber
  );
  jawBack.position.set(0, -0.05, -1.28);
  group.add(jawBack);

  // 2. Stock Blank (translucent boundary) + Machined Optical Mount
  const stockGeo = trackGeo(new THREE.BoxGeometry(3.0, 0.52, 2.2));
  const stockEdge = trackGeo(new THREE.EdgesGeometry(stockGeo));
  const stockBoundary = new THREE.LineSegments(
    stockEdge,
    trackMat(
      new THREE.LineBasicMaterial({
        color: 0x72767a,
        transparent: true,
        opacity: 0.55,
      })
    )
  );
  stockBoundary.position.y = 0.08;
  group.add(stockBoundary);

  const workpieceBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.9, 0.42, 2.1)),
    kit.brushedAluminum
  );
  workpieceBase.position.y = 0.02;
  group.add(workpieceBase);

  // Machined Central Optical Bore Ring (emerges as progress advances)
  const machinedRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.09, 16, 48)),
    kit.titaniumCold
  );
  machinedRing.rotation.x = Math.PI / 2;
  machinedRing.position.y = 0.26;
  group.add(machinedRing);

  // 3. 3D Color-Coded Toolpaths
  const rapidMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.6 })
  );
  const roughMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x7952d6, transparent: true, opacity: 0.92 })
  );
  const finishMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xb07846, transparent: true, opacity: 0.96 })
  );

  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const a = WAYPOINTS[i];
    const b = WAYPOINTS[i + 1];
    const lineGeo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...a.pos),
        new THREE.Vector3(...b.pos),
      ])
    );
    const mat =
      b.op === "G00 RAPID"
        ? rapidMat
        : b.op === "G01 ROUGHING"
          ? roughMat
          : finishMat;
    group.add(new THREE.Line(lineGeo, mat));
  }

  // 4. CNC Spindle + Rotating Fluted End-Mill Cutter
  const spindleGroup = new THREE.Group();
  group.add(spindleGroup);

  const spindleBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.95, 24)),
    kit.anodizedTitanium
  );
  spindleBody.position.y = 0.85;
  spindleGroup.add(spindleBody);

  const collet = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.25, 16)),
    kit.brassCopper
  );
  collet.position.y = 0.28;
  spindleGroup.add(collet);

  const endMill = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8)),
    kit.titaniumCold
  );
  endMill.position.y = 0.04;
  spindleGroup.add(endMill);

  const tipGlow = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.06, 12, 12)),
    kit.spectralCore
  );
  tipGlow.position.y = -0.14;
  spindleGroup.add(tipGlow);

  // Tilt slightly for isometric CAD/CAM presentation
  group.rotation.set(0.28, -0.45, 0);

  const update: CamRig["update"] = ({ progress, elapsed, reducedMotion }) => {
    const segCount = WAYPOINTS.length - 1;
    const clamped = Math.max(0, Math.min(1, progress));
    const scaled = clamped * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const t = scaled - idx;

    const a = WAYPOINTS[idx];
    const b = WAYPOINTS[idx + 1];
    const x = a.pos[0] + (b.pos[0] - a.pos[0]) * t;
    const y = a.pos[1] + (b.pos[1] - a.pos[1]) * t;
    const z = a.pos[2] + (b.pos[2] - a.pos[2]) * t;

    spindleGroup.position.set(x, y, z);
    if (!reducedMotion) {
      endMill.rotation.y = elapsed * 24;
    }

    // Reveal machined optical bore progressively
    machinedRing.scale.setScalar(0.65 + clamped * 0.35);

    return {
      x: Number((x * 100).toFixed(1)),
      y: Number((z * 100).toFixed(1)),
      z: Number((y * 100).toFixed(1)),
      operation: b.op,
    };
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
