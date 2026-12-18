// Geometric study only. No control-specific interpolation, postprocessor,
// stock allowance, tolerances or machine collision guarantees.
import { bladeCount, crown, type XYZ } from "../cam/trajectory";
export type { XYZ };
export type Strategy = "base" | "smooth";
export type Phase = "cut" | "lift" | "transfer" | "approach";
export interface Pose {
  a: number; c: number; // Degrees, unwrapped. Table = Rx(A) Rz(C).
  tcp: XYZ; // Lowest point of the ball, machine coordinates.
  tip: XYZ; // Same point in part coordinates.
  contact: XYZ; // Nominal crown point; retract uses a moving reference only.
  axis: XYZ; normal: XYZ; tangent: XYZ; // All in part coordinates.
  blade: number; phase: Phase;
  clearance: number; // Sampled shank/holder margin, mm. Excludes cutting end.
}
export interface Plan {
  sample: (t:number) => Pose;
  length: number; rapid: number; cut: number; // Machine TCP chord sums, mm.
  minClearance: number;
  strategy: Strategy; tilt: number; diameter: number;
}

const rad = Math.PI / 180;
const pitch = 360 / bladeCount;
const ease = (x:number) => x*x*(3-2*x);
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
function unit(x:number,y:number,z:number):XYZ {
  const n=Math.hypot(x,y,z);
  return [x/n,y/n,z/n];
}
function blend(u:XYZ,v:XYZ,t:number): XYZ {
  return [mix(u[0],v[0],t),mix(u[1],v[1],t),mix(u[2],v[2],t)];
}

export function toMachine([x,y,z]:XYZ,a:number,c:number):XYZ {
  const ca=Math.cos(a*rad),sa=Math.sin(a*rad),cc=Math.cos(c*rad),sc=Math.sin(c*rad);
  const b=sc*x+cc*y;
  return [cc*x-sc*y,ca*b-sa*z,sa*b+ca*z];
}

export function toPart([x,y,z]:XYZ,a:number,c:number):XYZ {
  const ca=Math.cos(a*rad),sa=Math.sin(a*rad),cc=Math.cos(c*rad),sc=Math.sin(c*rad);
  const b=ca*y+sa*z;
  return [cc*x+sc*b,cc*b-sc*x,-sa*y+ca*z];
}

// The two sides of the narrow top strip span the azimuthal direction.
// Its analytic normal therefore lies in a meridian plane.
function cutting(i:number,u:number,strategy:Strategy,tilt:number,radius:number):Pose {
  const reverse = strategy==="smooth" && i%2===1;
  const f=reverse?1-u:u;
  const s=i%2 ? .31+.69*f : f;
  const contact=crown(i,f);
  const r=Math.hypot(contact[0],contact[1]);
  const cos=contact[0]/r,sin=contact[1]/r;
  const dr=37.8*s**.4,dz=-59.4*(1-s)**.8;
  const dTheta=1.9-s+.576*(1-s)**.8;
  const normal=unit(-dz*cos,-dz*sin,dr);
  const sign=reverse?-1:1;
  const tangent=unit(sign*(dr*cos-r*sin*dTheta),sign*(dr*sin+r*cos*dTheta),sign*dz);
  // Keep the cutting zone to the right of the hub with an outward lead.
  // Do not use atan2 for C: an angle wrap would reverse the table in mid-cut.
  const sweep=1.4*s+.5*s*(1-s)-.32*(1-s)**1.8;
  const a=tilt*(.47+.53*Math.cos((s-.26)*Math.PI/1.48)**2);
  const c=(.27+.38*s-sweep)/rad-i*pitch;
  const axis=toPart([0,0,1],a,c);
  const centre:XYZ=[contact[0]+radius*normal[0],contact[1]+radius*normal[1],contact[2]+radius*normal[2]];
  const tcp=toMachine(centre,a,c);
  tcp[2]-=radius;
  return {a,c,tcp,tip:toPart(tcp,a,c),contact,axis,normal,tangent,blade:i%bladeCount,phase:"cut",clearance:0};
}

// Sparse samples of the same parametric vanes and hub used by Blender.
// Check the two flanks as well as top centre lines, especially near splitters.
function impellerSamples(){
  const coords:number[]=[];
  for(let i=0;i<bladeCount;i++)for(let j=0;j<=32;j++){
    const short=i%2===1,s=short ? .31+.69*j/32 : j/32;
    coords.push(...crown(i,j/32));
    for(let k=0;k<=7;k++){
      const v=k/7;
      const r=mix(11+47*s,31+27*s**1.4,v);
      const z=mix(8+41*(1-s)**3,16+33*(1-s)**1.8,v);
      const angle=i*pitch*rad+1.35*s+.5*s*(1-s)+v*(-.32*(1-s)**1.8+.05*s);
      const w=(.69+.23*Math.sin(Math.PI*s)+.54*(1-v)**5)*(short ? .88 : 1)/r;
      for(const dir of [-1,1])coords.push(r*Math.cos(angle+dir*w),r*Math.sin(angle+dir*w),z);
    }
  }
  for(let k=0;k<96;k++){
    const p=k*2*Math.PI/96;
    for(let j=-2;j<=20;j++){
      const r=j<0?(j===-2?5.9:8.75):11+47*j/20;
      const z=j<0?56:8+41*(1-j/20)**3;
      coords.push(r*Math.cos(p),r*Math.sin(p),z);
    }
  }
  // Static spatial buckets, shared by both strategies and all slider settings.
  // Each bucket fits inside a sphere of radius 6 sqrt(3) mm.
  const cells=new Map<number,number[]>();
  for(let i=0;i<coords.length;i+=3){
    const x=Math.floor(coords[i]/12),y=Math.floor(coords[i+1]/12),z=Math.floor(coords[i+2]/12);
    const key=x+32*y+1024*z;
    let cell=cells.get(key);
    if(!cell){
      cell=[x*12+6,y*12+6,z*12+6];
      cells.set(key,cell);
    }
    cell.push(coords[i],coords[i+1],coords[i+2]);
  }
  return Array.from(cells.values(),c=>new Float32Array(c));
}
let samples:Float32Array[]|undefined;

