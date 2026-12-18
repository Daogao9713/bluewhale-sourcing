import { memo } from "react";
import { crown, toolPosition, type XYZ } from "./trajectory";
import styles from "../factory/concert.module.css";

// Same perspective as the baked Cycles camera, in workpiece space.
function project([x,y,z]: XYZ) {
  const a=Math.cos(.6)*x+Math.sin(.6)*y;
  const b=-Math.sin(.6)*x+Math.cos(.6)*y;
  const depth=260-(.45*a-.52*b+.73*(z-25))/Math.hypot(.45,.52,.73);
  const scale=500/(Math.tan(16*Math.PI/180)*depth);
  return [500+scale*(.756*a+.654*b),500-scale*(-.476*a+.55*b+.686*(z-25))];
}
const curves=Array.from({length:14},(_,k)=>Array.from({length:45},(_,j)=>
  project(crown(k,j/44)).map(t=>t.toFixed(1)).join(",")).join(" "));
const Contours=memo(function Contours({i}:{i:number}){
  return curves.map((points,j)=><polyline key={j} points={points} fill="none"
    stroke={j===i?"#ffe7ae":"#ff5420"} strokeWidth={j===i?5:2.3} opacity={j===i?1:.78}/>);
});
export default function Projected({progress,mode}:{progress:number;mode:string}){
  const [x,y]=project(toolPosition(progress));
  return <div aria-hidden className={styles.print} data-mode={mode}>
    {mode==="path"&&<svg viewBox="0 0 1000 1000">
      <Contours i={Math.floor(progress*14)%14}/>
      <g transform={`translate(${x} ${y})`}>
        <circle r="23" stroke="#ff5229" strokeWidth="3" fill="#ff522933"/>
        <circle r="8" stroke="#ff5229" strokeWidth="4" fill="white"/>
        <path d="M0 -12V-135" stroke="#ff5229" strokeWidth="2" strokeDasharray="9 5"/>
      </g>
    </svg>}
  </div>;
}
