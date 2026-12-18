// Software path for devices without WebGL2. The geometry, articulated hierarchy,
// camera, draw ranges and all transforms are shared with the GPU scene.
import * as T from "three";

type Surface = T.Material & {
  color?: T.Color;
  emissive?: T.Color;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  isMeshBasicMaterial?: boolean;
  isShaderMaterial?: boolean;
};

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const byte = (x: number) => Math.max(0, Math.min(255, x | 0));
const pack = (r: number, g: number, b: number) => (255 << 24) | (byte(b) << 16) | (byte(g) << 8) | byte(r);

// A reflected studio with soft overhead strips, indigo rim and a warm kick.
// Lookup per covered pixel instead of per vertex to keep broad bevels smooth.
function studio() {
  const bank = new Float32Array(65536 * 4);
  const glow = (x: number, width: number) => Math.exp(-(x*x)/(width*width));
  for (let j=0; j<256; ++j) for (let i=0; i<256; ++i) {
    let x=(i-128)/119, y=(j-128)/119;
    const len=Math.sqrt(x*x+y*y);
    if(len>1) { x/=len; y/=len; }
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const rx=2*z*x, ry=2*z*y, rz=2*z*z-1;
    const key=glow(ry-.68+.2*rx, .2)*clamp(rz+.85);
    const tall=glow(rx+.82-.12*ry,.115)*clamp(rz+1.35);
    const strip=glow(rx-.46+.19*ry,.1)*clamp(rz+.37);
    const skylight=glow(ry-.95,.14)+.35*glow(rx+.35,.47)*glow(ry-.43,.37);
    const rim=glow(rz+.72,.19)*clamp(.4+ry+rx*.35);
    const blue=glow(rx-.78+ry*.13,.2)*clamp(.62-rz)+glow(ry+.91,.14)*.68;
    const amber=glow(ry+.57,.12)*clamp(-rx+.15);
    const diffuse=.22+.58*clamp(.76*y-.5*x+.5*z)+.18*y+.11*(1-z);
    const spec=.14+.22*clamp(ry+.1)+key*.68+tall*.66+strip*.69+skylight*.69+rim*.67;
    const slot=(i+j*256)*4;
    bank[slot]=spec+amber*.88+blue*.25;
    bank[slot+1]=spec*1.04+amber*.36+blue*.21;
    bank[slot+2]=spec*1.13+amber*.13+blue*.83;
    bank[slot+3]=diffuse;
  }
  return bank;
}

function roll(x:number) {
  const knee=158;
  return x<knee?x:knee+97*(1-Math.exp((knee-x)/97));
}
function matcap(bank: Float32Array, m: Surface) {
  const lut=new Uint32Array(65536);
  const c=m.color ?? new T.Color(0x587fa8);
  const r=Math.sqrt(c.r), g=Math.sqrt(c.g), b=Math.sqrt(c.b);
  if(m.isMeshBasicMaterial) return lut.fill(pack(255*r,255*g,255*b));
  const intensity=m.emissiveIntensity ?? 0;
  const er=Math.sqrt((m.emissive?.r ?? 0)*intensity);
  const eg=Math.sqrt((m.emissive?.g ?? 0)*intensity);
  const eb=Math.sqrt((m.emissive?.b ?? 0)*intensity);
  const metallic=m.metalness ?? .5, rough=m.roughness ?? .4;
  const spec=.17+metallic*.82*(1-.55*rough), gloss=.19*(1-metallic)*(1-rough);
  const diff=1.03-.73*metallic*(1-.47*rough);
  for(let i=0;i<65536;i++) {
    const j=i*4;
    const light=bank[j+3]*diff;
    lut[i]=pack(
      roll(238*(r*light+(r*spec+gloss)*bank[j]+er)),
      roll(242*(g*light+(g*spec+gloss)*bank[j+1]+eg)),
      roll(252*(b*light+(b*spec+gloss)*bank[j+2]+eb))
    );
  }
  return lut;
}

type Vertices = {
  px: Float32Array; py: Float32Array; iz: Float32Array;
  u: Float32Array; v: Float32Array;
};
function vertices(size: number): Vertices {
  return {px:new Float32Array(size),py:new Float32Array(size),iz:new Float32Array(size),
    u:new Float32Array(size),v:new Float32Array(size)};
}

