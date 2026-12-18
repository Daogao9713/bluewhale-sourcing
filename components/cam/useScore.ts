"use client";
import { useEffect, useRef, useState } from "react";
import levels from "./levels.json";

export const tracks = [
  {title:"差一点就天亮", file:"daybreak", bpm:144, cues:[0,13.33,26.67,40,66.67,93.33,120]},
  {title:"铸律", file:"casting", bpm:120, cues:[0,8,16,48,64,80,104]},
  {title:"星与天工", file:"stars-forge", bpm:92, cues:[0,10.43,31.3,52.17,62.61,83.48,104.35]},
];
export function format(t:number) {
  return [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,"0")).join(":");
}

// Per-track low frequency transients + RMS, sampled at 20 Hz from the masters.
// No Web Audio permission or audio download is needed for the silent opening.
export function useScore(startIndex=0) {
  const stage=useRef<HTMLElement>(null);
  const audio=useRef<HTMLAudioElement>(null);
  const head=useRef(0);
  const [time,setTime]=useState(0);
  const [index,setIndex]=useState(startIndex);
  const [playing,setPlaying]=useState(true);
  const [sound,setSound]=useState(false);
  const [failed,setFailed]=useState(false);
  const [visible,setVisible]=useState(true);
  const [modal,setModal]=useState(false);
  const [reduced,setReduced]=useState(false);
  const track=tracks[index];
  const {duration,level,wave}=levels[index];
  const active=playing && visible && !modal;
  useEffect(()=>{
    const el=stage.current;
    const player=audio.current;
    if (!el) return;
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    function motion() { setReduced(mq.matches); if(mq.matches)setPlaying(false); }
    motion();
    mq.addEventListener("change",motion);
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(el);
    return ()=>{observer.disconnect(); mq.removeEventListener("change",motion);player?.pause();};
  },[]);
  useEffect(()=>{
    const player=audio.current;
    if (!active || !player) return;
    let frame=0, last=performance.now();
    function draw(now:number) {
      frame=requestAnimationFrame(draw);
      if (now-last<(reduced?160:32))return;
      if (!sound)head.current=(head.current+Math.min(.15,(now-last)*.001))%duration;
      else if(player && player.readyState>=1)head.current=player.currentTime;
      last=now;
      setTime(head.current);
    }
    frame=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(frame);
  },[duration,active,sound,reduced]);
  function seek(t:number){
    head.current=t;setTime(t);
    if(audio.current && audio.current.readyState>=1)audio.current.currentTime=t;
  }
  function playAudio(which=index){
    const a=audio.current;
    if(!a)return;
    const src="/audio/"+tracks[which].file+".mp3";
    if(a.getAttribute("src")!==src)a.src=src;
    if(a.error)a.load();
    if(a.readyState>=1)a.currentTime=head.current;
    setFailed(false); setPlaying(true);setSound(true);
    a.play().catch(e=>{if(e.name!=="AbortError"){setSound(false);setFailed(true);}});
  }
  function startTrack(i:number,offset=0) {
    audio.current?.pause();
    head.current=offset;
    setTime(offset);
    setIndex(i);
    playAudio(i);
  }
  function choose(i:number) {
    if(i===index)return;
    const a=audio.current;
    a?.pause();setSound(false);setFailed(false);
    setIndex(i);head.current=0;setTime(0);
    if(sound && playing)playAudio(i);
    else if(sound)setSound(true);
  }
  function toggleSound(){
    if(sound){audio.current?.pause();setSound(false);}
    else playAudio();
  }
  function pause(){
    if(playing)audio.current?.pause();
    else if(sound)playAudio();
    setPlaying(!playing);
  }
  function cover(value:boolean){
    setModal(value);
    if(value)audio.current?.pause();
    else if(sound && playing)playAudio();
  }
  const phase=time*track.bpm/60;
  const beat=reduced ? 0 : parseInt(level[Math.floor(time*20)] || "0",16)/15;
  return {stage,audio,head,track,index,time,beat,phase,playing,active,sound,visible,failed,
    duration,wave,choose,seek,pause,toggleSound,cover,reduced,startTrack};
}
