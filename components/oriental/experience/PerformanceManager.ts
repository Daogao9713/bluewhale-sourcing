export type DeviceTier = "high" | "standard" | "mobile";

export interface PerformanceProfile {
  tier: DeviceTier;
  maxDpr: number;
  starCount: number;
  nebulaParticles: number;
  enableTransmission: boolean;
  enableShadows: boolean;
  reducedMotion: boolean;
}

export function detectPerformanceProfile(): PerformanceProfile {
  if (typeof window === "undefined") {
    return {
      tier: "standard",
      maxDpr: 1.5,
      starCount: 900,
      nebulaParticles: 320,
      enableTransmission: false,
      enableShadows: false,
      reducedMotion: false,
    };
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const deviceMem = (navigator as unknown as { deviceMemory?: number })
    .deviceMemory;

  if (isMobile) {
    return {
      tier: "mobile",
      maxDpr: 1.25,
      starCount: 420,
      nebulaParticles: 160,
      enableTransmission: false,
      enableShadows: false,
      reducedMotion,
    };
  }

  const isHigh = cores >= 8 && (!deviceMem || deviceMem >= 8);
  if (isHigh) {
    return {
      tier: "high",
      maxDpr: 2,
      starCount: 1600,
      nebulaParticles: 640,
      enableTransmission: true,
      enableShadows: true,
      reducedMotion,
    };
  }

  return {
    tier: "standard",
    maxDpr: 1.5,
    starCount: 950,
    nebulaParticles: 340,
    enableTransmission: false,
    enableShadows: false,
    reducedMotion,
  };
}
