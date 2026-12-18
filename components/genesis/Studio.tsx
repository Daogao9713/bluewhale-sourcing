"use client";

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { Frame, Mode } from "./frame";
import { plan, type Pose, type Plan, type Strategy } from "./kinematics";
import css from "./studio.module.css";

const modes=[["real","整机"],["xray","透视"],["axes","运动学"],["cam","刀路"]] as const;
const names={cut:"切削",lift:"抬刀",transfer:"换位",approach:"进刀"};
const home={yaw:0,pitch:0,zoom:1};
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const smooth=(u:number)=>clamp(u,0,1)**2*(3-2*clamp(u,0,1));
const pos=(n:number)=>n.toFixed(2);
const delta=(base:number,changed:number)=>(100*(changed-base)/base).toFixed(1);
type View = typeof home;
type Props={
  beat:number;reduced:boolean;cinema:boolean;film:number;
  audio:RefObject<HTMLAudioElement|null>;withSound:boolean;
  exit:()=>void;start:()=>void;
};

// 64 quarter notes of 铸律. The operator can interrupt a shot at any point.
export const filmCue=72;
function shot(sec:number) {
  const progress=clamp((sec-6)/26,0,1);
  const explode=1-smooth((sec-1)/5);
  let mode:Mode="real", title="分解与装配", zoom=.31+smooth(sec/7)*.47, pitch=.1, yaw=.5-sec*.115;
  if(sec>=6){title="摇篮倾转";mode="xray";zoom=.86+.24*smooth((sec-6)/6);yaw=-.46+.12*(sec-6);}
  if(sec>=12){title="刀轴姿态";mode="axes";zoom=.85+.4*smooth((sec-12)/6);pitch=.26;yaw=.55-(sec-12)*.12;}
  if(sec>=18){title="沿刃走刀";mode="cam";zoom=1.02+.39*Math.sin((sec-18)*.38);pitch=.12;yaw=.19*Math.sin(sec-18);}
  if(sec>=26){title="万物有形";mode="real";zoom=1.8-1.43*smooth((sec-26)/6);pitch=.15;yaw=.28-.13*(sec-26);}
  return {mode,title,progress,explode,yaw,pitch,zoom};
}

const Chart=memo(function Chart({plans,metric}:{plans:Plan[];metric:"a"|"c"|"z"}){
  const lines=plans.map(p=>Array.from({length:1261},(_,i)=>{
    const pose=p.sample(i/1260);
    return metric==="z"?pose.tcp[2]:pose[metric];
  }));
  const lo=Math.min(...lines.flat()), hi=Math.max(...lines.flat());
  return <>
    <span>{hi.toFixed(1)}</span>
    <svg viewBox="0 0 1260 150" fill="none" preserveAspectRatio="none" aria-hidden>
      {lines.map((row,i)=><polyline key={i} points={row.map((v,x)=>x+","+(145-140*(v-lo)/Math.max(.001,hi-lo)).toFixed(2)).join(" ")}
        stroke={i?"#ff7549":"#bda7ff"} opacity={i?1:.74} vectorEffect="non-scaling-stroke" strokeWidth={i?1.9:1.4}/>)}
    </svg>
    <span>{lo.toFixed(1)}</span>
  </>;
});

