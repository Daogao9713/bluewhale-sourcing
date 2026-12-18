"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { memo, useCallback, useRef, useState, type CSSProperties } from "react";
import { useScore, format, tracks } from "../cam/useScore";
import { bladeCount, cutFraction, toolPosition } from "../cam/trajectory";
import Projected from "../cam/Projected";
import styles from "./concert.module.css";

const Mill = dynamic(() => import("../cam/Mill"),{ssr:false});
const modes = [["path","刀路"],["solid","实体"],["wire","线框"]] as const;
type Mode = typeof modes[number][0];
const auto:Mode[]=["path","solid","wire","path","solid","path","wire"];
const photos = [
  "/environments/cosmic/deep-space.webp",
  "/xy4/dawn.webp",
  "/photography/energy/thermal-power-field.webp",
  "/environments/energy/industrial-dusk.webp",
  "/photography/coal/nc300-coal-conveyor.webp",
  "/photography/pipeline/nc500-pulverized-pipe.webp",
  "/photography/lubrication/nc700-oil-bearing.webp",
  "/xy5/plant.webp",
];
const score = [
  [0, 1, "以光为尺", "科学仪器与智能工业在线监测系统"],
  [8, 0, "洞见万物", "从遥远星光，到眼前的一束光。"],
  [16, 2, "万钧之力", "汽轮机的每一次转动，都从一缕蒸汽开始。"],
  [32, 3, "昼夜不息", "在连续运转的现场，测量也需要连续。"],
  [48, 4, "读懂一粒煤", "输煤皮带上，入炉煤质随来料变化。"],
  [64, 5, "追踪风与粉", "沿着送粉管道，观察各支路的流动。"],
  [80, 6, "细微之处", "一滴润滑油，也携带着设备运行的线索。"],
  [96, 1, "光谱之中", "不同波长的光，留下物质的指纹。"],
  [112, 7, "走进电厂", "从燃料入厂，到机组运转。"],
  [128, 4, "煤质", "入炉煤质在线监测"],
  [136, 5, "风粉", "风粉在线监测"],
  [144, 6, "油液", "润滑油在线监测"],
  [152, 2, "机组", "让测量跟上转动的节奏。"],
  [160, 3, "灯火之间", "从实验室，到工业现场。"],
  [172, 0, "星玥阳", "科学仪器  ·  工业在线监测"],
] as const;
const Wave=memo(function Wave({data}:{data:number[]}){
  return <svg viewBox="0 0 656 104" preserveAspectRatio="none" aria-hidden>
    {data.map((a,i)=><rect key={i} x={4*i} y={52-a*.45} width="2.4" height={Math.max(4,a*.9)}/>)}
  </svg>;
});
function Icon({d}:{d:string}){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d={d}/></svg>;
}
const bladeProfile=Array.from({length:841},(_,i)=>{
  const u=i/840;
  return (u*560).toFixed(2)+","+(60-toolPosition(u)[2]*.86).toFixed(2);
}).join(" ");
const Meter=memo(function Meter(){
  return <svg viewBox="0 0 560 54" preserveAspectRatio="none" aria-hidden>
    <polyline points={bladeProfile} fill="none" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="1.3"/>
  </svg>;
});
function phaseLabel(i:number) {
  const turn=i*bladeCount%1;
  return turn<cutFraction?"沿刃走刀":turn<.82?"抬刀":turn<.94?"换位":"进刀";
}
export default function LineFilm({children}: {children: React.ReactNode}) {
  const film=useRef<HTMLDialogElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const [mode,setMode]=useState<Mode|null>(null);
  const [reset,setReset]=useState(0);
  const [ready,setReady]=useState(false);
  const isReady=useCallback(()=>setReady(true),[]);
  const [photo,setPhoto]=useState(false);
  const {stage,audio,head,track,index,time,beat,phase,playing,active,sound,failed,reduced,visible,
    duration,wave,choose,seek,pause,toggleSound,cover}=useScore();
  const section=track.cues.reduce((n,t,j)=>time>=t?j:n,0);
  const view=mode??auto[section];
  const progress=time/duration;
  const part=Math.min(14,Math.floor(progress*14)+1);
  const position=toolPosition(progress);
  const scene=score.reduce((n,row,i)=>progress*186.74>=row[0]?i:n,0);
  const [,art,title,caption]=score[scene];
  const timeLabel=format(time);
  const vars={"--beat":beat,"--spin":phase*1.7+"deg","--fraction":progress*100+"%",
    "--zoom":1+.06*(time%10)/10,"--phase":(phase%8)/8} as CSSProperties;
  return <section className={styles.stage} id="cam" aria-label="星玥阳 CAM 研发实验室"
    data-photo={photo} data-track={index} style={vars} ref={stage}>
    <audio ref={audio} preload="none" loop onLoadedMetadata={e=>{e.currentTarget.currentTime=head.current;}}/>
    <div className={styles.paper}>
      <div className={styles.ink} aria-hidden/>
      <div className={styles.grid} aria-hidden/>
      <div className={styles.moon} aria-hidden/>
      <div className={styles.pen} aria-hidden>
        <svg viewBox="0 0 1000 1000" fill="none">
          <circle cx="500" cy="500" r="470" strokeDasharray="1 12" strokeWidth="6"/>
          <circle cx="500" cy="500" r="450" strokeWidth=".75"/>
          <path d="M30 500H970M500 30V970" strokeDasharray="7 8"/>
          <path d="M51 500A449 449 0 0 1 500 51" stroke="#ff4f20" strokeWidth="3"/>
          <circle cx="500" cy="51" r="8" fill="#ff4f20" stroke="none"/>
        </svg>
      </div>
      {photo&&<div className={styles.photo} key={scene} style={{backgroundImage:'url('+photos[art]+')'}}/>}
      <div className={styles.copy}>
        <div className={styles.kicker}><i/>{photo?"工业影像":"CAM 研发实验室"} <span>/</span> {photo?"FIELD NOTES":"CAM LAB"}</div>
        {photo ? <div key={title} className={styles.slide}>
          <h1>{title}</h1>
          <p>{caption}</p>
        </div> : <>
          <h1 className={styles.title}><Image src="/cam/title.webp" alt="以数为刃" unoptimized width={1350} height={446} loading="eager" fetchPriority="high"/><span aria-hidden>星<br/>玥</span></h1>
          <h2>离心叶轮 · 曲面刀路推演</h2>
          <p>沿十四片叶刃，追踪刀尖的每一次进退。</p>
        </>}
        <div className={styles.actions}>
          {photo ? <Link href="/products" prefetch={false}>探索产品 <span>↗</span></Link> :
            <a href="#cam-removal">进入切削仿真 <Icon d="M12 2v19M4 13l8 8 8-8"/></a>}
          <button type="button" aria-haspopup="dialog" onClick={()=>{
            cover(true);
            film.current?.showModal();
            if(video.current){ video.current.currentTime=0; video.current.play().catch(()=>{}); }
          }}><Icon d="M6 3l14 9L6 21Z"/> 品牌短片 <small>00:30</small></button>
        </div>
        <div className={styles.extras}>
          <button onClick={()=>setPhoto(!photo)}>{photo?"← 返回 CAM":"工业影像 ↗"}</button>
          {children}
        </div>
      </div>
      <div className={styles.machine} aria-hidden={photo} inert={photo}>
        {!ready&&<Projected key={reset} beat={beat} reduced={reduced} mode={view} progress={progress}/>}
        <Mill mode={view} progress={progress} beat={beat} playing={active&&!photo}
          reset={reset} onReady={isReady}/>
      </div>
      {!photo&&<>
        <div className={styles.tags}>
          <b>IMPELLER　/　01</b>
          <span>Ø120 × 56 mm</span>
          <span>7 + 7　叶片</span>
        </div>
        <div className={styles.console}>
          <div className={styles.modes} role="group" aria-label="叶轮视图">
            {modes.map(([id,label],i)=><button key={id} aria-pressed={view===id}
              onClick={()=>setMode(id)}>
              <Icon d={["M3 4h18v4H3v4h18v4H3v4h18","M12 2L3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10","M12 2L3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M12 2v10L3 17m9-5 9 5"][i]}/>{label}
            </button>)}
            <button onClick={()=>{setMode(null);setReset(x=>x+1);}} title="复位视角并恢复自动切换" aria-label="复位视角并恢复自动切换"><Icon d="M4 9a8.5 8.5 0 1 1 0 6M4 3v6h6"/></button>
          </div>
          <span>{ready?"拖动旋转":"水平拖动"}　/　{mode?"手动":"自动"}</span>
        </div>
        <div className={styles.telemetry}>
          <div><strong>{String(part).padStart(2,"0")} / 14</strong>　{phaseLabel(progress)}</div>
          <div className={styles.profile}><Meter/><i/></div>
          <div className={styles.xyz}>{position.map((p,i)=><span key={i}>{"XYZ"[i]} {p.toFixed(2)}</span>)} mm</div>
        </div>
      </>}
      {photo&&<div className={styles.chapters}>{["星启","铸造","天穹","凝望","天工","超越","永恒"].map((name,i)=>
        <button key={name} onClick={()=>seek(track.cues[i])} aria-current={section===i?"step":undefined}>{name}</button>)}</div>}
    </div>
    <div className={styles.score}>
      <button className={styles.sound} aria-pressed={sound} onClick={toggleSound}>
        <Icon d={"M3 9h4l5-5v16l-5-5H3Z"+(sound?"M16 8q4 4 0 8m3-11q7 7 0 14":"M16 9l6 6m0-6-6 6")}/>
        {failed?"重试音乐":sound?"关闭音乐":"开启音乐"}
      </button>
      <div className={styles.song}>
        <small>0{index+1} / 03　·　{track.bpm} BPM</small>
        <label>{track.title} <span>⌄</span>
          <select aria-label="选择配乐" value={index} onChange={e=>choose(Number(e.target.value))}>
            {tracks.map((t,i)=><option key={t.file} value={i}>{t.title}{i===0?"（伴奏）":""}</option>)}
          </select>
        </label>
      </div>
      <div className={styles.buttons}>
        <button aria-label="上一曲" onClick={()=>choose((index+2)%3)}><Icon d="M4 4v16m15-16L7 12l12 8Z"/></button>
        <button onClick={pause} aria-label={playing?"暂停演示":"继续演示"}><Icon d={playing?"M7 3v18M17 3v18":"M6 3l14 9L6 21Z"}/></button>
        <button aria-label="下一曲" onClick={()=>choose((index+1)%3)}><Icon d="M20 4v16M5 4l12 8-12 8Z"/></button>
      </div>
      <div className={styles.scrub}>
        <span>{timeLabel}</span>
        <div className={styles.wave}>
          <Wave data={wave}/><Wave data={wave}/><i/>
          <input type="range" min={0} max={duration} step=".01" aria-label="配乐与刀路进度" aria-valuetext={timeLabel}
            value={time} onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
        </div>
        <span>{format(Math.round(duration))}</span>
      </div>
    </div>
    {sound&&playing&&!visible&&<button type="button" className={styles.mini} onClick={toggleSound}>
      <Icon d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6"/>关闭音乐
    </button>}
    <dialog ref={film} className="ux-dialog" aria-label="星玥阳品牌短片"
      onClose={()=>{video.current?.pause();cover(false);}} style={{background:"#101016",color:"white"}}>
      <div style={{padding:"54px 0 0"}}>
        <button className="ux-close" aria-label="关闭影片" onClick={()=>film.current?.close()}>×</button>
        <video playsInline controls preload="none" style={{width:"100%",maxHeight:"76dvh"}}
          ref={video} src="/xy4/stars-forge.mp4" aria-label="星与天工，星玥阳工业在线监测品牌片。配乐与画面文字，无旁白。"/>
      </div>
    </dialog>
  </section>;
}
