"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./concert.module.css";

const beat = 60 / 92;
const duration = 121.81;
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
const chapters = [
  [0, "星启"], [16, "铸造"], [48, "天穹"], [80, "凝望"],
  [96, "天工"], [128, "超越"], [160, "永恒"],
] as const;
// Cue positions in dotted quarter notes, independent of rendering frame rate.
const score = [
  [0, 0, "星与天工", "星玥阳  ·  原创视听序曲"],
  [8, 1, "以光为尺", "从遥远星光，到眼前的一束光。"],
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
function clock(t: number) {
  return [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, "0")).join(":");
}
function cue(t: number) {
  return score.reduce<number>((i, row, j) => row[0] * beat <= t ? j : i, 0);
}

export default function LineFilm() {
  const film = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDialogElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const [time, setTime] = useState(0);
  const active = state === "playing" || state === "loading";
  const index = cue(time);
  const frozen = state === "playing" ? null : time;
  const [, photo, title, caption] = score[index];

  useEffect(() => {
    const track = audio.current;
    const movie = video.current;
    return () => { track?.pause(); movie?.pause(); };
  }, []);

  useEffect(() => {
    const next = score[index + 1];
    if (!open || !next) return;
    const picture = new Image();
    picture.src = photos[next[1]];
  }, [open, index]);

  useEffect(() => {
    const track = audio.current;
    const el = stage.current;
    if (!open || !track || !el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = -1, previous = -1, tick = -1;
    function draw(now: number) {
      if (!track || !el) return;
      if (state === "playing") frame = requestAnimationFrame(draw);
      if (last >= 0 && now - last < (reduced.matches ? 150 : 32)) return;
      last = now;
      const t = frozen ?? track.currentTime;
      const k = cue(t);
      const beats = t / beat;
      if (frozen === null && (previous !== k || tick !== Math.floor(t * 4))) {
        previous = k; tick = Math.floor(t * 4);
        setTime(t);
      }
      const progress = (beats - score[k][0]) / ((score[k+1]?.[0] ?? duration / beat) - score[k][0]);
      el.style.setProperty("--zoom", String(1 + progress * .13));
      el.style.setProperty("--turn", beats * 3 + "deg");
      el.style.setProperty("--hit", String(Math.exp(-5 * (beats % 1))));
      el.style.setProperty("--sweep", (progress * 150 - 25) + "%");
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, [open, state, frozen]);

  function play() {
    const track = audio.current;
    if (!track) return;
    if (track.error) track.load();
    setState("loading");
    track.play().catch(error => {
      if (error.name !== "AbortError") setState("error");
    });
  }
  function seek(t: number) {
    if (!audio.current) return;
    audio.current.currentTime = t;
    setTime(t);
  }
  function leave() {
    audio.current?.pause();
    stage.current?.close();
  }
  return (
    <>
      <button type="button" className={styles.launch} aria-haspopup="dialog" onClick={() => {
        setOpen(true);
        stage.current?.showModal();
        if (!active) play();
      }}>
        <span aria-hidden>✦</span> 星与天工 · 视听序曲
        <small>{active ? "继续观看" : "02:02"}</small>
      </button>
      <button type="button" className="ux-btn ux-plain" aria-haspopup="dialog" onClick={() => {
        audio.current?.pause();
        film.current?.showModal();
        const movie = video.current;
        if (movie) {
          movie.currentTime = 0;
          movie.play().catch(() => {});
        }
      }}>▶ 品牌短片 · 30 秒</button>
      <audio ref={audio} preload="none" src="/audio/stars-forge.mp3"
        onPlaying={() => setState("playing")}
        onWaiting={() => setState("loading")}
        onPause={() => setState("idle")}
        onEnded={() => { setState("idle"); setTime(duration); }}
        onError={() => setState("error")} />
      {active && !open && <button className="ut-lab" onClick={() => audio.current?.pause()}>Ⅱ 暂停音乐</button>}
      <dialog ref={stage} className={styles.stage} aria-label="星与天工视听序曲"
        onCancel={() => audio.current?.pause()} onClose={() => setOpen(false)}>
        {open && <>
          <div className={styles.photo} key={index} style={{backgroundImage: 'url(' + photos[photo] + ')'}} />
          <div className={styles.shade} />
          <div className={styles.orbit} aria-hidden="true"><i /><i /><i /></div>
          <div className={styles.ray} />
          <div className={styles.top}>
            <strong>星玥阳　/　星与天工</strong>
            <button onClick={() => stage.current?.close()}>只听音乐</button>
            <button onClick={leave}>返回官网　×</button>
          </div>
          <div className={styles.copy} key={title}>
            <small>XY　/　{String(index + 1).padStart(2,"0")}　────　{score.length}</small>
            <h2>{title}</h2><div>{caption}</div>
          </div>
          <div className={styles.deck}>
            <nav aria-label="乐章">
              {chapters.map(([at, name], j) => (
                <button key={name} aria-current={time >= at * beat && time < (chapters[j+1]?.[0] ?? Infinity) * beat ? "step" : undefined}
                  onClick={() => seek(at * beat)}>{name}</button>
              ))}
            </nav>
            <div className={styles.controls}>
              <button onClick={() => active ? audio.current?.pause() : play()}>
                {state === "error" ? "重试" : state === "loading" ? "载入中" : active ? "Ⅱ 暂停" : time >= duration ? "重播" : "▶ 播放"}
              </button>
              <span>{clock(time)}</span>
              <input type="range" aria-label="序曲播放进度" min="0" max={duration} step=".1" value={time}
                aria-valuetext={clock(time)} onChange={e => seek(Number(e.target.value))} />
              <span>02:02</span>
            </div>
          </div>
        </>}
      </dialog>
      <dialog ref={film} className="ux-dialog" aria-label="星玥阳品牌短片"
        onClose={() => video.current?.pause()} style={{background:"#101016",color:"white"}}>
        <div style={{padding:"54px 0 0"}}>
          <button className="ux-close" aria-label="关闭影片" onClick={() => film.current?.close()}>×</button>
          <video playsInline controls preload="none" style={{width:"100%",maxHeight:"76dvh"}}
            ref={video} src="/xy4/stars-forge.mp4" aria-label="星与天工，星玥阳工业在线监测品牌片。配乐与画面文字，无旁白。" />
        </div>
      </dialog>
    </>
  );
}
