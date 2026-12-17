import * as THREE from "three";
import { SceneResourceScope } from "../core/SceneResourceManager";
import type { V3MaterialKit } from "../core/materialsV3";

export interface CamHeightfieldInstance {
  group: THREE.Group;
  update: (opts: {
    progress: number;
    elapsed: number;
    reducedMotion: boolean;
  }) => {
    dirty: boolean;
    x: number;
    y: number;
    z: number;
    operation: string;
  };
  dispose: () => void;
}

const WAYPOINTS: Array<{ pos: [number, number]; op: string; depth: number }> = [
  { pos: [-1.1, -0.7], op: "G00 RAPID", depth: 0.0 },
  { pos: [1.1, -0.7], op: "G01 ROUGHING", depth: 0.14 },
  { pos: [1.1, 0.7], op: "G01 ROUGHING", depth: 0.14 },
  { pos: [-1.1, 0.7], op: "G01 ROUGHING", depth: 0.14 },
  { pos: [-0.85, -0.45], op: "G01 POCKET", depth: 0.22 },
  { pos: [0.85, -0.45], op: "G01 POCKET", depth: 0.22 },
  { pos: [0.85, 0.45], op: "G01 POCKET", depth: 0.22 },
  { pos: [-0.85, 0.45], op: "G01 POCKET", depth: 0.22 },
  { pos: [0.0, 0.0], op: "G01 FINISHING", depth: 0.28 },
];

/**
 * V3.0 Lightweight Heightfield-Based CNC Material Removal
 * Updates only localized stock vertices beneath the end-mill path.
 */
export function buildCamHeightfieldEnv(kit: V3MaterialKit): CamHeightfieldInstance {
  const scope = new SceneResourceScope();
  const group = new THREE.Group();

  // Machine table
  const table = new THREE.Mesh(
    scope.trackGeo(new THREE.BoxGeometry(4.6, 0.22, 3.2)),
    kit.anodizedTitanium
  );
  table.position.y = -0.36;
  group.add(table);

  // Heightfield Stock Top Surface (28 x 20 lightweight grid = 560 vertices)
  const stockW = 2.8;
  const stockD = 2.0;
  const segX = 28;
  const segZ = 20;
  const stockGeo = scope.trackGeo(
    new THREE.PlaneGeometry(stockW, stockD, segX, segZ)
  );
  stockGeo.rotateX(-Math.PI / 2);
  const posAttr = stockGeo.attributes.position as THREE.BufferAttribute;
  const BASE_Y = 0.22;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, BASE_Y);
  }
  posAttr.needsUpdate = true;
  stockGeo.computeVertexNormals();

  const stockMesh = new THREE.Mesh(stockGeo, kit.brushedAluminum);
  group.add(stockMesh);

  // Lower solid block base
  const stockBase = new THREE.Mesh(
    scope.trackGeo(new THREE.BoxGeometry(stockW, 0.44, stockD)),
    kit.titaniumCold
  );
  stockBase.position.y = -0.02;
  group.add(stockBase);

  // Color-coded 3D toolpath line
  const pathPts = WAYPOINTS.map(
    (w) => new THREE.Vector3(w.pos[0], BASE_Y + 0.06, w.pos[1])
  );
  const pathLine = new THREE.Line(
    scope.trackGeo(new THREE.BufferGeometry().setFromPoints(pathPts)),
    scope.trackMat(
      new THREE.LineBasicMaterial({ color: 0x7952d6, transparent: true, opacity: 0.9 })
    )
  );
  group.add(pathLine);

  // Minimal CNC Spindle & End-Mill
  const spindle = new THREE.Group();
  const body = new THREE.Mesh(
    scope.trackGeo(new THREE.CylinderGeometry(0.2, 0.16, 0.8, 16)),
    kit.anodizedTitanium
  );
  body.position.y = 0.62;
  spindle.add(body);

  const tool = new THREE.Mesh(
    scope.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8)),
    kit.brassCopper
  );
  tool.position.y = 0.08;
  spindle.add(tool);
  group.add(spindle);

  group.rotation.set(0.32, -0.48, 0);

  let lastProgress = -1;

  const update: CamHeightfieldInstance["update"] = ({
    progress,
    elapsed,
    reducedMotion,
  }) => {
    const p = Math.max(0, Math.min(1, progress));
    const segCount = WAYPOINTS.length - 1;
    const scaled = p * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const t = scaled - idx;
    const a = WAYPOINTS[idx];
    const b = WAYPOINTS[idx + 1];
    const cx = a.pos[0] + (b.pos[0] - a.pos[0]) * t;
    const cz = a.pos[1] + (b.pos[1] - a.pos[1]) * t;
    const cy = BASE_Y - b.depth * 0.6;

    spindle.position.set(cx, cy, cz);
    if (!reducedMotion) {
      tool.rotation.y = elapsed * 20;
    }

    const dirty = Math.abs(p - lastProgress) > 0.002;
    if (dirty) {
      lastProgress = p;
      // Recompute reversible heightfield state along visited toolpath segments
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        let minY = BASE_Y;

        for (let s = 0; s <= idx; s++) {
          const w0 = WAYPOINTS[s];
          const w1 = WAYPOINTS[s + 1];
          const segT = s === idx ? t : 1;
          const dx = w1.pos[0] - w0.pos[0];
          const dz = w1.pos[1] - w0.pos[1];
          const lenSq = dx * dx + dz * dz || 1;
          const proj = Math.max(
            0,
            Math.min(segT, ((vx - w0.pos[0]) * dx + (vz - w0.pos[1]) * dz) / lenSq)
          );
          const px = w0.pos[0] + dx * proj;
          const pz = w0.pos[1] + dz * proj;
          const distSq = (vx - px) * (vx - px) + (vz - pz) * (vz - pz);
          if (distSq < 0.065) {
            minY = Math.min(minY, BASE_Y - w1.depth);
          }
        }
        posAttr.setY(i, minY);
      }
      posAttr.needsUpdate = true;
      stockGeo.computeVertexNormals();
    }

    return {
      dirty,
      x: Number((cx * 100).toFixed(1)),
      y: Number((cz * 100).toFixed(1)),
      z: Number((cy * 100).toFixed(1)),
      operation: b.op,
    };
  };

  return {
    group,
    update,
    dispose: () => scope.dispose(),
  };
}
