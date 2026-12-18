import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { studio } from "../cam/fixture";
import type {Frame} from "./frame";
import {createScene} from "./engineScene";
import {createRaster} from "./raster";

type Assembly=ReturnType<typeof createScene>;

function disposeObjects(root:T.Object3D){
  const materials=new Set<T.Material>(), geometries=new Set<T.BufferGeometry>();
  root.traverse(o=>{
    if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Sprite){
      geometries.add(o.geometry);
      if(Array.isArray(o.material))o.material.forEach(m=>materials.add(m));
      else materials.add(o.material);
    }
  });
  for(const m of materials) {
    if("map" in m && m.map instanceof T.Texture)m.map.dispose();
    m.dispose();
  }
  geometries.forEach(g=>g.dispose());
}

function sparks(assembly:Assembly){
  const {contact}=assembly;
  const dot=document.createElement("canvas");dot.width=dot.height=96;
  const ctx=dot.getContext("2d")!;
  const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,"#fff9da");
  gradient.addColorStop(.14,"#ffd371ee");
  gradient.addColorStop(.44,"#ff640454");
  gradient.addColorStop(1,"#ff480000");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(dot);
  map.colorSpace=T.SRGBColorSpace;
  const light=new T.PointLight(0xff650a,90,19,2);
  const core=new T.Sprite(new T.SpriteMaterial({
    map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  }));
  contact.add(core,light);
  light.position.y=1.7;
  const geometry=new T.BufferGeometry();
  const strokes=new T.BufferAttribute(new Float32Array(7*6),3);
  geometry.setAttribute("position",strokes);
  const chips=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xffba63,transparent:true,opacity:.76,depthWrite:false,toneMapped:false,
  }));
  chips.frustumCulled=false;
  contact.add(chips);
  return (frame:Frame)=>{
    const b=frame.beat;
    core.scale.setScalar(13+5*b);
    light.intensity=130+105*b;
    const seed=frame.progress*921;
    for(let k=0;k<7;k++){
      const phase=(seed+k*.453)%1;
      const a=k*2.39996;
      const r=1.2+phase*10;
      const h=phase*(14-11*phase)+k*.34;
      strokes.setXYZ(k*2,r*Math.cos(a),h,r*Math.sin(a));
      strokes.setXYZ(k*2+1,(r+.9)*Math.cos(a),h+.36,(r+.9)*Math.sin(a));
    }
    strokes.needsUpdate=true;
  };
}

function illuminate(assembly:Assembly,renderer:T.WebGLRenderer){
  const {world}=assembly;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  const top=new T.DirectionalLight(0xeaf5ff,2.6);
  top.position.set(-160,400,245);
  const rim=new T.DirectionalLight(0xb096ff,3.8);
  rim.position.set(295,185,-280);
  const fill=new T.DirectionalLight(0xffdaac,1.7);
  fill.position.set(185,120,70);
  const bank=new T.Group();
  bank.add(top,rim,fill,new T.HemisphereLight(0xf0f3ff,0x4e4163,1.15));
  world.add(bank);
  let env:T.WebGLRenderTarget|undefined;
  if(renderer.extensions.has("EXT_color_buffer_float")){
    env=studio(renderer);
    world.environment=env.texture;
  }
  return ()=>{
    world.remove(bank);
    world.environment=null;
    env?.dispose();
  };
}

export function createEngine(canvas:HTMLCanvasElement,onReady:()=>void,onFail:()=>void){
  let renderer:T.WebGLRenderer|undefined;
  let raster:ReturnType<typeof createRaster>|undefined;
  let secondary:HTMLCanvasElement|undefined;
  let state:Frame|undefined;
  let assembly:Assembly|undefined;
  let glow:ReturnType<typeof sparks>|undefined;
  let cleanupStudio:(()=>void)|undefined;
  let dead=false,failed=false;
  let width=0,height=0;
  const report=()=>{
    if(dead || failed)return;
    failed=true;
    onFail();
  };
  function releaseGPU(){
    cleanupStudio?.();cleanupStudio=undefined;
    renderer?.dispose();renderer=undefined;
  }
  function software(){
    if(raster || dead)return;
    releaseGPU();
    // A canvas that has acquired WebGL cannot be switched to a 2D context.
    // Keep the original as the pointer/keyboard target if the GPU is lost.
    if(canvas.getContext("2d"))raster=createRaster(canvas);
    else {
      secondary=document.createElement("canvas");
      secondary.setAttribute("aria-hidden","true");
      secondary.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      canvas.after(secondary);
      raster=createRaster(secondary);
    }
  }
  function render(){
    if(!state||dead||failed||!assembly)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    try{
      assembly.update(state,w/h);
      glow?.(state);
      if(renderer){
        try{
          if(width!==w || height!==h){
            width=w;height=h;
            renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(1700000/(w*h))));
            renderer.setSize(w,h,false);
          }
          renderer.render(assembly.world,assembly.camera);
          return;
        }catch{software();}
      }
      raster?.render(assembly.world,assembly.camera);
    }catch{report();}
  }
  const resize=new ResizeObserver(render);
  resize.observe(canvas);
  function recover(e:Event){
    e.preventDefault();
    if(dead||raster)return;
    try{software();render();}catch{report();}
  }
  canvas.addEventListener("webglcontextlost",recover);
  const loader=new GLTFLoader();
  const files=["/genesis/machine.glb","/cam/impeller.glb"];
  Promise.allSettled(files.map(file=>loader.loadAsync(file))).then(results=>{
    const [m,p]=results;
    if(dead || m.status==="rejected" || p.status==="rejected"){
      for(const result of results)if(result.status==="fulfilled")disposeObjects(result.value.scene);
      report();return;
    }
    assembly=createScene(m.value.scene,p.value.scene);
    glow=sparks(assembly);
    try {
      const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
      if(gl && !gl.isContextLost()){
        renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
        cleanupStudio=illuminate(assembly,renderer);
      }else software();
    }catch{software();}
    render();
    if(!dead&&!failed)onReady();
  }).catch(report);

  return {
    update(frame:Frame){state=frame;render();},
    dispose(){
      if(dead)return;
      dead=true;
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost",recover);
      releaseGPU();raster?.dispose();secondary?.remove();
      if(assembly){assembly.restore();disposeObjects(assembly.world);}
    },
  };
}
