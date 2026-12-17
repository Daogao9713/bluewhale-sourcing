"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  detectInitialQuality,
  downgradeTier,
  getQualityProfile,
  type QualityTier,
} from "./QualityManager";
import { createV3MaterialKit } from "./materialsV3";
import { publishPerfSnapshot } from "./SceneResourceManager";
import { buildArmillaryEnv, type CadModeV3 } from "../environments/ArmillaryEnv";
import { buildCamHeightfieldEnv } from "../environments/CamHeightfieldEnv";
import { buildCosmicEnv } from "../environments/CosmicEnv";

export type ActiveEnvId = "armillary" | "cam" | "cosmic" | "none";

export interface RenderDirectorProps {
  activeEnvRef: React.MutableRefObject<ActiveEnvId>;
  localProgressRef: React.MutableRefObject<number>;
  explodeRef: React.MutableRefObject<number>;
  cadModeRef: React.MutableRefObject<CadModeV3>;
  camProgressRef: React.MutableRefObject<number>;
  onCamTelemetry?: (d: { x: number; y: number; z: number; operation: string }) => void;
}

/**
 * V3.0 Centralized Single-Canvas RenderDirector:
 * - Only ONE active Three.js environment in memory at a time (actually disposes previous!)
 * - Dirty-state on-demand rendering: near-zero GPU load when idle
 * - Hysteresis auto-downgrade if sustained frame times exceed 28ms
 */
export default function RenderDirector({
  activeEnvRef,
  localProgressRef,
  explodeRef,
  cadModeRef,
  camProgressRef,
  onCamTelemetry,
}: RenderDirectorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const init = detectInitialQuality();
    let tier: QualityTier = init.profile.tier;
    let profile = init.profile;
    const reducedMotion = init.reducedMotion;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: tier === "high",
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // Defer this effect's initialization failure until after the current render.
      queueMicrotask(() => setFallbackMode(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    const onRestored = () => setFallbackMode(false);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      (host.clientWidth || window.innerWidth) /
        (host.clientHeight || window.innerHeight),
      0.1,
      80
    );
    camera.position.set(0, 0.2, 8.2);

    scene.add(new THREE.AmbientLight(0xf3f0e8, 0.8));
    const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.1);
    keyLight.position.set(7, 8, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xaf8aff, 1.35);
    rimLight.position.set(-7, -2, -5);
    scene.add(rimLight);

    const kit = createV3MaterialKit(renderer, profile);
    scene.environment = kit.envMap;

    // Active Environment Resource Slot (strictly 1 loaded at a time)
    let mountedEnvId: ActiveEnvId = "none";
    let armillaryEnv: ReturnType<typeof buildArmillaryEnv> | null = null;
    let camEnv: ReturnType<typeof buildCamHeightfieldEnv> | null = null;
    let cosmicEnv: ReturnType<typeof buildCosmicEnv> | null = null;

    const mountEnvironment = (nextId: ActiveEnvId) => {
      if (nextId === mountedEnvId) return;

      // Actually dispose the previous environment's GPU memory
      if (armillaryEnv) {
        scene.remove(armillaryEnv.group);
        armillaryEnv.dispose();
        armillaryEnv = null;
      }
      if (camEnv) {
        scene.remove(camEnv.group);
        camEnv.dispose();
        camEnv = null;
      }
      if (cosmicEnv) {
        scene.remove(cosmicEnv.group);
        cosmicEnv.dispose();
        cosmicEnv = null;
      }

      mountedEnvId = nextId;
      if (nextId === "armillary") {
        armillaryEnv = buildArmillaryEnv(kit);
        scene.add(armillaryEnv.group);
      } else if (nextId === "cam") {
        camEnv = buildCamHeightfieldEnv(kit);
        scene.add(camEnv.group);
      } else if (nextId === "cosmic") {
        cosmicEnv = buildCosmicEnv(kit, profile);
        scene.add(cosmicEnv.group);
      }
    };

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (!profile.enablePointerParallax) return;
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let needsResize = false;
    const onResize = () => {
      needsResize = true;
    };
    window.addEventListener("resize", onResize);

    // Frame-time hysteresis tracking for auto quality downgrade
    let slowFrames = 0;
    let lastPerfPublish = 0;
    let lastTelemetry = 0;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const t0 = performance.now();

      if (needsResize) {
        needsResize = false;
        const w = host.clientWidth || window.innerWidth;
        const h = host.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }

      const desiredEnv = activeEnvRef.current;
      const envChanged = desiredEnv !== mountedEnvId;
      if (envChanged) {
        mountEnvironment(desiredEnv);
      }

      const elapsed = (now - startTime) / 1000;
      let dirty = envChanged;

      if (desiredEnv === "armillary" && armillaryEnv) {
        const xShift = window.innerWidth >= 1024 ? 1.55 : 0;
        armillaryEnv.group.position.x += (xShift - armillaryEnv.group.position.x) * 0.1;
        camera.position.z += (8.2 - explodeRef.current * 0.7 - camera.position.z) * 0.08;
        const armDirty = armillaryEnv.update({
          elapsed,
          localProgress: localProgressRef.current,
          explode: explodeRef.current,
          cadMode: cadModeRef.current,
          pointerX,
          pointerY,
          reducedMotion,
        });
        dirty = dirty || armDirty;
      } else if (desiredEnv === "cam" && camEnv) {
        camera.position.z += (6.2 - camera.position.z) * 0.08;
        const res = camEnv.update({
          progress: camProgressRef.current,
          elapsed,
          reducedMotion,
        });
        dirty = dirty || res.dirty;
        if (onCamTelemetry && now - lastTelemetry > 200) {
          lastTelemetry = now;
          onCamTelemetry({
            x: res.x,
            y: res.y,
            z: res.z,
            operation: res.operation,
          });
        }
      } else if (desiredEnv === "cosmic" && cosmicEnv) {
        camera.position.z += (8.8 - camera.position.z) * 0.08;
        const cDirty = cosmicEnv.update({
          elapsed,
          localProgress: localProgressRef.current,
          reducedMotion,
        });
        dirty = dirty || cDirty;
      }

      // Only draw when dirty (near-zero GPU cost when reading static pages!)
      if (dirty && desiredEnv !== "none") {
        renderer.render(scene, camera);
      }

      const frameMs = performance.now() - t0;
      if (dirty && frameMs > 28 && tier !== "low") {
        slowFrames += 1;
        if (slowFrames > 30) {
          slowFrames = 0;
          tier = downgradeTier(tier);
          profile = getQualityProfile(tier);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }

      if (now - lastPerfPublish > 1000) {
        lastPerfPublish = now;
        publishPerfSnapshot({
          tier,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          activeEnvironment: mountedEnvId,
          isIdle: !dirty,
          lastFrameMs: Number(frameMs.toFixed(2)),
        });
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
      mountEnvironment("none");
      kit.scope.dispose();
      renderer.dispose();
    };
  }, [activeEnvRef, localProgressRef, explodeRef, cadModeRef, camProgressRef, onCamTelemetry]);

  return (
    <>
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 h-screen w-screen"
      />
      {fallbackMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 bg-cover bg-center"
          style={{
            backgroundImage:
              'url("/environments/opening/jiangnan-industry-panorama.webp")',
          }}
        />
      )}
    </>
  );
}
