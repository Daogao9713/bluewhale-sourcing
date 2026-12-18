"use client";

import { useEffect, useRef, useState } from "react";
import { camera, defaultView, draw, H, mill, pitch, shape, W, T, X, Y,
  type Direction, type Display, type Piece } from "./surfaceMath";
import s from "./surface.module.css";

const pieces = [["dragon","游龙浮雕"],["blade","汽轮机叶片型面"],["die","冲压模具"]] as const;
const layers = [["metal","加工表面"],["target","目标曲面"],["map","残高云图"]] as const;
const paths = [["parallel","平行"],["spiral","环绕"]] as const;

export default function Surface() {
  const screen = useRef<HTMLCanvasElement>(null);
  const [dragon,setDragon] = useState<Uint8ClampedArray>();
  const [fault,setFault] = useState(false);
  const [piece,select] = useState<Piece>("dragon");
  const [display,setDisplay] = useState<Display>("metal");
  const [path,setPath] = useState<Direction>("parallel");
  const [step,setStep] = useState(2);
  const [radius,setRadius] = useState(4);
  const [playing,setPlaying] = useState(false);
  const [zoom,setZoom] = useState(1);
  const [stats,setStats] = useState({ progress: 1, mean:0, peak:0, ready:false });
  const progress = useRef(1);
  const cache = useRef<{key:string;work: ReturnType<typeof mill>} | null>(null);
  const view = useRef({...defaultView});
  const drag = useRef<{x:number;y:number;id:number;start:typeof defaultView}|null>(null);
  const refresh = useRef<() => void>(()=>{});
  const maxStep = Math.floor(radius * 1.5);
  const stepSize = (step * pitch).toFixed(1);
  const diameter = (radius * pitch * 2).toFixed(1);
  const cusp = (radius - Math.sqrt(radius ** 2 - (step * .5) ** 2)) * pitch * 1000;
  useEffect(()=>{
    const img = new Image();
    img.onload=()=>{
      const c = document.createElement("canvas");
      c.width = X + 1; c.height = Y + 1;
      const ctx = c.getContext("2d");
      if (!ctx) {setFault(true);return;}
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img,0,0,c.width,c.height);
      setDragon(ctx.getImageData(0,0,c.width,c.height).data);
    };
    img.onerror=()=>setFault(true);
    img.src="/genesis/dragon.webp";
    return ()=>{img.onload=img.onerror=null;};
  },[]);

  useEffect(()=>{
    const canvas = screen.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || (piece==="dragon" && !dragon)) return;
    const buffer = ctx.createImageData(W,T);
    const preview = ctx.createImageData(W/2,T/2);
    const key=[piece,path,step,radius].join("/");
    let visible = false, last = 0, frame = 0;
    const schedule = () => {
      if (visible && !frame) frame=requestAnimationFrame(render);
    };
    function render(now:number) {
      frame=0;
      if (!visible || !ctx) return;
      if(cache.current?.key!==key)cache.current={key,work:mill(shape(piece,dragon),path,step,radius,piece)};
      if (playing && last) progress.current=Math.min(1,progress.current+Math.min(150,now-last)/18000);
      last=now;
      const state=cache.current.work.move(progress.current);
      const moving=drag.current!==null || (playing && progress.current<1);
      draw(ctx,moving?preview:buffer,state,display,camera(view.current,moving?2:1));
      setStats({ progress:progress.current, mean:state.mean, peak:state.peak, ready:true });
      if (progress.current>=1) setPlaying(false);
      else if (playing) schedule();
    }
    refresh.current=schedule;
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      last=0;
      schedule();
    });
    observer.observe(canvas);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);refresh.current=()=>{};};
  },[display,dragon,path,piece,playing,radius,step]);

  function magnify(value:number) {
    setZoom(value);
    view.current=value===1?{...defaultView}:{
      ...view.current, zoom:value, panX:0, panY:0,
    };
    refresh.current();
  }
  function seek(value:number) {
    progress.current=value;
    setPlaying(false);
    if (display==="target") setDisplay("metal");
    refresh.current();
  }
  function move(start: typeof defaultView,dx:number,dy:number) {
    const bounded = (x:number,limit:number)=>Math.max(-limit,Math.min(limit,x));
    const v=view.current;
    if (zoom===1) {
      v.angle=start.angle+dx*.004;
      v.tilt=Math.max(.24,Math.min(.98,start.tilt-dy*.0018));
    } else {
      v.panX=bounded(start.panX+dx,W*(zoom-1)*.4);
      v.panY=bounded(start.panY+dy,T*(zoom-1)*.4);
    }
    refresh.current();
  }
  const pending=piece==="dragon"&&!dragon;
  const ready=!pending && stats.ready;
  return <section id="surface" className={s.wrap} aria-labelledby="surface-title">
    <div className={s.inner}>
      <div className={s.heading}>
        <div><span className={s.label}><i/> SURFACE　/　曲面实验</span>
          <h2 id="surface-title">从曲面到刀纹</h2></div>
        <p>同一把球刀，换一个步距。<br/>放大刀纹，看看哪些地方还留着余量。</p>
      </div>
      <div className={s.tabs} role="group" aria-label="选择试件">
        {pieces.map(([id,text],i)=><button key={id} aria-pressed={id===piece}
          onClick={()=>{select(id);magnify(1);seek(1);}}>
          <span>0{i+1}</span>{text}
        </button>)}
      </div>
      <div className={s.deck}>
        <div className={s.left}>
          <div className={s.layers} role="group" aria-label="表面显示">
            {layers.map(([id,text])=><button key={id} aria-pressed={display===id}
              onClick={()=>{if (id==="target") setPlaying(false);setDisplay(id);}}>{text}</button>)}
          </div>
          <div className={s.picture}>
            {pending&&<span role="status">{fault?"浮雕图载入失败，请切换其他试件":"正在生成龙纹曲面…"}</span>}
            <canvas ref={screen} width={W} height={T} tabIndex={0} style={{opacity:pending?0:1}}
              aria-label="球刀铣削试件。拖动或按方向键旋转，放大后可平移，Home 复位。"
              onPointerDown={e=>{
                if(!e.isPrimary || e.button!==0)return;
                drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,start:{...view.current}};
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onLostPointerCapture={()=>{drag.current=null;refresh.current();}}
              onPointerMove={e=>{
                const d=drag.current;
                if (!d || e.pointerId!==d.id) return;
                const ratio=W/e.currentTarget.clientWidth;
                move(d.start,(e.clientX-d.x)*ratio,(e.clientY-d.y)*ratio);
              }}
              onKeyDown={e=>{
                if (e.key==="Home") magnify(1);
                else if(e.key==="ArrowLeft"||e.key==="ArrowRight")move(view.current,e.key==="ArrowRight"?54:-54,0);
                else if(e.key==="ArrowUp"||e.key==="ArrowDown")move(view.current,0,e.key==="ArrowUp"?-54:54);
                else return;
                e.preventDefault();
              }}/>
          </div>
          <div className={s.bottom}>
            {display==="map"?<div className={s.legend}>0 <i/> ≥200 μm</div>:
              <span>{zoom===1?"拖动旋转":"拖动平移"}　/　{X*pitch} × {Y*pitch} mm</span>}
            <div className={s.zoom} role="group" aria-label="相对放大倍率">
              {[1,2,4].map(value=><button key={value} aria-pressed={value===zoom} onClick={()=>magnify(value)}>{value}×</button>)}
              <button aria-label="复位试件视图" onClick={()=>magnify(1)}>↺</button>
            </div>
          </div>
        </div>
        <aside className={s.panel} aria-label="球刀参数">
          <div className={s.title}>球头铣刀 <span>2.5D　/　Z+</span></div>
          <div className={s.block}>
            <label htmlFor="ball-d">刀具直径 <output>{diameter} mm</output></label>
            <input id="ball-d" type="range" min="2" max="8" step="1" value={radius} aria-valuetext={diameter+" 毫米"}
              onChange={e=>{const r=e.currentTarget.valueAsNumber;setRadius(r);setStep(Math.min(step,Math.floor(r*1.5)));}}/>
          </div>
          <div className={s.block}>
            <label htmlFor="ball-step">走刀步距 <output>{stepSize} mm</output></label>
            <input id="ball-step" type="range" min="1" max={maxStep} step="1" value={step} aria-valuetext={stepSize+" 毫米"}
              onChange={e=>setStep(e.currentTarget.valueAsNumber)}/>
          </div>
          <div className={s.choices} role="group" aria-label="试件走刀">
            {paths.map(([id,text])=><button key={id} aria-pressed={path===id} onClick={()=>setPath(id)}>
              <svg viewBox="0 0 28 24" width="26" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d={id==="parallel"?"M2 3H26V9H2V15H26V21H2":"M2 3H26V21H2V8H20V16H8V12H15"}/>
              </svg>{text}
            </button>)}
          </div>
          <div className={s.metrics}>
            <div>平均余量 <strong>{ready?stats.mean.toFixed(1):"—"}<small>μm</small></strong></div>
            <div>最大余量 <strong>{ready?stats.peak.toFixed(1):"—"}<small>μm</small></strong></div>
            <p>平面理论残高　{cusp.toFixed(1)} μm</p>
          </div>
          <div className={s.block}>
            <label htmlFor="ball-progress">仿真进度 <output>{(stats.progress*100).toFixed(1)}%</output></label>
            <input id="ball-progress" type="range" min="0" max="1000" step="1" value={Math.round(stats.progress*1000)}
              aria-valuetext={(stats.progress*100).toFixed(1)+"%"} onChange={e=>seek(e.currentTarget.valueAsNumber/1000)}/>
            <div className={s.choices}>
              <button disabled={!ready} onClick={()=>{
                if (progress.current>=1)progress.current=0;
                if(display==="target")setDisplay("metal");
                setPlaying(!playing);
              }}>{playing?"Ⅱ　暂停":stats.progress===1?"↻　重放加工":"▷　继续加工"}</button>
              <button disabled={!ready} onClick={()=>seek(1)}>查看成品</button>
            </div>
          </div>
        </aside>
      </div>
      <p className={s.note}>独立试件　/　毛坯厚 {(H*pitch).toFixed(1)} mm，网格间距 {pitch} mm。余量为当前材料高于目标曲面的垂直距离，含未加工区域。理论残高按平面相邻刀轨计算。均为几何模拟值，不代表机床实测精度。</p>
    </div>
  </section>;
}
