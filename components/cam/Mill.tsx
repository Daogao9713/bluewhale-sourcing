"use client";

import { useEffect, useRef } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { contours, machining, register, studio } from "./fixture";
import { toolPosition } from "./trajectory";

type Props = {
  mode:"solid"|"wire"|"path";
  progress:number;
  playing:boolean;
  reset:number;
  beat?:number;
  onReady:()=>void;
  onTool?:(x:number,y:number,z:number)=>void;
};

function dispose(root:T.Object3D) {
  const materials = new Set<T.Material>();
  const buffers = new Set<T.BufferGeometry>();
  root.traverse(o=>{
    if (o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Line) {
      buffers.add(o.geometry);
      if (Array.isArray(o.material)) o.material.forEach(m=>materials.add(m));
      else materials.add(o.material);
    }
  });
  materials.forEach(m=>{
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
  buffers.forEach(g=>g.dispose());
}

// Darken the root fillets independently of the studio lights, keeping the
// polished bevels readable when the cutter passes through the foreground.
function finish(model:T.Object3D) {
  const meshes:{mesh:T.Mesh; metal:T.Material|T.Material[]}[]=[];
  model.traverse(mesh=>{
    if (!(mesh instanceof T.Mesh)) return;
    meshes.push({mesh,metal:mesh.material});
    const g=mesh.geometry as T.BufferGeometry;
    const mat=mesh.material;
    if (!(mat instanceof T.MeshStandardMaterial) || mat.name!=="Satin titanium") return;
    mat.vertexColors=true;
    if(g.getAttribute("color"))return;
    const p=g.getAttribute("position"), colors=new Float32Array(3*p.count);
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(p.getX(i),p.getZ(i)), y=p.getY(i);
      const gap=y-(8+41*Math.max(0,1-(r-11)/47)**3);
      const ao=r<10 || r>58 || y<7.8 ? 1 : .34+.66*T.MathUtils.smoothstep(gap,-.3,7);
      colors.set([ao,ao,Math.min(1,ao*1.09)],3*i);
    }
    g.setAttribute("color",new T.BufferAttribute(colors,3));
  });
  return meshes;
}

export default function Mill(props:Props) {
  const ref=useRef<HTMLCanvasElement>(null);
  const latest=useRef(props);
  const refresh=useRef<()=>void>(()=>{});
  useEffect(()=>{
    latest.current=props;
    refresh.current();
  },[props]);

  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas) return;
    const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
    if(!gl) return;
    let renderer:T.WebGLRenderer;
    try {
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    } catch {return;}
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    const world=new T.Scene(), camera=new T.PerspectiveCamera(32,1,5,600);
    const wheel=new T.Group(), wire=contours();
    const tool=machining();
    wheel.add(tool.group);
    world.add(wheel);
    register(world);
    const key=new T.DirectionalLight(0xd9ecff,2.35);
    key.position.set(-5,7,4);
    const back=new T.DirectionalLight(0xd6c1ff,3.1);
    back.position.set(1,4,-6);
    const rim=new T.DirectionalLight(0xffd7b8,2.2);
    rim.position.set(7,2,1);
    world.add(key,back,rim,new T.HemisphereLight(0xf5f6ff,0x505379,1.08));

    let env:T.WebGLRenderTarget|undefined;
    let parts:ReturnType<typeof finish>|undefined;
    let ended=false, visible=true, ready=false, frame=0;
    let turn=0, tilt=0, zoom=1, wantedTurn=0, wantedTilt=0, wantedZoom=1;
    let mode:Props["mode"]|undefined, reset=latest.current.reset;
    let dragging=false, px=0, py=0, last=0, reported=-Infinity, reportedPosition=-1;
    const polar=Math.atan2(.73,Math.hypot(.45,.52)), yaw=Math.atan2(.45,.52);
    const target=new T.Vector3(0,25,0);
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    function queue(){
      if(!frame && !ended && visible && parts && !document.hidden) frame=requestAnimationFrame(draw);
    }
    function draw(now:number) {
      frame=0;
      if(!visible || !parts || ended || !canvas || !canvas.clientWidth || !canvas.clientHeight)return;
      const state=latest.current;
      const progress=T.MathUtils.clamp(state.progress,0,1);
      if(reset!==state.reset){
        reset=state.reset;
        wantedTurn=wantedTilt=0;wantedZoom=1;
      }
      if(mode!==state.mode){
        mode=state.mode;
        for(const {mesh,metal} of parts) mesh.material=mode==="wire"?wire:metal;
        tool.group.visible=mode==="path";
        reported=-Infinity; reportedPosition=-1;
      }
      const dt=Math.min((now-last)/1000,.064);
      last=now;
      const ease=reduced.matches?1:1-Math.exp(-dt*(dragging?23:8));
      const elevation=T.MathUtils.clamp(wantedTilt+(mode==="wire"?.29:mode==="solid"?-.12:0),-.62,.64);
      turn+=(wantedTurn-turn)*ease;
      tilt+=(elevation-tilt)*ease;
      zoom+=(wantedZoom-zoom)*ease;
      const pitch=polar+tilt;
      const distance=260/Math.min(camera.aspect,1)/zoom;
      camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
        .multiplyScalar(distance).add(target);
      camera.lookAt(target);
      wheel.rotation.y=-.6+turn-progress*Math.PI*2;
      if(mode==="path"){
        tool.update(progress,state.beat??0);
        if(progress!==reportedPosition && (!state.playing || now-reported>=80)){
          reported=now; reportedPosition=progress;
          state.onTool?.(...toolPosition(progress));
        }
      }
      renderer.render(world,camera);
      if(!ready && !gl?.isContextLost()){
        ready=true;
        state.onReady();
      }
      if(Math.abs(wantedTurn-turn)+Math.abs(elevation-tilt)+Math.abs(wantedZoom-zoom)>.0005)queue();
    }
    refresh.current=queue;
    function fit(){
      if(!canvas)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w || !h)return;
      camera.aspect=w/h;
      camera.far=600/Math.min(camera.aspect,1);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(1600000/(w*h))));
      renderer.setSize(w,h,false);
      queue();
    }
    const size=new ResizeObserver(fit);
    size.observe(canvas);fit();
    const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue();});
    viewport.observe(canvas);
    const abort=new AbortController();
    const opts={signal:abort.signal};
    document.addEventListener("visibilitychange",queue,opts);
    canvas.addEventListener("webglcontextrestored",queue,opts);
    canvas.addEventListener("pointerdown",e=>{
      if(!e.isPrimary || e.button!==0)return;
      px=e.clientX;py=e.clientY;dragging=true;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor="grabbing";
    },opts);
    canvas.addEventListener("lostpointercapture",()=>{
      dragging=false;
      canvas.style.cursor="grab";
    },opts);
    canvas.addEventListener("pointermove",e=>{
      if(!dragging || !e.isPrimary)return;
      wantedTurn+=(e.clientX-px)*.012;
      wantedTilt=T.MathUtils.clamp(wantedTilt+(e.clientY-py)*.007,-.65,.64);
      px=e.clientX;py=e.clientY;queue();
    },opts);
    canvas.addEventListener("keydown",e=>{
      if(e.key==="ArrowLeft")wantedTurn-=.18;
      else if(e.key==="ArrowRight")wantedTurn+=.18;
      else if(e.key==="ArrowUp")wantedTilt+=.09;
      else if(e.key==="ArrowDown")wantedTilt-=.09;
      else if(e.key==="+" || e.key==="=")wantedZoom+=.1;
      else if(e.key==="-")wantedZoom-=.1;
      else if(e.key==="Home"){wantedTurn=wantedTilt=0;wantedZoom=1;}
      else return;
      e.preventDefault();
      wantedTilt=T.MathUtils.clamp(wantedTilt,-.65,.64);
      wantedZoom=T.MathUtils.clamp(wantedZoom,.72,1.48);
      queue();
    },opts);

    new GLTFLoader().loadAsync("/cam/impeller.glb").then(({scene})=>{
      if(ended){dispose(scene);return;}
      wheel.add(scene);
      parts=finish(scene);
      if(gl.getExtension("EXT_color_buffer_float")){
        env=studio(renderer);
        world.environment=env.texture;
      }
      queue();
    }).catch(()=>{ /* Keep the server-rendered poster visible. */ });

    return ()=>{
      ended=true;
      abort.abort();size.disconnect();viewport.disconnect();
      cancelAnimationFrame(frame);
      refresh.current=()=>{};
      parts?.forEach(({mesh,metal})=>{mesh.material=metal;});
      wire.dispose();dispose(world);
      env?.dispose();renderer.dispose();
    };
  },[]);
  return <canvas ref={ref} tabIndex={0}
    aria-label="叶轮模型，拖动或按方向键旋转，加减键缩放，Home 键复位"
    style={{display:"block",width:"100%",height:"100%",touchAction:"pan-y",cursor:"grab"}}/>;
}
