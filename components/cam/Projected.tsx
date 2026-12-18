import { memo, useEffect, useRef, useState } from "react";
import { bladeCount, crown, cutFraction, toolPosition, type XYZ } from "./trajectory";
import styles from "../factory/concert.module.css";

// Cycles camera in workpiece space. Seven identical blade pairs per revolution.
// Keep the physical angle across pairs even when reusing the same atlas tile.
const frames=32*7;
function project([x,y,z]: XYZ, frame:number) {
  const r=.6+frame*2*Math.PI/frames;
  const a=Math.cos(r)*x+Math.sin(r)*y;
  const b=-Math.sin(r)*x+Math.cos(r)*y;
  const depth=260-(.45*a-.52*b+.73*(z-25))/Math.hypot(.45,.52,.73);
  const scale=500/(Math.tan(16*Math.PI/180)*depth);
  return [500+scale*(.756*a+.654*b),500-scale*(-.476*a+.55*b+.686*(z-25))];
}
const curves=Array.from({length:bladeCount},(_,k)=>Array.from({length:45},(_,j)=>crown(k,j/44)));
const Contours=memo(function Contours({i,frame}:{i:number;frame:number}){
  return curves.map((points,j)=><polyline key={j}
    points={points.map(p=>project(p,frame).map(v=>v.toFixed(1)).join(",")).join(" ")}
    fill="none" stroke={j===i?"#ffe7ae":"#ff5420"} strokeWidth={j===i?5:2.6}
    opacity={j<=i?1:.68}/>);
});
const Spindle=memo(function Spindle(){
  return <>
    <defs>
      <linearGradient id="cam-chrome">
        {["#121427","#bbc8db","#fff","#8794ac","#282834","#d3e3ff","#323548"].map((c,i)=>
          <stop key={i} offset={i/6} stopColor={c}/>)}
      </linearGradient>
      <radialGradient id="cam-glow">
        <stop stopColor="#fff"/><stop offset=".22" stopColor="#ff9c38"/>
        <stop offset="1" stopColor="#ff4700" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <g fill="url(#cam-chrome)" stroke="#171621" strokeWidth="1.4">
      <path d="M-9 -120V-8Q0 8 9 -8V-120Z" fill="#e3a363"/>
      <path d="M-9 -12L9 -31M-9 -30L9 -49M-9 -48L9 -67M-9 -66L9 -85" strokeWidth="5"/>
      <path d="M-21 -98L-31 -148H31L21 -98Z"/>
      <path d="M-37 -141H37V-218H-37Z" fill="#272739"/>
      <path d="M-37 -188H37" stroke="#ff6033" strokeWidth="9"/>
      <path d="M-37 -151H37M-37 -159H37M-37 -167H37" stroke="#a8b4c8" strokeWidth="3"/>
      <path d="M-52 -202V-234L-45 -241V-264L-52 -271V-320H52V-271L45 -264V-241L52 -234V-202Z"/>
      <ellipse cy="-320" rx="52" ry="20" fill="#232838"/>
      <ellipse cy="-320" rx="39" ry="14"/>
    </g>
  </>;
});
export default function Projected({progress,mode,beat,reduced}:{
  progress:number;mode:string;beat:number;reduced:boolean;
}){
  const [available,setAvailable]=useState({metal:false,wire:false});
  const [offset,setOffset]=useState(0);
  const drag=useRef<{id:number;x:number;angle:number}|null>(null);
  const kind=mode==="wire"?"wire":"metal";
  const url=kind==="wire"?"/cam/wireturn.webp":"/cam/turn.webp";
  const enabled=available[kind];
  useEffect(()=>{
    if(enabled)return;
    // A successful WebGL mount removes the poster before this request.
    const img=new Image();
    const timer=setTimeout(()=>{
      img.onload=()=>setAvailable(a=>({...a,[kind]:true}));
      img.src=url;
    },kind==="metal"?900:90);
    return ()=>{clearTimeout(timer);img.onload=null;};
  },[kind,url,enabled]);
  const step=progress*bladeCount, phase=step%1;
  // Index the wheel during a retract, keeping the blade still while the tool cuts.
  const u=Math.min(1,Math.max(0,(phase-.835)/.078));
  const angle=reduced?0:Math.round(16*(Math.floor(step)+u*u*(3-2*u)));
  const frame=enabled?offset+angle:0;
  const tile=(frame%32+32)%32;
  const pt=toolPosition(progress);
  const [x,y]=project(pt,frame);
  const [sx,sy]=project([pt[0],pt[1],pt[2]+38],frame);
  const tilt=Math.atan2(sx-x,y-sy)*180/Math.PI;
  return <div className={styles.print} data-mode={enabled?"turn":mode}
    tabIndex={enabled?0:undefined} role="img" aria-label={enabled?"叶轮投影，水平拖动或按左右键旋转，Home 键复位":"离心叶轮投影"}
    onPointerDown={e=>{
      if(!enabled || !e.isPrimary || e.button!==0)return;
      drag.current={id:e.pointerId,x:e.clientX,angle:offset};
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onLostPointerCapture={()=>{drag.current=null;}}
    onPointerMove={e=>{
      const start=drag.current;
      if(!start || start.id!==e.pointerId)return;
      setOffset(start.angle-Math.round((e.clientX-start.x)/3));
    }}
    onKeyDown={e=>{
      if(e.key==="ArrowRight")setOffset(v=>v-5);
      else if(e.key==="ArrowLeft")setOffset(v=>v+5);
      else if(e.key==="Home")setOffset(0);
      else return;
      e.preventDefault();
    }}>
    {enabled&&<div className={styles.tile} style={{backgroundImage:"url("+url+")",
      backgroundPosition:(tile%6)*20+"% "+Math.floor(tile/6)*20+"%"}}/>}
    {mode==="path"&&<svg viewBox="0 0 1000 1000" aria-hidden>
      <Contours i={Math.floor(step)%bladeCount} frame={frame}/>
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
        <Spindle/>
        <circle r={(phase<cutFraction?41:19)+beat*18} fill="url(#cam-glow)"/>
        <circle r="8" stroke="#ff5229" strokeWidth="4" fill="white"/>
      </g>
    </svg>}
  </div>;
}