const Readout=memo(function Readout({pose}:{pose:Pose}){
  return <div className={css.dro}>
    {[...pose.tcp,pose.a,pose.c].map((v,i)=><div key={i}>
      <b>{"XYZAC"[i]}</b><output>{pos(v)}{i>2?"°":""}</output></div>)}
  </div>;
});
export default function Studio({beat,reduced,cinema,film,audio,withSound,exit,start}:Props){
  const canvas=useRef<HTMLCanvasElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  const root=useRef<HTMLElement>(null);
  const [reload,setReload]=useState(0);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState(false);
  const [onscreen,setOnscreen]=useState(false);
  const [manual,setManual]=useState<boolean|null>(null);
  const [tick,setTick]=useState(.019);
  const [seconds,setSeconds]=useState(0);
  const [mode,setMode]=useState<Mode>("real");
  const [view,setView]=useState(home);
  const [apart,setApart]=useState(0);
  const [tilt,setTilt]=useState(27);
  const [diameter,setDiameter]=useState(4);
  const [strategy,setStrategy]=useState<Strategy>("smooth");
  const [speed,setSpeed]=useState(1);
  const [metric,setMetric]=useState<"a"|"c"|"z">("z");
  const [full,setFull]=useState(false);
  const index=strategy==="base"?0:1;
  const plans=useMemo(()=>[plan("base",tilt,diameter),plan("smooth",tilt,diameter)],[tilt,diameter]);
  const run=plans[index];
  const playing=manual??!reduced;
  const currentShot=shot(seconds);
  const t=cinema?currentShot.progress:tick;
  const scene=cinema?currentShot.mode:mode;
  const pose=run.sample(t);
  const split=cinema?currentShot.explode:apart;
  const angle=cinema?currentShot:view;
  const timer=useRef({film:0,time:0});
  const engine=useRef<ReturnType<typeof import("./engine").createEngine>|null>(null);
  const state:Frame={plan:run,pose,mode:scene,progress:t,explode:split,yaw:angle.yaw,pitch:angle.pitch,zoom:angle.zoom,
    beat,spin:t*2*Math.PI*217,diameter};
  const last=useRef<Frame>(state);
  const drag=useRef<{x:number;y:number;id:number;view:View}|null>(null);
  const leave=useRef(exit);
  useEffect(()=>{
    leave.current=exit;
    last.current=state;
    if(onscreen)engine.current?.update(state);
  });
  useEffect(()=>{
    if(!canvas.current||!viewport.current)return;
    const el=canvas.current;
    let active=true;
    const observer=new IntersectionObserver(([item])=>setOnscreen(item.isIntersecting));
    observer.observe(viewport.current);
    const fail=()=>{if(active)setError(true);};
    import("./engine").then(mod=>{
      if(!active)return;
      engine.current=mod.createEngine(el,()=>{if(active)setReady(true);},fail);
      engine.current.update(last.current);
    }).catch(fail);
    return ()=>{active=false;observer.disconnect();engine.current?.dispose();engine.current=null;};
  },[reload]);
  useEffect(()=>{
    if(!ready||!onscreen||(!playing&&!cinema))return;
    if(timer.current.film!==film)timer.current={film,time:0};
    let frame=0, last=performance.now(), elapsed=timer.current.time;
    const sound=audio.current;
    function next(now:number){
      frame=requestAnimationFrame(next);
      if(now-last<31)return;
      const dt=Math.min(.25,(now-last)/1000);
      last=now;
      if(cinema){
        elapsed+=dt;
        const sec=sound&&withSound&&!sound.paused&&sound.readyState>=2&&sound.currentTime>=filmCue?Math.min(32,sound.currentTime-filmCue):elapsed;
        elapsed=sec;timer.current.time=sec;
        setSeconds(sec);
        if(sec>=32){
          setSeconds(0);setManual(false);setTick(1);setMode("real");setApart(0);setView({...home,zoom:.37});
          leave.current();
          cancelAnimationFrame(frame);
        }
      }else setTick(v=>(v+dt*speed/56)%1);
    }
    frame=requestAnimationFrame(next);
    return ()=>cancelAnimationFrame(frame);
  },[ready,onscreen,playing,speed,film,cinema,audio,withSound]);
  useEffect(()=>{
    const listener=()=>setFull(document.fullscreenElement===root.current);
    document.addEventListener("fullscreenchange",listener);
    const esc=(e:KeyboardEvent)=>{if(e.key==="Escape")setFull(false);};
    document.addEventListener("keydown",esc);
    return ()=>{document.removeEventListener("fullscreenchange",listener);document.removeEventListener("keydown",esc);};
  },[]);
  function take(){
    if(!cinema)return;
    exit();setTick(t);setManual(false);setMode(scene);
    setApart(0);setView({yaw:angle.yaw,pitch:angle.pitch,zoom:angle.zoom});
  }
  function jump(v:number){take();setManual(false);setTick(v);}
  function updateZoom(factor:number){take();setView({...angle,zoom:clamp(angle.zoom*factor,.28,2.5)});}
  function changeMode(value:Mode){take();setMode(value);setView(home);setApart(0);}
  function chooseStrategy(v:Strategy){take();setStrategy(v);}
  function reset(){
    exit();setManual(false);setMode("real");setTick(0);setApart(0);setView(home);setStrategy("smooth");
    setTilt(27);setDiameter(4);setSpeed(1);
  }
  async function maximize(){
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(full){setFull(false);return;}
    if(root.current?.requestFullscreen){
      try{await root.current.requestFullscreen();return;}catch{}
    }
    setFull(true);
  }
  const seek=<input type="range" min={0} max={14000} value={Math.round(t*14000)} aria-label="刀路进度" aria-valuetext={(t*100).toFixed(1)+"%"}
    onChange={e=>jump(e.currentTarget.valueAsNumber/14000)}/>;
  return <section ref={root} className={css.studio} data-full={full} id="five" aria-label="五轴控制台"
    style={{"--cursor":100*t+"%"} as CSSProperties}>
    <div className={css.wrap}>
      <header className={css.head}>
        <div><div className={css.label}>01　/　5-AXIS MOTION</div>
        <h2>五轴联动实验室</h2></div>
        <div className={css.headActions}>
          <button onClick={cinema?take:start}>{cinema?"接管镜头":"▷　播放序章"}</button>
          <button onClick={maximize}>{full?"退出全屏":"⛶　全屏"}</button>
        </div>
      </header>
      <div className={css.stand}>
        <div className={css.main}>
          <div ref={viewport} className={css.viewport} data-mode={scene}>
            <canvas key={reload} ref={canvas} tabIndex={0} aria-label="五轴机床。拖动或用方向键旋转，加减键缩放，Home 键复位"
              onPointerDown={e=>{
                if(!e.isPrimary||e.button!==0)return;
                take();
                drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,view:angle};
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={e=>{
                const g=drag.current;
                if(!g||g.id!==e.pointerId)return;
                setView({...g.view,yaw:g.view.yaw-(e.clientX-g.x)*.009,
                  pitch:clamp(g.view.pitch+(e.clientY-g.y)*.006,-.55,.72)});
              }}
              onLostPointerCapture={()=>{drag.current=null;}}
              onKeyDown={e=>{
                if(e.key==="Home"){take();setView(home);}
                else if(e.key==="+"||e.key==="=")updateZoom(1.2);
                else if(e.key==="-")updateZoom(1/1.2);
                else if(e.key.startsWith("Arrow")){
                  take();
                  setView({...angle,yaw:angle.yaw+(e.key==="ArrowLeft"?.14:e.key==="ArrowRight"?-.14:0),
                    pitch:clamp(angle.pitch+(e.key==="ArrowUp"?.1:e.key==="ArrowDown"?-.1:0),-.55,.72)});
                }else return;
                e.preventDefault();
              }}/>
            {(!ready||error)&&<div className={css.loader}>
              {error?<button onClick={()=>{setReady(false);setError(false);setReload(n=>n+1);}}>载入失败 · 重试</button>:"正在装配机床…"}
            </div>}
            <div className={css.lens}>
              {modes.map(([key,name])=><button key={key} aria-pressed={scene===key} onClick={()=>changeMode(key)}>{name}</button>)}
            </div>
            <div className={css.zoom}>
              <button aria-label="放大" onClick={()=>updateZoom(1.22)}>＋</button>
              <button aria-label="缩小" onClick={()=>updateZoom(1/1.22)}>−</button>
              <button aria-label="复位视角" onClick={()=>{take();setView(home);}}>↺</button>
            </div>
            {cinema?<div className={css.caption}><b>{currentShot.title}</b> {String(Math.floor(seconds)).padStart(2,"0")} / 32 s</div>
            :scene==="axes"?<div className={css.legend}><span>刀轴</span><span>法向</span><span>切向</span></div>
            :<div className={css.hint}>拖动旋转　/　{Math.round(angle.zoom*100)}%</div>}
            <div className={css.pose}>{split>0?"装配分解":names[pose.phase]}　{String(pose.blade+1).padStart(2,"0")} / 14</div>
          </div>
          <div className={css.transport}>
            <button onClick={()=>{if(cinema)take();else setManual(!playing);}}
              aria-label={cinema?"暂停并接管":playing?"暂停五轴演示":"运行五轴演示"}>
              {cinema||playing?"Ⅱ":"▶"}</button>
            <button onClick={()=>jump(Math.max(0,pose.blade-1)/14)} aria-label="上一片叶刃">|◀</button>
            {seek}
            <button onClick={()=>jump(Math.min(14,pose.blade+1)/14)} aria-label="下一片叶刃">▶|</button>
            <select value={speed} onChange={e=>{take();setSpeed(Number(e.target.value));}} aria-label="演示倍速">
              {[.25,.5,1,2,4].map(n=><option key={n} value={n}>{n}×</option>)}
            </select>
          </div>
        </div>
        <aside className={css.panel} aria-label="工程师参数">
          <div className={css.bar}><h3>工程师模式</h3><button onClick={reset}>重置参数 ↺</button></div>
          <Readout pose={pose}/>
          <div className={css.pair}>{(["base","smooth"] as const).map((id,i)=>
            <button key={id} aria-pressed={strategy===id} onClick={()=>chooseStrategy(id)}>{i?"双向短过渡":"单向高抬刀"}</button>)}</div>
          <label>摆角上限 <output>{tilt}°</output>
            <input type="range" min={10} max={38} aria-label="摆角上限" value={tilt} onChange={e=>{take();setTilt(e.target.valueAsNumber);}}/></label>
          <label>球刀直径 <output>Ø {diameter.toFixed(1)} mm</output>
            <input type="range" min={2} max={8} step={.5} aria-label="球刀直径" value={diameter}
              onChange={e=>{take();setDiameter(e.target.valueAsNumber);}}/></label>
          <label>分解视图 <output>{Math.round(split*100)}%</output>
            <input type="range" aria-label="机床分解程度" min={0} max={100} value={Math.round(split*100)}
              onChange={e=>{take();setManual(false);setMode("real");const amount=e.target.valueAsNumber/100;setApart(amount);setView({...home,zoom:amount?.32:1});}}/></label>
          <small>XYZ 为机床坐标，单位 mm。A、C 为转台角度。{split?"分解时显示装配状态下的理论坐标。":"倍速仅控制回放。"}</small>
        </aside>
      </div>
      <div className={css.compare}>
        <div>
          <h3>同一组叶刃，两种走刀策略</h3>
          <p>单向走刀抬至 Z 96 mm，双向折返抬至相邻端点中较高的一端上方 10 mm。拖动曲线查看刀位。</p>
        </div>
        <div className={css.change}>空行程变化 <b>{delta(plans[0].rapid,plans[1].rapid)}%</b></div>
      </div>
      <div className={css.plots}>
        <div className={css.graph}>
          <div className={css.axis}>
            {(["z","a","c"] as const).map((v,i)=><button key={v} aria-pressed={metric===v} onClick={()=>setMetric(v)}>
              {["Z 高度 / mm","A 摆角 / °","C 转角 / °"][i]}</button>)}
          </div>
          <div className={css.chart}>
            <Chart plans={plans} metric={metric}/>
            <i/>{seek}
          </div>
        </div>
        <div className={css.stats}>
          <table><thead><tr><th>行程 / mm</th><th>总长</th><th>切削</th><th>空行程</th></tr></thead>
          <tbody>{plans.map((p,i)=><tr key={i} data-chosen={index===i}>
            <th><button onClick={()=>chooseStrategy(p.strategy)}>{i?"双向":"单向"}</button></th>
            {[p.length,p.cut,p.rapid].map((v,j)=><td key={j}>{v.toFixed(1)}</td>)}</tr>)}</tbody></table>
          <div className={css.clear} data-warn={run.minClearance<=0}>
            当前策略最小采样间隙 <b>{pos(run.minClearance)} mm</b>
            {run.minClearance<=0&&<strong>存在干涉风险</strong>}
          </div>
        </div>
      </div>
      <p className={css.note}>几何演示　/　按解析曲面规划，显示网格有离散误差。行程按机床坐标下的刀尖轨迹采样求长。间隙为刀杆、刀柄与邻近曲面的抽样估计，排除刀尖起始 10 mm 的切削段，未涵盖整机碰撞、控制器误差与机床刚度。结果不代表实测精度，不能用作上机程序。</p>
    </div>
  </section>;
}
