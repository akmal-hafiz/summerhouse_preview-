export type MotionPreference = "system" | "full" | "reduced";
export const MOTION_STORAGE_KEY = "summerhouse.motion";

export function parseMotionPreference(value: string | null): MotionPreference | null {
  return value === "system" || value === "full" || value === "reduced" ? value : null;
}

/** Owner decision, 2026-12-26: full motion for everyone, even when the device asks for less. `?motion=reduced` turns it off. */
export function initialMotionPreference(stored: string | null, query: string | null): MotionPreference {
  return parseMotionPreference(query) ?? parseMotionPreference(stored) ?? "full";
}

export function resolveReducedMotion(preference: MotionPreference, systemReduced: boolean): boolean {
  return preference === "system" ? systemReduced : preference === "reduced";
}
