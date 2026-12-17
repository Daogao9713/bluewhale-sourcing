"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { detectPerformanceProfile } from "./PerformanceManager";
import { getActiveScene, smoothstep } from "./ScrollTimeline";
import { createOrientalMaterialKit } from "../materials/pbrMaterials";
import {
  buildArmillaryAssembly,
  type CadDisplayMode,
} from "../scenes/ArmillaryAssembly";
import { buildCamSimulation3D } from "../scenes/CamSimulation3D";
import { buildUniverseScene3D } from "../scenes/UniverseScene3D";

export interface ExperienceCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  cadModeRef: React.MutableRefObject<CadDisplayMode>;
  manualExplodeRef: React.MutableRefObject<number | null>;
  camPlayingRef: React.MutableRefObject<boolean>;
  onCamTelemetry?: (data: {
    x: number;
    y: number;
    z: number;
    operation: string;
  }) => void;
}

export default function ExperienceCanvas({
  scrollProgressRef,
  cadModeRef,
  manualExplodeRef,
  camPlayingRef,
  onCamTelemetry,
}: ExperienceCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const profile = detectPerformanceProfile();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: profile.tier !== "mobile",
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // Defer this effect's initialization failure until after the current render.
      queueMicrotask(() => setContextLost(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      (host.clientWidth || window.innerWidth) /
        (host.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.position.set(0, 0.25, 8.6);

    // Industrial Studio Lighting Rig
    const ambient = new THREE.AmbientLight(0xf3f0e8, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.3);
    keyLight.position.set(7, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaf8aff, 1.55);
    rimLight.position.set(-8, -2, -6);
    scene.add(rimLight);

    const copperBounce = new THREE.PointLight(0xb07846, 1.4, 24);
    copperBounce.position.set(5, -4, 5);
    scene.add(copperBounce);

    // Build shared PBR kit & all 3D sub-scenes
    const kit = createOrientalMaterialKit(renderer, profile);
    scene.environment = kit.envMap;

    const armillary = buildArmillaryAssembly(kit);
    const camSim = buildCamSimulation3D(kit);
    const universe = buildUniverseScene3D(kit, profile);

    camSim.group.visible = false;
    universe.group.visible = false;

    scene.add(armillary.group);
    scene.add(camSim.group);
    scene.add(universe.group);

    // Subtle pointer parallax
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const startTime = performance.now();
    let smoothedProgress = scrollProgressRef.current;
    let camLoop = 0.2;
    let lastTelemetryAt = 0;
    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const elapsed = (now - startTime) / 1000;
      const targetProgress = scrollProgressRef.current;
      smoothedProgress += (targetProgress - smoothedProgress) * 0.1;

      const { segment, localProgress } = getActiveScene(smoothedProgress);

      // Show/hide scenes cleanly based on unified scroll choreography
      const isArmillary =
        segment.id === "scene01_opening" ||
        segment.id === "scene02_deconstruct" ||
        segment.id === "scene07_brand";
      const isCam = segment.id === "scene03_cam";
      const isUniverse =
        segment.id === "scene06_cosmos" || segment.id === "scene05_optical";

      armillary.group.visible = isArmillary;
      camSim.group.visible = isCam;
      universe.group.visible = isUniverse;

      // Camera Choreography across Scenes 01..07
      const targetCamX = pointerX * 0.35;
      let targetCamY = 0.25 - pointerY * 0.22;
      let targetCamZ = 8.4;

      if (segment.id === "scene01_opening") {
        // Offset Armillary to right side on desktop to frame left editorial title
        const xShift = window.innerWidth >= 1024 ? 1.55 : 0;
        armillary.group.position.set(xShift, 0, 0);
        targetCamZ = 8.4;
      } else if (segment.id === "scene02_deconstruct") {
        armillary.group.position.set(0, 0, 0);
        targetCamZ = 7.4 - localProgress * 0.7;
      } else if (segment.id === "scene03_cam") {
        targetCamZ = 6.6;
        targetCamY = 1.6 - pointerY * 0.18;
      } else if (segment.id === "scene06_cosmos") {
        targetCamZ = 9.2 - localProgress * 1.4;
      } else if (segment.id === "scene07_brand") {
        armillary.group.position.set(0, 0, 0);
        targetCamZ = 8.8;
      }

      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.y += (targetCamY - camera.position.y) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      // Update active scene kinematics
      if (isArmillary) {
        const autoExplode =
          segment.id === "scene02_deconstruct"
            ? smoothstep(0.05, 0.75, localProgress)
            : 0;
        const explode =
          manualExplodeRef.current !== null
            ? manualExplodeRef.current
            : autoExplode;
        armillary.update({
          elapsed,
          explode,
          mode: cadModeRef.current,
          reducedMotion: profile.reducedMotion,
        });
      }

      if (isCam) {
        if (camPlayingRef.current && !profile.reducedMotion) {
          camLoop = (camLoop + 0.0022) % 1;
        }
        const telemetry = camSim.update({
          progress: camLoop,
          elapsed,
          reducedMotion: profile.reducedMotion,
        });
        if (onCamTelemetry && now - lastTelemetryAt > 180) {
          lastTelemetryAt = now;
          onCamTelemetry(telemetry);
        }
      }

      if (isUniverse) {
        universe.update({
          elapsed,
          localProgress,
          reducedMotion: profile.reducedMotion,
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
      armillary.dispose();
      camSim.dispose();
      universe.dispose();
      kit.dispose();
      renderer.dispose();
    };
  }, [scrollProgressRef, cadModeRef, manualExplodeRef, camPlayingRef, onCamTelemetry]);

  return (
    <>
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
      />
      {contextLost && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: 'url("/photography/energy/thermal-power-field.webp")' }}
        />
      )}
    </>
  );
}
