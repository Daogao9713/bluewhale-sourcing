import * as THREE from "three";

export interface ManagedResource {
  dispose: () => void;
}

/**
 * Tracks GPU geometries, materials, and textures owned by a scene environment
 * and disposes them cleanly when the environment unmounts or is evicted.
 */
export class SceneResourceScope implements ManagedResource {
  private geometries = new Set<THREE.BufferGeometry>();
  private materials = new Set<THREE.Material>();
  private textures = new Set<THREE.Texture>();
  private extra = new Set<() => void>();

  trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.add(g);
    return g;
  }

  trackMat<T extends THREE.Material>(m: T): T {
    this.materials.add(m);
    return m;
  }

  trackTex<T extends THREE.Texture>(t: T): T {
    this.textures.add(t);
    return t;
  }

  onDispose(fn: () => void) {
    this.extra.add(fn);
  }

  dispose() {
    this.extra.forEach((fn) => fn());
    this.extra.clear();
    this.geometries.forEach((g) => g.dispose());
    this.geometries.clear();
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.textures.forEach((t) => t.dispose());
    this.textures.clear();
  }
}

export interface PerfSnapshot {
  tier: string;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeEnvironment: string;
  isIdle: boolean;
  lastFrameMs: number;
}

/** Exposes real live renderer stats on window.__UNIVERSE_PERF__ for honest profiling */
export function publishPerfSnapshot(snapshot: PerfSnapshot) {
  if (typeof window !== "undefined") {
    (window as unknown as { __UNIVERSE_PERF__?: PerfSnapshot }).__UNIVERSE_PERF__ =
      snapshot;
  }
}
