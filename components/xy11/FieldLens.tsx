"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { points } from "../xy5/points";
import { sceneFor } from "../xy4/picture";
import "./field.css";

const scenes = points.flatMap(p => p.item ? [{ ...p, item: p.item }] : []);

export default function FieldLens() {
  const [index, choose] = useState(0);
  const [split, move] = useState(38);
  const scene = scenes[index];
  return (
    <section className="ut-field" aria-labelledby="field-title">
      <div className="ux-wrap ut-layout">
        <div className="ut-caption">
          <div className="ux-eyebrow">Field studies　/　0{index + 1}</div>
          <h2 id="field-title">光落在现场</h2>
          <div className="ut-options" role="group" aria-label="切换监测场景">
            {scenes.map((p,i) => <button key={p.id} aria-pressed={i===index}
              onClick={()=>{choose(i);move(38)}}>{p.label}</button>)}
          </div>
          <div aria-live="polite">
            <h3>{scene.item.name}</h3>
            <p>{scene.caption}</p>
          </div>
          <Link href={"/power-plant#"+scene.id} prefetch={false}>在电厂中定位　↗</Link>
        </div>
        <div className="ut-plate">
          <div className="ut-window">
            <Image unoptimized fill src={sceneFor(scene.item.model)} alt={scene.name+"应用场景示意"}/>
            <div className="ut-veil" style={{clipPath:"inset(0 "+(100-split)+"% 0 0)"}} aria-hidden>
              <Image unoptimized fill src={sceneFor(scene.item.model)} alt=""/>
              <svg viewBox="0 0 800 420" preserveAspectRatio="none">
                {Array.from({length:26},(_,i)=><path key={i}
                  d={`M-10 ${305+i*3} C210 ${315-i*12} 220 ${10+i*19} 405 210 S630 ${340-i*15} 820 ${80+i*5}`}/>)}
                <circle cx="405" cy="210" r="96" strokeDasharray="2 6"/>
                <path d="M405 40V380M220 210H590"/>
              </svg>
            </div>
            <b aria-hidden style={{left:split+"%"}}>↔</b>
            <input type="range" min="6" max="94" value={split} aria-label="拖动分界线对比光轨艺术图与工业影像"
              onChange={e=>move(e.currentTarget.valueAsNumber)}/>
          </div>
          <div className="ut-legend"><span>{scene.item.model} ／ {scene.name}</span><span>左右拖动 · 光轨示意</span></div>
        </div>
      </div>
    </section>
  );
}