// Signed distance in the radial/axial cross-section of a finite cylinder.
function cylinder(r:number,h:number,lo:number,hi:number,outer:number){
  const x=r-outer, y=Math.max(lo-h,h-hi);
  return x>0 && y>0 ? Math.sqrt(x*x+y*y) : Math.max(x,y);
}
function gap(p:Pose,radius:number){
  const cells=samples??(samples=impellerSamples());
  const [tx,ty,tz]=p.tip, [ax,ay,az]=p.axis;
  let min=Infinity;
  for(const cloud of cells){
    const x=cloud[0]-tx,y=cloud[1]-ty,z=cloud[2]-tz;
    const h=x*ax+y*ay+z*az, bound=min+10.4;
    if(h+bound<10)continue;
    const reach=bound+(h+bound<45?4:h+bound<58?11:h+bound<69?17.5:h+bound<93?25:35);
    if(x*x+y*y+z*z-h*h>reach*reach)continue;
    for(let i=3;i<cloud.length;i+=3){
      const dx=cloud[i]-tx,dy=cloud[i+1]-ty,dz=cloud[i+2]-tz;
      const height=dx*ax+dy*ay+dz*az;
      if(10-height>=min)continue;
      const r=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-height*height));
      // Circumscribed shank and chuck steps. Cutting flutes (0..10 mm)
      // intentionally excluded. This is a proximity cue, not a safety test.
      min=Math.min(min,cylinder(r,height,10,25,radius),cylinder(r,height,25,45,4));
      if(45-height<min)min=Math.min(min,cylinder(r,height,45,58,11),cylinder(r,height,58,69,17.5),
        cylinder(r,height,69,93,25),cylinder(r,height,93,105,35));
    }
  }
  return min;
}

const divisions=144;
export function plan(strategy:Strategy,tilt=27,diameter=4):Plan {
  const radius=diameter/2;
  const cutAt=(i:number,u:number)=>cutting(i,u,strategy,tilt,radius);
  const starts=Array.from({length:bladeCount+1},(_,i)=>cutAt(i,0));
  const ends=Array.from({length:bladeCount},(_,i)=>cutAt(i,1));
  function pose(i:number,u:number):Pose {
    if(u<6/9)return cutAt(i,ease(u*1.5));
    const from=ends[i], to=starts[i+1];
    const z=strategy==="base"?96:Math.max(from.tcp[2],to.tcp[2])+10;
    const stage=u*9-6;
    const v=ease(Math.min(1,Math.max(0,stage-1)));
    const a=mix(from.a,to.a,v),c=mix(from.c,to.c,v);
    const tcp=blend(from.tcp,to.tcp,v);
    tcp[2]=stage<1?mix(from.tcp[2],z,ease(stage)):stage<2?z:mix(z,to.tcp[2],ease(stage-2));
    const reference=v<.5?from:to;
    return {a,c,tcp,tip:toPart(tcp,a,c),axis:toPart([0,0,1],a,c),
      contact:blend(from.contact,to.contact,v),normal:reference.normal,tangent:reference.tangent,
      blade:i,phase:stage<1?"lift":stage<2?"transfer":"approach",clearance:0};
  }

  // By sevenfold rotational symmetry only one long/short pair is needed.
  // Both cut and rapid samples include their common boundary exactly.
  const margins=new Float64Array(2*divisions+1);
  let cut=0,rapid=0,minClearance=Infinity;
  for(let i=0;i<2;i++){
    let prev=starts[i].tcp;
    for(let j=0;j<=divisions;j++){
      const p=pose(i,j/divisions),next=p.tcp;
      const dist=Math.hypot(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
      if(j<=divisions*2/3)cut+=dist;
      else rapid+=dist;
      prev=next;
      const margin=gap(p,radius);
      margins[i*divisions+j]=margin;
      minClearance=Math.min(minClearance,margin);
    }
  }
  cut*=bladeCount/2;
  rapid*=bladeCount/2;
  function sample(t:number){
    const n=Math.max(0,Math.min(1,t))*bladeCount;
    const i=Math.min(bladeCount-1,Math.floor(n)),u=n-i;
    const p=pose(i,u);
    const f=(i%2+u)*divisions,j=Math.min(margins.length-2,Math.floor(f));
    p.clearance=mix(margins[j],margins[j+1],f-j);
    return p;
  }
  return {sample,length:cut+rapid,rapid,cut,minClearance,strategy,tilt,diameter};
}
