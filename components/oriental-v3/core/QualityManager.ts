export type QualityTier = "high" | "balanced" | "low" | "fallback";

export interface QualityProfile {
  tier: QualityTier;
  maxDpr: number;
  enableTransmission: boolean;
  starCount: number;
  enablePointerParallax: boolean;
  idleTickIntervalMs: number;
}

const PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: "high",
    maxDpr: 1.5,
    enableTransmission: true,
    starCount: 650,
    enablePointerParallax: true,
    idleTickIntervalMs: 33, // ~30Hz idle when settling
  },
  balanced: {
    tier: "balanced",
    maxDpr: 1.25,
    enableTransmission: false,
    starCount: 380,
    enablePointerParallax: true,
    idleTickIntervalMs: 50,
  },
  low: {
    tier: "low",
    maxDpr: 1.0,
    enableTransmission: false,
    starCount: 180,
    enablePointerParallax: false,
    idleTickIntervalMs: 100,
  },
  fallback: {
    tier: "fallback",
    maxDpr: 1.0,
    enableTransmission: false,
    starCount: 0,
    enablePointerParallax: false,
    idleTickIntervalMs: 1000,
  },
};

export function detectInitialQuality(): {
  profile: QualityProfile;
  reducedMotion: boolean;
} {
  if (typeof window === "undefined") {
    return { profile: PROFILES.balanced, reducedMotion: false };
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;

  if (isMobile || (mem !== undefined && mem <= 2)) {
    return { profile: PROFILES.low, reducedMotion };
  }
  if (cores >= 8 && (!mem || mem >= 8)) {
    return { profile: PROFILES.high, reducedMotion };
  }
  return { profile: PROFILES.balanced, reducedMotion };
}

export function downgradeTier(current: QualityTier): QualityTier {
  if (current === "high") return "balanced";
  if (current === "balanced") return "low";
  return current;
}

export function getQualityProfile(tier: QualityTier): QualityProfile {
  return PROFILES[tier];
}
