"use client";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { tracks, useScore, format } from "../cam/useScore";
import Studio, {filmCue} from "./Studio";
import s from "./genesis.module.css";

const Wave = memo(function Wave({wave}:{wave:number[]}) {
  return <svg viewBox="0 0 656 100" preserveAspectRatio="none" aria-hidden>
    {wave.map((v,i)=><rect key={i} x={4*i} y={50-v*.44} width="2" height={Math.max(4,v*.88)}/>)}
  </svg>;
});

const contour = Array.from({length:28},(_,i)=>{
  const a=i*3.5;
  return `M-60 ${150+a} C220 ${10+a*1.3} 330 ${330-a} 565 ${125+a*.6} S910 ${75+a} 1240 ${145-a}`;
});
const Ink = memo(function Ink(){
  return <svg className={s.trace} viewBox="0 0 1200 250" preserveAspectRatio="none" fill="none" aria-hidden>
    {contour.map((d,i)=><path key={d} d={d} stroke={i%8?"#b39dfb":"#ff744d"} strokeWidth=".7" opacity=".24"/>)}
    {contour.filter((_,i)=>i%5===0).map((d,i)=>
      <path key={d} d={d} pathLength="1000" stroke={i%2?"#b7a4ff":"#ff6139"} strokeDasharray="22 978"
        style={{animationDelay:-i*1.09+"s"}}/>)}
  </svg>;
});

const Hero = memo(function Hero({onFilm,reduced}:{onFilm:()=>void;reduced:boolean}){
  const [split,setSplit]=useState<number|null>(null);
  const [stop,setStop]=useState(false);
  const x=split??79;
  return <div className={s.hero} data-pause={reduced||stop} data-hand={split!==null}>
    <div className={s.art} style={{"--split":x+"%"} as CSSProperties}>
      <div className={s.cover}/>
      <div className={s.draft}/>
      <div className={s.vignette}/>
      <div className={s.split}>
        <span><svg viewBox="0 0 38 38" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="m14 14-5 5 5 5m10-10 5 5-5 5M19 9v20"/>
        </svg></span>
      </div>
      <input aria-label="拖动对照机床实景渲染和工程线稿" type="range" min="0" max="100" step=".25" value={x}
        onChange={e=>setSplit(e.currentTarget.valueAsNumber)}/>
      <div className={s.dragText}>实体　↔　线稿</div>
    </div>
    <Ink/>
    <div className={s.copy}>
      <div className={s.label}><i/> 星玥阳　/　CAM 研发实验室</div>
      <h1 aria-label="天工"><span aria-hidden>天工</span><i aria-hidden>星<br/>玥</i></h1>
      <div className={s.english}>GENESIS <b/> XY 14</div>
      <h2>五轴联动，雕刻自由曲面。</h2>
      <div className={s.ctas}>
        <a href="#five">操控五轴 <span>↘</span></a>
        <button onClick={onFilm}><svg viewBox="0 0 22 22" width="18" height="18" fill="currentColor" aria-hidden><path d="M4 2 20 11 4 20Z"/></svg>播放序章 <small>00:32</small></button>
      </div>
    </div>
    <div className={s.tiny}>
      <span>AC 双转台　/　离心叶轮</span>
      <button onClick={()=>{setStop(!stop);if(stop)setSplit(null);}} hidden={reduced}>{stop?"继续动效":"暂停动效"}</button>
    </div>
  </div>;
});

export default function Genesis(){
  const {stage,audio,head,track,index,time,beat,reduced,sound,failed,duration,wave,choose,seek,toggleSound,cover,startTrack}=useScore(1);
  const dialog=useRef<HTMLDialogElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const strip=useRef<HTMLDivElement>(null);
  const [pinned,setPinned]=useState(false);
  const [film,setFilm]=useState(0);
  const [cinema,setCinema]=useState(false);
  useEffect(()=>{
    if(!strip.current)return;
    const obs=new IntersectionObserver(([entry])=>setPinned(!entry.isIntersecting && entry.boundingClientRect.y<0));
    obs.observe(strip.current);
    return ()=>obs.disconnect();
  },[]);
  function startFilm(){
    document.getElementById("five")?.scrollIntoView({behavior:"instant",block:"start"});
    startTrack(1,filmCue);
    setCinema(true);
    setFilm(id=>id+1);
  }
  function stopFilm(){
    setCinema(false);
  }
  return <section ref={stage} className={s.root} aria-label="天工五轴加工实验室"
    style={{"--energy":beat, "--position":(100*time/duration)+"%"} as CSSProperties}>
    <audio loop ref={audio} preload="none" onLoadedMetadata={e=>{e.currentTarget.currentTime=head.current;}}/>
    <Hero reduced={reduced} onFilm={startFilm}/>
    <div className={s.strip} ref={strip}>
      <button className={s.sound} onClick={toggleSound} aria-pressed={sound}>
        <svg height="22" width="22" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          {[6,12,20,10,16].map((a,i)=><path d={`M${2+i*4.5} ${11-a/2} v${a}`} key={i}/>)}
        </svg>{failed?"重试音乐":sound?"关闭音乐":"开启音乐"}
      </button>
      <label className={s.track}><span>{track.title} ﹀</span>
        <select aria-label="选择配乐" value={index} onChange={e=>{stopFilm();choose(Number(e.target.value));}}>
          {tracks.map((s,i)=><option value={i} key={i}>{s.title}{i===0?"（伴奏）":""}</option>)}
        </select>
      </label>
      <div className={s.seek}>
        <small>{format(time)}</small>
        <div>
          <Wave wave={wave}/><Wave wave={wave}/><span/>
          <input type="range" aria-label="配乐进度" min={0} max={duration} step=".01" value={time} aria-valuetext={format(time)}
            onChange={e=>{stopFilm();seek(e.target.valueAsNumber);}}/>
        </div>
        <small>{format(Math.floor(duration))}</small>
      </div>
      <div className={s.links}>
        <button onClick={()=>{stopFilm();cover(true);dialog.current?.showModal();if(video.current){
          video.current.currentTime=0;
          video.current.play().catch(()=>{});
        }}}>品牌短片　▷</button>
        <Link href="/cam" prefetch={false}>以数为刃　↗</Link>
      </div>
    </div>
    {pinned&&sound&&<button className={s.mute} onClick={toggleSound}>关闭音乐</button>}
    <dialog ref={dialog} className="ux-dialog" aria-label="星与天工品牌片" onClose={()=>{video.current?.pause();cover(false);}}>
      <div className={s.video}>
        <button className="ux-close" aria-label="关闭影片" onClick={()=>dialog.current?.close()}>×</button>
        <video ref={video} playsInline controls preload="none" src="/xy4/stars-forge.mp4" aria-label="星与天工，配乐和画面文字，无对白。"/>
      </div>
    </dialog>
    <Studio beat={beat} reduced={reduced} cinema={cinema} film={film}
      audio={audio} withSound={sound} exit={stopFilm} start={startFilm}/>
  </section>;
}