// Coordinates represent pixel centres. Sorting the triangle by screen Y
// and filling spans avoids a bounding-box walk for slender machining marks.
function fill(points: Vertices, start:number, middle:number, end:number,
              w:number, h:number, z:Float32Array, colors:Uint32Array, lut:Uint32Array,
              side:number, opacity:number, depthTest:boolean) {
  const {px,py,iz,u,v}=points;
  let a=start,b=middle,c=end;
  const x0=px[a],x1=px[b],x2=px[c],y0=py[a],y1=py[b],y2=py[c];
  if((x0<0 && x1<0 && x2<0)||(x0>=w && x1>=w && x2>=w)
    ||(y0<0 && y1<0 && y2<0)||(y0>=h && y1>=h && y2>=h))return;
  const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
  if(side===0?area>=-.001:side===1?area<=.001:Math.abs(area)<.001)return;
  if(py[a]>py[b]) {const d=a;a=b;b=d;}
  if(py[b]>py[c]) {const d=b;b=c;c=d;}
  if(py[a]>py[b]) {const d=a;a=b;b=d;}
  const ya=py[a],yb=py[b],yc=py[c];
  const top=Math.max(0,Math.ceil(ya)), bottom=Math.min(h,Math.ceil(yc));
  if(top>=bottom)return;

  const height=yc-ya;
  const longX=(px[c]-px[a])/height, longZ=(iz[c]-iz[a])/height;
  const longU=(u[c]-u[a])/height, longV=(v[c]-v[a])/height;
  const mid=yb-ya, along=px[b]-px[a]-longX*mid;
  if(Math.abs(along)<1e-7)return;
  const dxZ=(iz[b]-iz[a]-longZ*mid)/along;
  const dxU=(u[b]-u[a]-longU*mid)/along,dxV=(v[b]-v[a]-longV*mid)/along;
  const slope1=mid===0?0:(px[b]-px[a])/mid;
  const slope2=yc===yb?0:(px[c]-px[b])/(yc-yb);
  for(let y=top;y<bottom;y++) {
    const row=y-ya;
    const anchor=px[a]+row*longX;
    const other=y<yb ? px[a]+row*slope1 : px[b]+(y-yb)*slope2;
    const left=Math.max(0,Math.ceil(Math.min(anchor,other)));
    const right=Math.min(w,Math.ceil(Math.max(anchor,other)));
    if(left>=right)continue;
    const skip=left-anchor;
    let depth=iz[a]+row*longZ+skip*dxZ;
    let xx=u[a]+row*longU+skip*dxU,yy=v[a]+row*longV+skip*dxV;
    for(let p=y*w+left, stop=y*w+right;p<stop;p++,depth+=dxZ,xx+=dxU,yy+=dxV){
      if(depthTest && z[p]>=depth)continue;
      const out=lut[(xx|0)+((yy|0)<<8)];
      if(opacity>=.995){
        colors[p]=out;
      }else{
        const prev=colors[p];
        colors[p]=pack(
          (out&255)*opacity+(prev&255)*(1-opacity),
          ((out>>8)&255)*opacity+((prev>>8)&255)*(1-opacity),
          ((out>>16)&255)*opacity+((prev>>16)&255)*(1-opacity)
        );
      }
      z[p]=depth;
    }
  }
}

