"use client";
import {useEffect,useRef,useState} from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {points} from "../xy5/points";

type Props={index:number;select:(i:number)=>void};
const centers=[[-10,1,1],[-5,2,1],[0,4,0],[5,2,2],[10,2,0]];
export default function PowerModel({index,select}:Props){
 const host=useRef<HTMLDivElement>(null);
 const focus=useRef<(i:number)=>void>(()=>{});
 const [failed,fail]=useState(false);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}
  catch{queueMicrotask(()=>fail(true));return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const canvas=renderer.domElement;
  el.append(canvas);
  const world=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,160);
  const orbit=new OrbitControls(cam,canvas);
  orbit.maxPolarAngle=Math.PI*.47;orbit.minDistance=4;orbit.maxDistance=85;
  orbit.enablePan=false;
  const sun=new T.DirectionalLight(0xffe4c1,2.7);
  sun.position.set(-8,12,7);
  const edge=new T.DirectionalLight(0xb598ff,3);edge.position.set(4,5,-9);
  world.add(sun,edge,new T.HemisphereLight(0xf4eeff,0x493669,1.7));
  const material=(color:number,lit=false)=>new T.MeshStandardMaterial({color,roughness:.49,metalness:.32,emissive:lit?color:0,emissiveIntensity:.62});
  const ink=material(0x262239),iron=material(0x756d90),jade=material(0xc6bfd0),gold=material(0xe29751),fire=material(0xffab53,true),ice=material(0xbca4ff,true);
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,24);
  function part(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);world.add(o);return o
  }
  function block(x:number,y:number,z:number,a:number,b:number,c:number,m=iron){
   const o=part(cube,m,x,y,z);o.scale.set(a,b,c);return o
  }
  function drum(x:number,y:number,z:number,r:number,h:number,m=iron){
   const o=part(tube,m,x,y,z);o.scale.set(r,h,r);return o
  }
  type V=[number,number,number];
  function pipe(a:V,b:V,r=.075,m=gold){
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);
   const mid=v.addScaledVector(d,.5);
   const o=drum(mid.x,mid.y,mid.z,r,d.length(),m);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
  }
  block(0,-.32,0,28,.56,13,ink);
  block(0,-.055,0,27.92,.05,12.92,iron);
  for(let i=-6;i<=6;i++)block(0,-.02,i,27,.012,.015,jade);
  for(let i=-13;i<=13;i++)block(i,-.02,0,.015,.012,12,jade);
  for(const z of [-6.4,6.4])block(0,-.23,z,28,.044,.21,fire);
  // Coal gallery and trussed belt
  block(-11.5,.73,1.2,3,1.46,2.6,iron);
  for(const sign of [-1,1])block(-11.5,1.71,1.2+sign*.72,3.3,.14,1.6,ink).rotation.x=sign*.36;
  for(const z of [.8,1.6]){
   pipe([-10,1.12,z],[-5,3.7,z],.095,fire);
   pipe([-10,1.65,z],[-5,4.23,z],.07,jade);
   for(let i=0;i<5;i++){
    const x=-10+i,y=1.12+i*.516;
    pipe([x,0,z],[x,y+.53,z],.055,ink);
    pipe([x,y,z],[x+1,y+1.046,z],.045,jade);
   }
  }
  block(-7.5,2.41,1.2,5.65,.14,.8,ink).rotation.z=.476;
  for(const z of [-1.6,0,1.6]){
   drum(-5,1.78,z,.68,3.56,jade);
   for(const y of [.4,2.8,3.55])drum(-5,y,z,.72,.13,ink);
   pipe([-5,3.7,z],[-3.1,3.7,z]);pipe([-3.1,3.7,z],[-3.1,1.3,z]);pipe([-3.1,1.3,z],[0,1.3,z])
  }
  // Boiler, galleries and flue stacks
  block(0,3.6,0,3.5,7.2,3.5,iron);
  for(let i=0;i<6;i++){
   block(0,1+i*1.15,0,4,.14,4,ink);
   block(0,1.16+i*1.15,1.77,3.4,.08,.08,fire);
  }
  for(const x of [-1.95,1.95])for(const z of [-1.95,1.95])block(x,3.7,z,.14,7.4,.14,jade);
  for(const x of [-2.7,-1.35]){
   part(new T.CylinderGeometry(.29,.54,9.4,24),jade,x,4.7,-3.4);
   for(let i=0;i<3;i++)drum(x,9.25-i*.5,-3.4,.34,.19,gold);
   drum(x,9.42,-3.4,.3,.06,ink)
  }
  for(const z of [.2,1.05]){
   pipe([1,6.2,z],[4,6.2,z],.14,jade);pipe([4,6.2,z],[4,2,z],.14,jade)
  }
  // Cooling towers use a revolved waist profile
  const shell=new T.LatheGeometry(Array.from({length:25},(_,i)=>{
   const u=i/24;return new T.Vector2(.98+1.72*(u-.73)**2,5.15*u)
  }),40);
  const ceramic=material(0xc8bfc5);ceramic.side=T.DoubleSide;
  for(const x of [3.1,7.2]){
   part(shell,ceramic,x,.35,-3.9);
   drum(x,.18,-3.9,1.91,.36,ink);
   drum(x,5.38,-3.9,1.11,.05,ink)
  }
  block(5, .66,2,5,1.32,3.4,ink);
  for(let i=0;i<7;i++){
   const r=.56+i*.094;
   drum(3.35+i*.52,2.5,2,r,.51,i%2?gold:jade).rotation.z=Math.PI/2
  }
  pipe([2.6,2.5,2],[8.6,2.5,2],.19,iron);
  drum(8.25,2.5,2,.87,2,iron).rotation.z=Math.PI/2;
  for(let i=0;i<5;i++)block(8.25,1.78+i*.28,2.81,1.8,.08,.11,jade);
  block(8.25,.82,2,2.15,1.64,2,ink);
  for(const z of [-2,2]){
   for(const d of [-1,1]){
    pipe([11+d,0,z],[11,6.15,z],.072,jade);
    for(let k=0;k<5;k++)pipe([11+d*(1-k/6),k,z],[11-d*(1-(k+1)/6),k+1,z],.04,iron);
   }
   for(const y of [4.1,5.15])block(11,y,z,3,.12,.16,jade);
  }
  for(const x of [9.75,12.25])pipe([x,5.15,-2],[x,5.15,2],.044,fire);
  const marker=part(new T.TorusGeometry(2.22,.048,8,64),ice,0,.08,0);
  marker.rotation.x=Math.PI/2;
  let active=-1,visible=true,disposed=false;
  function draw(){if(!disposed&&visible&&!document.hidden)renderer.render(world,cam)}
  function position(i:number){
   active=i;
   marker.visible=i>=0;
   const [x,y,z]=centers[i]||[0,2,0];
   marker.position.set(x,.08,z);
   orbit.target.set(x,y,z);
   const distance=(i<0?1:.42)*Math.max(27,45/cam.aspect);
   cam.position.set(.35,.52,1).normalize().multiplyScalar(distance).add(orbit.target);
   orbit.update();draw()
  }
  focus.current=position;
  const size=new ResizeObserver(()=>{
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
   cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h);position(active)
  });
  size.observe(el);
  const view=new IntersectionObserver(([v])=>{visible=v.isIntersecting;draw()});view.observe(el);
  const lost=()=>fail(true);
  canvas.addEventListener("webglcontextlost",lost);
  orbit.addEventListener("change",draw);document.addEventListener("visibilitychange",draw);
  position(-1);
  return ()=>{
   disposed=true;size.disconnect();view.disconnect();
   canvas.removeEventListener("webglcontextlost",lost);
   orbit.removeEventListener("change",draw);orbit.dispose();
   document.removeEventListener("visibilitychange",draw);
   const resources=new Set<T.BufferGeometry|T.Material>();
   world.traverse(o=>{if(o instanceof T.Mesh){resources.add(o.geometry);resources.add(o.material)}});
   resources.forEach(r=>r.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();
   focus.current=()=>{};
  }
 },[]);
 return <div className="ut-sandbox">
   {failed?<p role="alert">当前设备无法显示三维模型，请关闭沙盘使用二维导览。</p>:<div className="ut-model" ref={host} aria-label="火电厂工艺模型"/>}
   <div className="ut-model-tools">
    <button onClick={()=>focus.current(-1)}>全景</button>
    {points.map((p,i)=><button key={p.id} aria-pressed={index===i} onClick={()=>{focus.current(i);select(i)}}>{p.label}</button>)}
   </div>
   <p aria-live="polite">{points[index].caption}</p>
 </div>
}

