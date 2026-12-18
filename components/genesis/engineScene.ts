import * as T from "three";
import type {Frame} from "./frame";
import type {Plan,XYZ} from "./kinematics";

const V=T.Vector3;
const pi=Math.PI, toRad=pi/180;
function point([x,y,z]:XYZ){return new V(x,z,-y)}
const plain=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false});
const metal=(color:number,roughness=.27)=>new T.MeshStandardMaterial({color,metalness:.87,roughness});
const amber=0xff8b36, cyan=0x35ebff, violet=0xbf94ff;

// Workpiece +Z maps to scene +Y. All geometry and transforms stay in mm.
function bit(){
  const body=new T.Group(), flute=new T.Group(), taper=new T.Group();
  const amberCoat=metal(0xf5a854,.25), steel=metal(0xe2e1ea), slot=metal(0x50372a);
  const ball=new T.Mesh(new T.SphereGeometry(1,24,14),amberCoat);
  const mill=new T.Mesh(new T.CylinderGeometry(1,1,1,24),amberCoat);
  const neck=new T.Mesh(new T.CylinderGeometry(4,4,15,32),steel);
  neck.position.y=37.5;
  for(let k=0;k<3;k++){
    const points=Array.from({length:44},(_,j)=>{
      const a=k*pi*2/3+j*.13;
      return new V(Math.cos(a)*.977,j/43,Math.sin(a)*.977);
    });
    const groove=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),44,.097,5),slot);
    // Keep the channel section round after applying a variable cutting diameter.
    const pos=groove.geometry.getAttribute("position");
    for(let i=0;i<pos.count;i++){
      const y=Math.floor(i/6)/44;
      pos.setY(i,y+(pos.getY(i)-y)*.135);
    }
    groove.geometry.computeVertexNormals();
    flute.add(groove);
  }
  body.add(flute,ball,mill,neck,taper);
  let radius=-1;
  function set(diameter:number){
    const r=diameter*.5;
    if(radius===r)return;
    radius=r;
    ball.scale.setScalar(r);ball.position.y=r;
    mill.position.y=(25+r)/2;mill.scale.set(r,25-r,r);
    flute.position.y=r;flute.scale.set(r,18-r,r);
    for(const previous of taper.children)if(previous instanceof T.Mesh)previous.geometry.dispose();
    taper.clear();
    const transition=new T.Mesh(new T.CylinderGeometry(4,r,5,32),steel);
    transition.position.y=27.5;taper.add(transition);
  }
  return {body,set};
}

function line(points:T.Vector3[],color:number,opacity=1){
  const path=new T.BufferGeometry().setFromPoints(points);
  return new T.Line(path,new T.LineBasicMaterial({
    color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false,
  }));
}

function vector(color:number,length:number){
  const obj=new T.Group(),m=plain(color);
  const cap=new T.Mesh(new T.ConeGeometry(1.95,5,14),m);
  const stem=new T.Mesh(new T.CylinderGeometry(.47,.47,length-5,8),m);
  cap.position.y=length-2.5;stem.position.y=(length-5)*.5;
  obj.add(cap,stem);
  // Draw these vectors over the tool holder, to keep the spindle axis visible.
  m.depthTest=false;m.depthWrite=false;
  m.transparent=true;m.opacity=.97;
  obj.children.forEach(c=>c.renderOrder=8);
  return obj;
}

function coordinateSystem(){
  const axes=new T.Group();
  const axis=vector(amber,41),normal=vector(cyan,32),tangent=vector(violet,33);
  axes.add(axis,normal,tangent);
  const up=new V(0,1,0);
  const circles=new T.Group();
  for(const index of [0,1]){
    const r=index?72:93;
    const color=index?cyan:violet;
    const loop=Array.from({length:121},(_,i)=>{
      const a=i*pi/60;
      return index?new V(r*Math.cos(a),1,r*Math.sin(a)):new V(0,r*Math.cos(a),r*Math.sin(a));
    });
    circles.add(line(loop,color,.7));
    const extent=index?new V(0,95,0):new V(145,0,0);
    circles.add(line([extent.clone().negate(),extent],color,.8));
  }
  function update({pose}:Frame){
    axes.position.copy(point(pose.contact));
    axis.quaternion.setFromUnitVectors(up,point(pose.axis).normalize());
    normal.quaternion.setFromUnitVectors(up,point(pose.normal).normalize());
    tangent.quaternion.setFromUnitVectors(up,point(pose.tangent).normalize());
  }
  return {axes,circles,update};
}

