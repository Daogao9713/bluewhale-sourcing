import type { Plan, Pose } from "./kinematics";

export type Mode = "real" | "xray" | "axes" | "cam";
export interface Frame {
  plan: Plan;
  pose: Pose;
  mode: Mode;
  progress: number; // 0..1 along plan
  explode: number; // 0..1, 1 fully separated, 0 assembled
  yaw: number; // radians, offset from cinematic camera
  pitch: number; // radians, offset
  zoom: number; // multiplier, 1 = default
  beat: number; // 0..1
  spin: number; // tool spindle rotation, radians
  diameter: number; // mm
}
