"use client";
import { useRef } from "react";
export default function LineFilm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  return (
    <>
      <button
        className="ux-btn ux-plain"
        style={{ cursor: "pointer" }}
        onClick={() => {
          dialog.current?.showModal();
          video.current?.play().catch(() => {});
        }}
      >
        ▶ 品牌短片 · 30 秒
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
