"use client";

import dynamic from "next/dynamic";

// Lazy-load the heavy 930-line FloatingAI bundle only on the client after hydration
const FloatingAI = dynamic(() => import("../FloatingAI"), {
  ssr: false,
  loading: () => null,
});

export default function FloatingAILazy() {
  return <FloatingAI />;
}
