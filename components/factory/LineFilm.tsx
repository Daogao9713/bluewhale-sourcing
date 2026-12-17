"use client";
import { useEffect, useRef, useState } from "react";
export default function LineFilm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  useEffect(() => {
    const track = audio.current;
    return () => track?.pause();
  }, []);

  function toggleMusic() {
    const track = audio.current;
    if (!track) return;
    if (!track.paused) {
      track.pause();
      return;
    }
    if (track.error) track.load();
    setState("loading");
    track.play().catch((error) => {
      if (error.name !== "AbortError") setState("error");
    });
  }

  const active = state === "playing" || state === "loading";
  return (
    <>
      <button
        className="ux-btn ux-plain"
        style={{ cursor: "pointer" }}
        onClick={() => {
          audio.current?.pause();
          dialog.current?.showModal();
          video.current?.play().catch(() => {});
        }}
      >
        ▶ 品牌短片 · 30 秒
      </button>
      <audio
        ref={audio}
        preload="none"
        src="/audio/stars-forge.mp3"
        onPlaying={() => setState("playing")}
        onPause={() => setState("idle")}
        onEnded={() => setState("idle")}
        onError={() => setState("error")}
      />
      <button
        type="button"
        className="ut-lab"
        style={{ flexBasis: "auto", minHeight: 40 }}
        onClick={toggleMusic}
        aria-label={active ? "暂停星与天工" : "播放星与天工"}
      >
        <span aria-hidden>{active ? "Ⅱ" : "♫"}</span> 星与天工
        <small style={{ marginLeft: 8 }}>
          {state === "error" ? "重试" : state === "loading" ? "载入中" : active ? "暂停" : "02:02"}
        </small>
      </button>
      <dialog
        ref={dialog}
        className="ux-dialog"
        aria-label="星玥阳品牌短片"
        onClose={() => video.current?.pause()}
        style={{ background: "#101016", color: "white" }}
      >
        <div style={{ padding: "54px 0 0" }}>
          <button
            className="ux-close"
            aria-label="关闭影片"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <video
            playsInline
            controls
            preload="none"
            style={{ width: "100%", maxHeight: "76dvh" }}
            ref={video}
            src="/xy4/optics.mp4"
            aria-label="星玥阳，科学仪器与工业在线监测。配乐及画面文字，无旁白。"
          />
        </div>
      </dialog>
    </>
  );
}