// Keep swept contact lines separate from the rapid air moves. Showing every
// rapid at once would obscure the cutting zone behind a cage of lines.
function paths(){
  const root=new T.Group();
  const blades=14, steps=144, cutting=96;
  const segments=blades*cutting;
  function stroke(color:number, opacity:number) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.BufferAttribute(new Float32Array(segments*6),3));
    const path=new T.LineSegments(g,new T.LineBasicMaterial({
      color,opacity,transparent:opacity<1,toneMapped:false,depthWrite:false,
    }));
    root.add(path);
    return path;
  }
  const next=stroke(0xff9a4d,.95),past=stroke(0xff4817,1),hot=stroke(0xffeca0,1);
  const bridge=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({
    color:0xffbe7d,opacity:.93,transparent:true,toneMapped:false,dashSize:1.2,gapSize:.8,
  }));
  root.add(bridge);
  let plan:Plan|undefined;
  let current=-1;
  function update(frame:Frame){
    if(plan!==frame.plan){
      plan=frame.plan;
      current=-1;
      let n=0;
      const points=next.geometry.getAttribute("position");
      for(let b=0;b<blades;b++)for(let j=0;j<=cutting;j++){
        const sample=plan.sample((b*steps+j)/(blades*steps));
        const v=point(sample.contact).addScaledVector(point(sample.normal),.18);
        if(j!==0)points.setXYZ(n++,v.x,v.y,v.z);
        if(j!==cutting)points.setXYZ(n++,v.x,v.y,v.z);
      }
      for(const path of [next,past,hot]){
        path.geometry.setAttribute("position",points);
        path.geometry.getAttribute("position").needsUpdate=true;
        path.geometry.computeBoundingSphere();
      }
    }
    const blade=frame.pose.blade;
    const cursor=Math.min(segments,blade*cutting+Math.min(cutting,Math.round((frame.progress*blades-blade)*steps)));
    const start=Math.max(cursor-15,blade*cutting);
    past.geometry.setDrawRange(0,start*2);
    next.geometry.setDrawRange(cursor*2,(segments-cursor)*2);
    hot.geometry.setDrawRange(start*2,(cursor-start)*2);
    if(blade!==current){
      current=blade;
      const pts=Array.from({length:steps-cutting+1},(_,j)=>
        point(frame.plan.sample((blade*steps+cutting+j)/(blades*steps)).tip));
      bridge.geometry.setFromPoints(pts);
      bridge.geometry.computeBoundingSphere();
      if(!bridge.geometry.getAttribute("lineDistance"))bridge.computeLineDistances();
      else {
        const distances=bridge.geometry.getAttribute("lineDistance");
        let length=0;
        for(let j=1;j<pts.length;j++){
          length+=pts[j].distanceTo(pts[j-1]);
          distances.setX(j,length);
        }
        distances.needsUpdate=true;
      }
    }
    bridge.visible=frame.pose.phase!=="cut" || frame.mode==="cam";
  }
  return {root,update};
}

function find(parent:T.Object3D,name:string){
  const node=parent.getObjectByName(name);
  if(!node)throw new Error("Missing machine axis "+name);
  return node;
}

