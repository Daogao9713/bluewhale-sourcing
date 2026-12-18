"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
function clock(t: number) {
  return [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, "0")).join(":");
}
function cue(t: number) {
  return score.reduce<number>((i, row, j) => row[0] * beat <= t ? j : i, 0);
}

export default function LineFilm({children}: {children: React.ReactNode}) {
  const film = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const position = useRef(0);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [sound, setSound] = useState(false);
  const [error, setError] = useState(false);
  const [watching, setWatching] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const index = cue(time);
  const still = running ? null : time;
  const [, photo, title, caption] = score[index];

  useEffect(() => {
    const track = audio.current;
    const movie = video.current;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function motion() {
      setReduced(media.matches);
      if (media.matches) setRunning(false);
    }
    motion();
    media.addEventListener("change", motion);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (stage.current) observer.observe(stage.current);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", motion);
      track?.pause();
      movie?.pause();
    };
  }, []);

  useEffect(() => {
    if (!visible || !running || watching) return;
    const picture = new Image();
    picture.src = photos[score[(index + 1) % score.length][1]];
  }, [index, running, visible, watching]);

  // A silent timeline runs until a gesture starts audio. Once enabled the
  // audio clock drives every visual cue, including buffering and seeking.
  useEffect(() => {
    const el = stage.current;
    const track = audio.current;
    if (!el || !track || !visible || watching) return;
    let frame = 0, last = performance.now(), tick = -1, previous = -1;
    function draw(now: number) {
      if (!el || !track) return;
      if (running) frame = requestAnimationFrame(draw);
      if (tick !== -1 && now - last < (reduced ? 180 : 33)) return;
      if (running) {
        if (!sound) position.current = (position.current + Math.min(.2, (now - last) / 1000)) % duration;
        else if (track.readyState >= 1) position.current = track.currentTime;
      }
      last = now;
      const t = still ?? position.current;
      const k = cue(t);
      if (k !== previous || tick !== Math.floor(t * 5)) {
        previous = k;
        tick = Math.floor(t * 5);
        setTime(t);
      }
      if (reduced) return;
      const beats = t / beat;
      const progress = (beats - score[k][0]) / ((score[k+1]?.[0] ?? duration / beat) - score[k][0]);
      el.style.setProperty("--zoom", String(1 + progress * .105));
      el.style.setProperty("--turn", beats * 3 + "deg");
      el.style.setProperty("--hit", String(Math.exp(-5 * (beats % 1))));
      el.style.setProperty("--sweep", (progress * 62 + 38) + "%");
    }
    draw(last);
    return () => cancelAnimationFrame(frame);
  }, [visible, running, sound, watching, reduced, still]);

  function seek(t: number) {
    position.current = t;
    setTime(t);
    if (audio.current && audio.current.readyState >= 1) audio.current.currentTime = t;
  }
  function startSound() {
    const track = audio.current;
    if (!track) return;
    setError(false);
    setSound(true);
    setRunning(true);
    if (track.error) track.load();
    if (track.readyState >= 1) track.currentTime = position.current;
    track.play().catch(e => {
      if (e.name !== "AbortError") { setSound(false); setError(true); }
    });
  }
  function toggleRun() {
    if (running) audio.current?.pause();
    else if (sound) startSound();
    setRunning(!running);
  }

  return (
    <section ref={stage} className={styles.stage} aria-label="星玥阳 · 星与天工">
      <audio ref={audio} preload="none" loop src="/audio/stars-forge.mp3"
        onLoadedMetadata={e => { e.currentTarget.currentTime = position.current; }}
        onError={() => { setError(true); setSound(false); }} />
      <div className={styles.photo} key={index} style={{backgroundImage: 'url(' + photos[photo] + ')'}} />
      <div className={styles.shade} />
      <div className={styles.orbit} aria-hidden="true"><i /><i /><i /></div>
      <div className={styles.ray} />
      <div className={styles.copy}>
        <small>星 玥 阳　 /　 XINGYUEYANG</small>
        <div key={title} className={styles.text}>
          <h1>{title}</h1>
          <p>{caption}</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.launch} aria-pressed={sound}
            onClick={() => {
              if (!sound) startSound();
              else { audio.current?.pause(); setSound(false); }
            }}>
            <span aria-hidden>♫</span>{error ? "重试音乐" : sound ? "关闭音乐" : "开启音乐"} · 星与天工
          </button>
          <Link href="/products" prefetch={false}>探索产品 ↗</Link>
          <button type="button" aria-haspopup="dialog" onClick={() => {
            audio.current?.pause();
            setWatching(true);
            film.current?.showModal();
            if (video.current) {
              video.current.currentTime = 0;
              video.current.play().catch(() => {});
            }
          }}>▶ 品牌短片 · 30 秒</button>
          {children}
        </div>
      </div>
      <div className={styles.deck}>
        <nav aria-label="乐章">
          {chapters.map(([at, name], j) => (
            <button key={name} aria-current={time >= at * beat && time < (chapters[j+1]?.[0] ?? Infinity) * beat ? "step" : undefined}
              onClick={() => seek(at * beat)}>{name}</button>
          ))}
        </nav>
        <div className={styles.controls}>
          <button onClick={toggleRun}>{running ? "Ⅱ 暂停" : "▶ 继续"}</button>
          <span>{clock(time)}</span>
          <input type="range" aria-label="序曲播放进度" min="0" max={duration} step=".1" value={time}
            aria-valuetext={clock(time)} onChange={e => seek(Number(e.target.value))} />
          <span>02:02</span>
        </div>
      </div>
      <dialog ref={film} className="ux-dialog" aria-label="星玥阳品牌短片"
        onClose={() => { video.current?.pause(); setWatching(false); if (sound && running) startSound(); }} style={{background:"#101016",color:"white"}}>
        <div style={{padding:"54px 0 0"}}>
          <button className="ux-close" aria-label="关闭影片" onClick={() => film.current?.close()}>×</button>
          <video playsInline controls preload="none" style={{width:"100%",maxHeight:"76dvh"}}
            ref={video} src="/xy4/stars-forge.mp4" aria-label="星与天工，星玥阳工业在线监测品牌片。配乐与画面文字，无旁白。" />
        </div>
      </dialog>
    </section>
  );
}