// Fade creases where nearer geometry obscures the surrounding hemisphere.
// Depth is reciprocal view distance. Opposed neighbours cancel the slope of
// planar faces. Large jumps contribute less than true contact shadows.
function shade(pixels: Uint32Array,z:Float32Array,w:number) {
  const r=Math.max(3,Math.round(w*.008)), rw=r*w, far=rw*3;
  // Sample a shared visibility term every other column and row. Bilateral
  // rejection keeps the silhouette on the near side of depth discontinuities.
  for(let y=0;y<z.length-w;y+=2*w)for(let x=0;x<w-1;x+=2) {
    const p=y+x;
    const d=z[p];
    if(d===0)continue;
    const inv=1/d;
    let occ=0;
    if(x>=r && x+r<w) {
      const hi=(z[p-r]-d)*inv,lo=(z[p+r]-d)*inv;
      occ+=clamp((Math.max(-.02,hi)+Math.max(-.02,lo))*13) * (Math.max(hi,lo)>.23?.09:.19);
    }
    if(p>=rw && p+rw<z.length) {
      const hi=(z[p-rw]-d)*inv,lo=(z[p+rw]-d)*inv;
      occ+=clamp((Math.max(-.02,hi)+Math.max(-.02,lo))*13) * (Math.max(hi,lo)>.23?.08:.18);
    }
    if(p>=far && p+far<z.length && x>=r*3 && x+r*3<w) {
      occ+=clamp((Math.max(-.045,z[p+far]*inv-1)+Math.max(-.045,z[p-far]*inv-1))*6)*.16;
      occ+=clamp((Math.max(-.045,z[p+r*3]*inv-1)+Math.max(-.045,z[p-r*3]*inv-1))*6)*.16;
    }
    if(occ<.005)continue;
    const lit=1-occ;
    for(let i=0;i<4;i++){
      const ix=p+(i&1)+(i>=2?w:0);
      if(Math.abs(z[ix]-d)>d*.04)continue;
      const c=pixels[ix];
      pixels[ix]=pack((c&255)*lit,((c>>8)&255)*lit,((c>>16)&255)*lit);
    }
  }
}
// CPU level of detail for the known Blender rotor only. Regenerate the
// same double-parametric surfaces with fewer divisions, preserving the
// crown, bore, alternating splitter start, table transforms and orientation.
function rotorLOD(short:boolean, part:number) {
  const xyz:number[]=[], ids:number[]=[];
  const pos=(r:number,theta:number,z:number)=>xyz.push(r*Math.cos(theta),z,-r*Math.sin(theta));
  function grid(s:number,t:number,sample:(i:number,j:number)=>void,flip=false){
    const start=xyz.length/3;
    for(let i=0;i<=s;i++)for(let j=0;j<=t;j++){
      sample(i/s,j/t);
      if(i&&j) {
        const c=start+i*(t+1)+j,a=c-t-2,b=c-1,d=a+1;
        if(flip)ids.push(a,d,c,a,c,b);else ids.push(a,b,c,a,c,d);
      }
    }
  }
  const count=short?23:35;
  function blade(s:number,a:number,l:number) {
    if(short)s=.31+.69*s;
    const r=(11+47*s)*(1-a)+(31+27*s**1.4)*a;
    const z=(8+41*(1-s)**3)*(1-a)+(16+33*(1-s)**1.8)*a;
    const theta=1.35*s+.5*s*(1-s)+a*(-.32*(1-s)**1.8+.05*s);
    const half=(.69+.23*Math.sin(Math.PI*s)+.54*(1-a)**5)*(short?.88:1);
    pos(r,theta+(2*l-1)*half/r,z-(a===0?.36:0));
  }
  if(part<2) {
    for(let i=0;i<2;i++) {
      if(part===0) grid(count,9,(s,a)=>blade(s,a,i),i===1);
      else {
        grid(count,1,(s,l)=>blade(s,i,l),i===0);
        grid(9,1,(a,l)=>blade(i,a,l),i===1);
      }
    }
  }else {
    const lathe=(profile:number[][])=>{
      const n=profile.length-1;
      grid(n,96,(t,turn)=>{
        const [r,z]=profile[Math.round(t*n)];
        pos(r,turn*Math.PI*2,z);
      });
    };
    if(part===2) {
      lathe([[5,56],[8.7,56],[9.64,55],[9.64,54.2],[9.64,53.8],[9.64,52.7],[10.2,51.2],
        ...Array.from({length:22},(_,i)=>[11+47*i/21,8+41*(1-i/21)**3]),[59.3,8],[60,7.3]]);
      lathe([[60,7.3],[60,5.2],[59.4,4.9],[58.3,4.8],[58.3,3.6]]);
      lathe([[60,3],[60,1.4],[58.5,0],[5,0]]);
    }
    if(part===3)lathe([[5,55.3],[5.8,56.1],[8.8,56.1],[9.3,55.7]]);
    if(part===4)lathe([[60.01,6.25],[60.01,5.92]]);
    if(part===5)lathe([[58.3,3.6],[59.6,3.4],[60,3]]);
    if(part===6)lathe([[5,0],[5,55.3]]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}

export function createRaster(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx)throw Error("Canvas 2D unavailable");
  const bank=studio(), tables=new WeakMap<T.Material, {table:Uint32Array;key:number}>();
  const view=new T.Matrix4(),norm=new T.Matrix3(),vp=new T.Matrix4(),frustum=new T.Frustum();
  let w=0,h=0,frame:ImageData,colors:Uint32Array,z:Float32Array;
  let points=vertices(4096);
  const opaque:T.Mesh[]=[],translucent:T.Mesh[]=[],lines:T.Line[]=[],sprites:T.Sprite[]=[];
  const projected=new T.Vector3();
  let cap=520000,frames=0,cost=0;
  const point=(camera:T.Camera,i:number,x:number,y:number,d:number)=>{
    const p=camera.projectionMatrix.elements;
    points.px[i]=(.5+.5*p[0]*x/d)*w-.5;
    points.py[i]=(.5-.5*p[5]*y/d)*h-.5;
    points.iz[i]=1/d;
  };
  function project(mesh:T.Mesh|T.Line,camera:T.Camera,g=mesh.geometry) {
    const pos=g.attributes.position,normal=g.attributes.normal;
    if(points.px.length<pos.count+2)points=vertices(pos.count+2);
    view.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
    norm.getNormalMatrix(view);
    const e=view.elements,n=norm.elements;
    const {u,v}=points;
    const sx=1/Math.sqrt(n[0]**2+n[1]**2+n[2]**2);
    const sy=1/Math.sqrt(n[3]**2+n[4]**2+n[5]**2);
    const sz=1/Math.sqrt(n[6]**2+n[7]**2+n[8]**2);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const cx=x*e[0]+y*e[4]+z*e[8]+e[12];
      const cy=x*e[1]+y*e[5]+z*e[9]+e[13];
      const cd=-(x*e[2]+y*e[6]+z*e[10]+e[14]);
      point(camera,i,cx,cy,cd || .00001);
      if(normal) {
        const nx=normal.getX(i)*sx,ny=normal.getY(i)*sy,nz=normal.getZ(i)*sz;
        const xx=nx*n[0]+ny*n[3]+nz*n[6];
        const yy=nx*n[1]+ny*n[4]+nz*n[7];
        const zz=nx*n[2]+ny*n[5]+nz*n[8];
        const shift=.54*zz/Math.max(1,cd);
        u[i]=128+119*Math.max(-1,Math.min(1,xx+cx*shift));
        v[i]=128+119*Math.max(-1,Math.min(1,yy+cy*shift));
      }else u[i]=v[i]=128;
    }
  }
  const lod=new WeakMap<T.BufferGeometry,T.BufferGeometry>();
  function reduced(o:T.Mesh) {
    let g=lod.get(o.geometry);
    if(!g){
      const n=o.geometry.attributes.position?.count;
      if(n===40320 && o.name.startsWith("Rotor_")){
        g=rotorLOD(false,1+Number(o.name.slice(-1)));
      }else if((n===5151||n===6984)&& /^(Full_vane|Splitter)/.test(o.name)){
        g=rotorLOD(n===5151,o.name.endsWith("_1")?1:0);
      }else g=o.geometry;
      lod.set(o.geometry,g);
    }
    return g;
  }
  function mesh(o:T.Mesh,camera:T.Camera) {
    const m:Surface=Array.isArray(o.material)?o.material[0]:o.material;
    const g=reduced(o);
    if(!m.visible || m.opacity<.03 || !g.drawRange.count || !g.attributes.position)return;
    const key=m.color?.getHex() ?? 0;
    if(!tables.has(m)||tables.get(m)!.key!==key)tables.set(m,{key,table:matcap(bank,m)});
    const lut=tables.get(m)!.table;
    project(o,camera,g);
    const index=g.index?.array,first=g.drawRange.start;
    const last=Math.min(first+g.drawRange.count,index?.length ?? g.attributes.position.count);
    const {iz}=points;
    for(let i=first;i+2<last;i+=3) {
      const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2;
      if(iz[a]<=0 || iz[b]<=0 || iz[c]<=0)continue;
      fill(points,a,b,c,w,h,z,colors,lut,m.side,m.opacity,m.depthTest);
    }
  }
  function line(o:T.Line,camera:T.Camera,context:CanvasRenderingContext2D) {
    const m=Array.isArray(o.material)?o.material[0]:o.material;
    if(!m.visible || m.opacity<.01)return;
    project(o,camera);
    const {px,py,iz}=points;
    const g=o.geometry,idx=g.index?.array,first=g.drawRange.start;
    const end=Math.min(first+g.drawRange.count,idx?.length??g.attributes.position.count);
    const step=o instanceof T.LineSegments?2:1;
    context.beginPath();
    for(let i=first;i+1<end;i+=step) {
      const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1;
      if(iz[a]<=0||iz[b]<=0)continue;
      const x=(px[a]+px[b])*.5,y=(py[a]+py[b])*.5;
      if(m.depthTest && x>0 && y>0 && x<w && y<h && (iz[a]+iz[b])*.504 < z[(x|0)+(y|0)*w])continue;
      context.moveTo(px[a],py[a]);context.lineTo(px[b],py[b]);
    }
    context.lineWidth=Math.max(1,w/740);
    context.strokeStyle=m instanceof T.LineBasicMaterial?m.color.getStyle():"#ffd38e";
    context.globalAlpha=m.opacity;
    if(m instanceof T.LineDashedMaterial)context.setLineDash([4,3]);
    context.stroke();
    context.setLineDash([]);
  }
  function sprite(o:T.Sprite,context:CanvasRenderingContext2D) {
    projected.setFromMatrixPosition(o.matrixWorld).applyMatrix4(vp);
    if(Math.abs(projected.z)>1)return;
    const x=w*(1+projected.x)*.5,y=h*(1-projected.y)*.5;
    const radius=Math.max(9,Math.min(42,w*.034));
    const grad=context.createRadialGradient(x,y,0,x,y,radius);
    grad.addColorStop(0,"#fffbd3");
    grad.addColorStop(.18,"#ff9d40d9");
    grad.addColorStop(.55,"#ff561145");
    grad.addColorStop(1,"#ff440000");
    context.fillStyle=grad;
    context.globalAlpha=o.material.opacity;
    context.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  return {
    render(scene:T.Scene,camera:T.Camera) {
      const cw=canvas.clientWidth,ch=canvas.clientHeight;
      if(!cw || !ch)return;
      const start=performance.now(), scale=Math.min(1.5,Math.sqrt(cap/(cw*ch)));
      const width=Math.max(1,Math.round(cw*scale)),height=Math.max(1,Math.round(ch*scale));
      if(w!==width||h!==height){
        canvas.width=w=width; canvas.height=h=height;
        frame=ctx.createImageData(w,h);colors=new Uint32Array(frame.data.buffer);z=new Float32Array(w*h);
      }
      z.fill(0);
      if(scene.background instanceof T.Color) {
        const c=scene.background.clone().convertLinearToSRGB();
        colors.fill(pack(c.r*255,c.g*255,c.b*255));
      }else colors.fill(0);
      scene.updateMatrixWorld();camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp);
      opaque.length=translucent.length=lines.length=sprites.length=0;
      scene.traverseVisible(o=>{
        if(o instanceof T.Mesh){
          if(o.frustumCulled&&!frustum.intersectsObject(o))return;
          const m=Array.isArray(o.material)?o.material[0]:o.material;
          if(m.transparent&&m.opacity<.995)translucent.push(o);else opaque.push(o);
        }else if(o instanceof T.Line)lines.push(o);
        else if(o instanceof T.Sprite)sprites.push(o);
      });
      for(const o of opaque)mesh(o,camera);
      shade(colors,z,w);
      for(const o of translucent)mesh(o,camera);
      ctx.putImageData(frame,0,0);
      ctx.save();
      for(const o of lines)line(o,camera,ctx);
      for(const o of sprites)sprite(o,ctx);
      ctx.restore();
      // Load shedding only affects render resolution, never time or kinematics.
      if(++frames>4)cost+=performance.now()-start;
      if(frames===17){
        if(cost>13*61)cap=Math.max(220000,Math.floor(cap*.72));
        frames=cost=0;
      }
    },
    dispose() {
      canvas.width=canvas.height=w=h=0;
      opaque.length=translucent.length=lines.length=sprites.length=0;
    }
  };
}