export function createScene(machine:T.Group,work:T.Group) {
  const world=new T.Scene(),camera=new T.PerspectiveCamera(40,1,1,5000);
  const base=find(machine,"BASE"),shell=find(machine,"SHELL");
  const A=find(machine,"A"),C=find(machine,"C");
  const X=find(machine,"X"),Y=find(machine,"Y"),Z=find(machine,"Z"),spin=find(machine,"SPIN");
  const carriage=[...X.children.filter(child=>child!==Y),...Y.children.filter(child=>child!==Z)];
  const cutting=bit(),trace=paths(),coords=coordinateSystem();
  const holder=new T.Group();
  holder.add(work,trace.root,coords.axes);
  A.add(coords.circles);C.add(holder);spin.add(cutting.body);
  world.add(machine);
  const contact=new T.Mesh(new T.SphereGeometry(1.1,16,10),plain(0xffe69f));
  holder.add(contact);
  const skins=new Map<T.Material,T.Material>();
  const covers:{mesh:T.Mesh;outer:T.Material;inner:T.Material}[]=[];
  shell.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||Array.isArray(mesh.material))return;
    const outside=mesh.material;
    let inside=skins.get(outside);
    if(!inside){
      inside=new T.MeshBasicMaterial({color:0x9a92ee,opacity:.12,transparent:true,depthWrite:false,toneMapped:false});
      skins.set(outside,inside);
    }
    covers.push({mesh,outer:outside,inner:inside});
  });
  const target=new V(),view=new V();
  function update(frame:Frame,aspect:number){
    const {pose,mode,explode,diameter}=frame;
    const cam=mode==="cam",axes=mode==="axes",detail=cam||axes;
    A.rotation.x=pose.a*toRad; C.rotation.y=pose.c*toRad;
    A.position.y=explode*60;
    C.position.y=explode*79;
    holder.position.y=explode*94;
    X.position.set(pose.tcp[0]+explode*140,explode*212,0);
    Y.position.set(0,0,-pose.tcp[1]+explode*90);
    Z.position.set(0,pose.tcp[2]+explode*112,0);
    spin.rotation.y=frame.spin;
    cutting.set(diameter);
    shell.position.set(-603*explode,0,130*explode);
    base.visible=shell.visible=!detail;
    for(const rail of carriage)rail.visible=!detail;
    for(const c of covers)c.mesh.material=mode==="xray"?c.inner:c.outer;
    coords.axes.visible=coords.circles.visible=axes;
    if(axes)coords.update(frame);
    trace.root.visible=detail;
    if(detail)trace.update(frame);
    contact.visible=pose.phase==="cut" && explode<.03;
    contact.position.copy(point(pose.contact));
    contact.scale.setScalar(.97+.28*frame.beat);

    const far=mode==="xray";
    const pivot=cam?24:axes?24:far?50:23;
    const horizontal=cam?154:axes?238:far?664:395;
    const zoom=Math.max(.2,frame.zoom);
    const width=horizontal/zoom+explode*245;
    const tilt=(cam?.51:axes?.52:far?.29:.36)+frame.pitch;
    const azimuth=(cam?.81:axes?.69:far?-.32:.52)+frame.yaw;
    const field=36*toRad;
    const distance=width/(2*Math.tan(field/2))/Math.min(Math.max(.3,aspect),1.35);
    target.set(cam?22+pose.tcp[0]*.32:detail?10:-115*explode,
      (cam?17+pose.tcp[2]*.4:pivot)+explode*111+Math.max(0,1-zoom)*48,
      cam?-pose.tcp[1]*.35:0);
    view.set(Math.sin(azimuth)*Math.cos(tilt),Math.sin(tilt),Math.cos(azimuth)*Math.cos(tilt));
    camera.position.copy(view).multiplyScalar(distance).add(target);
    camera.aspect=aspect;camera.near=Math.max(1,distance*.006);camera.far=distance+2800;
    camera.updateProjectionMatrix();camera.lookAt(target);
    camera.updateMatrixWorld();
    world.updateMatrixWorld();
  }
  function restore(){
    for(const c of covers)c.mesh.material=c.outer;
    skins.forEach(m=>m.dispose());
  }
  return {world,camera,update,restore,contact};
}
