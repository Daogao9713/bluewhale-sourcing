import * as T from "three";
import { bladeCount, crown, cutFraction, toolPosition } from "./trajectory";

// A compact HDR studio. The strip lights are reflected in the metal even on
// devices where floating-point render targets are unavailable (PMREM fallback).
export function studio(renderer: T.WebGLRenderer) {
  const room = new T.Scene();
  room.background = new T.Color(0x37394f);
  const plane = new T.PlaneGeometry();
  const cards: T.MeshBasicMaterial[] = [];
  function panel(x: number, y: number, z: number, w: number, h: number, hex: number, power: number) {
    const m = new T.MeshBasicMaterial({color: hex, side:T.DoubleSide});
    m.color.multiplyScalar(power);
    const box = new T.Mesh(plane,m);
    box.position.set(x,y,z);
    box.scale.set(w,h,1);
    box.lookAt(0,0,0);
    room.add(box);
    cards.push(m);
  }
  panel(-9,9,8,15,6,0xe2efff,5.1);
  panel(1,12,-6,14,3,0xffedd6,4);
  panel(-10,2,-8,13,8,0xadabff,3.6);
  panel(7,5,-8,5,12,0xebdfff,4.6);
  panel(9,1,3,4,13,0xf4ebde,4.1);
  panel(-4,-1,9,5,10,0xaccaff,2);
  panel(5,-7,6,14,1.4,0xffc68a,2.5);
  panel(-6,-9,-3,10,2,0x87b4ff,1.7);
  const generator = new T.PMREMGenerator(renderer);
  const rt = generator.fromScene(room,0.015,0.1,100,{size:128});
  generator.dispose();
  plane.dispose();
  cards.forEach(m=>m.dispose());
  return rt;
}

const tau = 2 * Math.PI;

function radial(stops: [number,string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [t,color] of stops) grad.addColorStop(t,color);
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,128,128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function register(scene:T.Scene) {
  const shade = new T.Mesh(new T.PlaneGeometry(153,153),new T.MeshBasicMaterial({
    map:radial([[0,"#080423bb"],[0.66,"#0909249f"],[1,"#08052300"]]),
    transparent:true, depthWrite:false, toneMapped:false,
  }));
  shade.rotation.x = -Math.PI/2;
  shade.position.y = -2;
  const marks:T.Vector3[] = [];
  function point(r:number,i:number) {
    return new T.Vector3(Math.cos(i*tau)*r,-1,Math.sin(i*tau)*r);
  }
  for(let i=0;i<240;i++){
    marks.push(point(66,i/240),point(i%10 ? 67.1:70,i/240));
    marks.push(point(64,i/240), point(64,(i+1)/240));
    if(i%60<15) marks.push(point(70.8,i/240),point(70.8,(i+1)/240));
  }
  const scale = new T.LineSegments(new T.BufferGeometry().setFromPoints(marks),new T.LineBasicMaterial({
    color:0x8cabc9, transparent:true, depthWrite:false, opacity:.61,toneMapped:false,
  }));
  scene.add(shade,scale);
}

// Use a technical section grid on the actual surfaces. A raw triangle
// wireframe would obscure the vanes at the GLB's machining resolution.
export function contours() {
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying vec3 p;
      varying vec3 n;
      varying vec3 gaze;
      void main(){
        p = position;
        vec4 eye = modelViewMatrix * vec4(position,1.);
        gaze = -eye.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader:`
      varying vec3 p;
      varying vec3 n;
      varying vec3 gaze;
      void main(){
        float r = length(p.xz);
        float angle = atan(p.z,p.x);
        vec3 cell = vec3(p.y/2., r/3., angle*8.91267681);
        vec3 grad = max(fwidth(cell),vec3(0.00005));
        vec3 dist = abs(fract(cell+0.5)-0.5)/grad;
        vec3 lines = (1.-smoothstep(vec3(.09),vec3(.88),dist))
          *smoothstep(vec3(.002),vec3(.012),grad);
        float side = 1.-abs(dot(normalize(n),normalize(gaze)));
        float line = max(max(lines.x,lines.y),lines.z);
        gl_FragColor = vec4(mix(vec3(.011,.029,.055),vec3(.18,.68,.91),line*.79)
          +vec3(.63,.78,.92)*pow(side,3.),1.);
        #include <colorspace_fragment>
      }`,
  });
}

