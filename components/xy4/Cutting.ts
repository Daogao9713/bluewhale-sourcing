import * as T from "three";
import type { V3MaterialKit } from "../oriental-v3/core/materialsV3";
import { SceneResourceScope } from "../oriental-v3/core/SceneResourceManager";

const radius = 0.125,
  top = 0.25;
const steps = [
  [-1.06, -0.68, 0.36],
  [-1.06, -0.68, -0.1],
  [1.06, -0.68, -0.1],
  [1.06, 0.68, -0.1],
  [-1.06, 0.68, -0.1],
  [-1.06, -0.68, -0.1],
  [-0.74, -0.36, -0.1],
  [-0.74, -0.36, -0.18],
  [0.74, -0.36, -0.18],
  [0.74, 0.36, -0.18],
  [-0.74, 0.36, -0.18],
  [-0.74, -0.36, -0.18],
  [-0.74, -0.36, 0.4],
].map(([x, z, y]) => new T.Vector3(x, y + top, z));
const lengths = steps.slice(1).map((b, i) => b.distanceTo(steps[i]));
const distance = lengths.reduce((sum, l) => sum + l, 0);

export function machining(kit: V3MaterialKit) {
  const scope = new SceneResourceScope();
  const group = new T.Group();
  const stock = new T.PlaneGeometry(2.9, 2.1, 116, 84);
  stock.rotateX(-Math.PI / 2);
  const position = stock.getAttribute("position");
  const vertices = position.count;
  const fields = [new Float32Array(vertices).fill(top)];
  // Only the current segment is evaluated during scrubbing. Prefix fields
  // retain completed passes and allow exact reversal without replaying frames.
  function remove(field: Float32Array, a: T.Vector3, b: T.Vector3) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const width = dx * dx + dz * dz;
    for (let i = 0; i < vertices; i++) {
      const x = position.getX(i) - a.x,
        z = position.getZ(i) - a.z;
      const param = width
        ? Math.min(1, Math.max(0, (dx * x + dz * z) / width))
        : 1;
      if ((x - param * dx) ** 2 + (z - param * dz) ** 2 < radius ** 2)
        field[i] = Math.min(field[i], a.y, b.y);
    }
  }
  for (let i = 0; i < lengths.length; i++) {
    const field = fields[i].slice();
    remove(field, steps[i], steps[i + 1]);
    fields.push(field);
  }
  const scratch = new Float32Array(vertices);
  function mesh(g: T.BufferGeometry, m: T.Material, y: number, parent = group) {
    const item = new T.Mesh(scope.trackGeo(g), m);
    item.position.y = y;
    parent.add(item);
    return item;
  }
  mesh(stock, kit.brushedAluminum, 0);
  mesh(new T.BoxGeometry(3.75, 0.2, 2.85), kit.anodizedTitanium, -0.35);
  // Side walls leave the interior clear so the machined channels stay visible.
  for (const sign of [-1, 1]) {
    mesh(new T.BoxGeometry(2.9, 0.5, 0.018), kit.titaniumCold, 0).position.z =
      sign * 1.05;
    mesh(new T.BoxGeometry(0.018, 0.5, 2.1), kit.titaniumCold, 0).position.x =
      sign * 1.45;
    mesh(
      new T.BoxGeometry(0.18, 0.32, 2.24),
      kit.anodizedTitanium,
      -0.09,
    ).position.x = sign * 1.56;
  }
  const spindle = new T.Group();
  group.add(spindle);
  mesh(
    new T.CylinderGeometry(radius, radius, 0.48, 12),
    kit.brassCopper,
    0.24,
    spindle,
  );
  mesh(
    new T.CylinderGeometry(0.26, 0.19, 0.22, 32),
    kit.anodizedTitanium,
    0.59,
    spindle,
  );
  mesh(
    new T.CylinderGeometry(0.29, 0.29, 0.42, 32),
    kit.titaniumCold,
    0.91,
    spindle,
  );
  const path = new T.Line(
    scope.trackGeo(
      new T.BufferGeometry().setFromPoints(
        steps.slice(1, -1).map((v) => new T.Vector3(v.x, top + 0.015, v.z)),
      ),
    ),
    scope.trackMat(new T.LineBasicMaterial({ color: 0x7550ee })),
  );
  group.add(path);
  group.rotation.set(0.69, -0.34, 0);
  function update(p: number) {
    let d = distance * p,
      segment = 0;
    while (segment < lengths.length - 1 && d > lengths[segment])
      d -= lengths[segment++];
    const a = steps[segment];
    const b = spindle.position.lerpVectors(
      a,
      steps[segment + 1],
      d / lengths[segment],
    );
    scratch.set(fields[segment]);
    remove(scratch, a, b);
    for (let i = 0; i < vertices; i++) position.setY(i, scratch[i]);
    position.needsUpdate = true;
    stock.computeVertexNormals();
    return [b.x, -b.z, b.y - top].map((v) => v.toFixed(2));
  }
  return { group, update, dispose: () => scope.dispose() };
}
