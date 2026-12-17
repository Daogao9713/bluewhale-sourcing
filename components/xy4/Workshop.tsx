"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  buildArmillaryEnv,
  type CadModeV3,
} from "../oriental-v3/environments/ArmillaryEnv";
import { buildCosmicEnv } from "../oriental-v3/environments/CosmicEnv";
import { getQualityProfile } from "../oriental-v3/core/QualityManager";
import { createV3MaterialKit } from "../oriental-v3/core/materialsV3";
import { machining } from "./Cutting";

const modes = ["光学装配", "CAM 铣削", "天体轨道"];
const labels = ["装配分解", "刀具行程", "轨道相位"];
const views: [CadModeV3, string][] = [
  ["solid", "实体"],
  ["cad", "线框"],
  ["translucent", "透视"],
  ["section", "剖切"],
];

function createViewer(host: HTMLDivElement, fail: () => void) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  if (!gl) throw new Error("WebGL2 unavailable");
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.localClippingEnabled = true;
  const profile = getQualityProfile("balanced");
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(39, 1, 0.1, 60);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minDistance = 4;
  controls.maxDistance = 22;
  const rim = new T.DirectionalLight(0xffedcc, 3.1);
  rim.position.set(5, 5, 3);
  const key = new T.DirectionalLight(0xdce7ff, 2.3);
  key.position.set(-4, 3, 2);
  scene.add(rim, key, new T.HemisphereLight(0xffffff, 0x343247, 1.6));
  const kit = createV3MaterialKit(renderer, profile);
  const assembly = buildArmillaryEnv(kit);
  const cam = machining(kit);
  const sky = buildCosmicEnv(kit, profile);
  scene.add(assembly.group, cam.group, sky.group);
  let current = -1,
    frame = 0,
    ended = false;
  const redraw = () => {
    if (!ended && !frame && !document.hidden)
      frame = requestAnimationFrame(() => {
        frame = 0;
        try {
          renderer.render(scene, camera);
        } catch {
          fail();
        }
      });
  };
  function reset() {
    const fit = (current === 1 ? 2.45 : 3.6) / Math.min(camera.aspect, 1);
    camera.position.set(0, 0, fit / Math.sin((camera.fov * Math.PI) / 360));
    controls.update();
    redraw();
  }
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.25, Math.sqrt(1150000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    reset();
  }
  const observer = new ResizeObserver(size);
  host.append(canvas);
  observer.observe(host);
  controls.addEventListener("change", redraw);
  document.addEventListener("visibilitychange", redraw);
  canvas.addEventListener("webglcontextlost", fail);
  size();
  function show(tab: number, p: number, view: CadModeV3) {
    assembly.group.visible = tab === 0;
    cam.group.visible = tab === 1;
    sky.group.visible = tab === 2;
    if (tab !== current) {
      current = tab;
      reset();
    }
    assembly.update({
      elapsed: 0,
      explode: tab === 0 ? p : 0,
      cadMode: tab === 0 ? view : "solid",
      localProgress: p,
      pointerX: 0,
      pointerY: 0,
      reducedMotion: true,
    });
    const coords = tab === 1 ? cam.update(p) : null;
    if (tab === 2)
      sky.update({ elapsed: p * 150, localProgress: p, reducedMotion: false });
    redraw();
    return coords;
  }
  return {
    show,
    reset,
    dispose() {
      ended = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", redraw);
      canvas.removeEventListener("webglcontextlost", fail);
      controls.removeEventListener("change", redraw);
      controls.dispose();
      scene.traverse((item) => {
        if (item instanceof T.InstancedMesh) item.dispose();
      });
      sky.dispose();
      cam.dispose();
      assembly.dispose();
      kit.scope.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export default function Workshop() {
  const host = useRef<HTMLDivElement>(null),
    readout = useRef<HTMLOutputElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const [tab, select] = useState(0),
    [p, setP] = useState(0),
    [view, mode] = useState<CadModeV3>("solid");
  const [failed, setFailed] = useState(false),
    [playing, play] = useState(false);
  useEffect(() => {
    if (!host.current || failed) return;
    const fail = () => setFailed(true);
    try {
      viewer.current = createViewer(host.current, fail);
    } catch {
      queueMicrotask(fail);
    }
    return () => {
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [failed]);
  useEffect(() => {
    const point = viewer.current?.show(tab, p / 100, view);
    if (readout.current)
      readout.current.textContent = point
        ? "X " +
          point[0] +
          "   Y " +
          point[1] +
          "   Z " +
          point[2] +
          "  (相对坐标)"
        : "";
  }, [p, view, tab]);
  useEffect(() => {
    if (!playing || failed) return;
    const timer = setInterval(() => {
      if (!document.hidden) setP((last) => Math.min(last + 1, 100));
    }, 80);
    return () => clearInterval(timer);
  }, [playing, failed]);
  useEffect(() => {
    if (p === 100 && playing) queueMicrotask(() => play(false));
  }, [p, playing]);
  return (
    <>
      <div className="ux-eyebrow">三维实验室　/　概念演示</div>
      {failed ? (
        <div className="ux-empty">
          <p>当前浏览器无法显示三维模型，可关闭窗口查看光谱交互。</p>
          <button className="ux-btn" onClick={() => setFailed(false)}>
            重新加载
          </button>
        </div>
      ) : (
        <>
          <div className="ux-tabs">
            {modes.map((m, i) => (
              <button
                aria-pressed={tab === i}
                key={i}
                onClick={() => {
                  select(i);
                  play(false);
                  setP(0);
                  mode("solid");
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="ux-model" data-mode={tab} ref={host}>
            <output ref={readout} />
          </div>
          <div className="ux-tools">
            <span>拖动旋转 · 缩放查看</span>
            {tab === 0 &&
              views.map(([code, name]) => (
                <button
                  key={code}
                  aria-pressed={code === view}
                  onClick={() => mode(code)}
                >
                  {name}
                </button>
              ))}
            <button onClick={() => viewer.current?.reset()}>视角复位</button>
          </div>
          <div className="ux-run">
            <button
              className="ux-btn"
              onClick={() => {
                if (p === 100) setP(0);
                play(!playing);
              }}
            >
              {playing ? "暂停" : p === 100 ? "重播" : "播放"}
            </button>
            <label>
              {labels[tab]}{" "}
              <input
                aria-label={labels[tab]}
                type="range"
                min="0"
                max="100"
                value={p}
                onChange={(e) => {
                  play(false);
                  setP(e.target.valueAsNumber);
                }}
              />
            </label>
            <span>{p}%</span>
          </div>
        </>
      )}
    </>
  );
}