function cutter() {
  const spindle = new T.Group();
  const steel = new T.MeshStandardMaterial({color:0xe1e7ec,metalness:.89,roughness:.21});
  const graphite = new T.MeshStandardMaterial({color:0x323546,metalness:.68,roughness:.32});
  const flute = new T.MeshStandardMaterial({color:0xffb75e,metalness:.84,roughness:.26});
  const stripe = new T.MeshBasicMaterial({color:0xff4713,toneMapped:false});
  function turn(mat:T.Material,pairs:number[][]) {
    const lathe = new T.LatheGeometry(pairs.map(([r,h])=>new T.Vector2(r,h)),48);
    spindle.add(new T.Mesh(lathe,mat));
  }
  turn(flute,[[0,0],[.76,.24],[1.16,.66],[1.41,1.41],[1.41,14],[1.6,15],[1.6,22]]);
  for(let i=0;i<3;i++) {
    const points = Array.from({length:48},(_,n)=>{
      const theta = n/47*5+i*tau/3;
      return new T.Vector3(1.38*Math.cos(theta),1.32+n*.25,1.38*Math.sin(theta));
    });
    spindle.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.18,6),graphite));
  }
  turn(steel,[[0,20],[3.2,20],[4.2,21],[4.45,26],[5,26.6],[5,29],[6,30],[6,36]]);
  turn(graphite,[[0,30],[6,30],[7,31],[7,41],[6,42],[6,43],[9,45],[9,65],[0,65]]);
  turn(stripe,[[7.03,39],[7.03,40.4]]);
  for (const h of [32,33,34,35,36]) turn(steel,[[7.02,h],[7.02,h+.36]]);
  turn(steel,[[0,43],[8.6,43],[10,44.4],[10,49],[9,50],[9,55],[10.4,56.4],[10.4,67],[0,67]]);
  return spindle;
}

export function machining() {
  const group = new T.Group(), spindle = cutter();
  const light = new T.PointLight(0xff5014,180,16,2);
  const spark = new T.Sprite(new T.SpriteMaterial({
    map:radial([[0,"#ffffff"],[.1,"#fff4c8"],[.25,"#ff8539cc"],[.56,"#ff37054a"],[1,"#ff300000"]]),
    depthWrite:false, blending:T.AdditiveBlending, toneMapped:false,
  }));
  group.add(spindle,light,spark);
  const active = new T.MeshBasicMaterial({color:0xff4d19,toneMapped:false});
  const planned = new T.MeshBasicMaterial({color:0xff9a49,transparent:true,opacity:.63,toneMapped:false,depthWrite:false});
  const lead = new T.LineDashedMaterial({color:0xffcf85,dashSize:1.4,gapSize:.85,toneMapped:false,transparent:true,opacity:.78});
  const paths = Array.from({length:bladeCount},(_,i) => {
    const points = Array.from({length:85},(_,j)=>{
      const [x,y,z] = crown(i,j/84);
      return new T.Vector3(x,z+.19,-y);
    });
    const base = new T.TubeGeometry(new T.CatmullRomCurve3(points),84,.185,6);
    const done = new T.Mesh(base,active);
    const next = new T.Mesh(base.clone(),planned);
    const lift = Array.from({length:61},(_,j)=>{
      const [x,y,z] = toolPosition((i+cutFraction+j/60*(1-cutFraction))/bladeCount);
      return new T.Vector3(x,z,-y);
    });
    const bridge = new T.Line(new T.BufferGeometry().setFromPoints(lift),lead);
    bridge.computeLineDistances();
    group.add(done,next,bridge);
    return {done,next,bridge};
  });
  function update(progress:number,beat:number){
    const step = progress*bladeCount;
    const [x,y,z] = toolPosition(progress);
    spindle.position.set(x,z,-y);
    spindle.rotation.y = progress*tau*260;
    light.position.set(x,z+2.1,-y);
    light.intensity = 116 + beat*55;
    spark.position.set(x,z+.42,-y);
    spark.scale.setScalar((step%1<cutFraction?12:5)+beat*3);
    paths.forEach(({done,next,bridge},i)=>{
      const n = Math.floor(T.MathUtils.clamp((step-i)/cutFraction,0,1)*84)*36;
      done.geometry.setDrawRange(0,n);
      next.geometry.setDrawRange(n,84*36-n);
      bridge.visible = i===Math.floor(step)%bladeCount && step%1>=cutFraction;
    });
  }
  return {group,update};
}
