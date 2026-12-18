"use client";

import { useRef, useState } from "react";
import LineFilm from "../factory/LineFilm";
import dynamic from "next/dynamic";

const Workshop = dynamic(() => import("./Workshop"), {
  ssr: false,
  loading: () => <p role="status">正在载入交互模型…</p>,
});
export default function Hero() {
  const [open, setOpen] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  return (
    <>
      <LineFilm>
        <button type="button" aria-haspopup="dialog" onClick={() => {
          modal.current?.showModal();
          setOpen(true);
        }}>◇ 三维实验室</button>
      </LineFilm>
      <dialog
        ref={modal}
        aria-label="三维实验室"
        className="ux-dialog"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === modal.current) modal.current?.close();
        }}
      >
        <div>
          <button
            className="ux-close"
            aria-label="关闭三维实验室"
            onClick={() => modal.current?.close()}
          >
            ×
          </button>
          {open && <Workshop />}
        </div>
      </dialog>
    </>
  );
}
