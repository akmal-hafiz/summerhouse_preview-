"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sessionFetch } from "@/lib/auth-client";
import type { MemberStay } from "./dashboardFormat";

type StaysResponse = {
  success: boolean;
  emailVerificationRequired: boolean;
  stays: MemberStay[];
};

/** Build-time switch for My stays, shared by the loader and the phone account hub. */
export const BOOKING_HISTORY_ENABLED = process.env.NEXT_PUBLIC_BOOKING_HISTORY_ENABLED === "true";

export type MemberStaysState = "loading" | "ready" | "error" | "expired" | "notReady" | "off";

export function useMemberStays(): {
  state: MemberStaysState;
  data: { emailVerificationRequired: boolean; stays: MemberStay[] } | null;
  reload: () => void;
} {
  const enabled = BOOKING_HISTORY_ENABLED;
  const [data, setData] = useState<StaysResponse | null>(null);
  const [state, setState] = useState<MemberStaysState>("loading");

  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setState("loading");
    try {
      const response = await sessionFetch("my-stays", { signal });
      if (signal?.aborted) return;
      if (response.status === 401) { setState("expired"); return; }
      // 404: the server has booking history switched off. This is calm, not a fault; 503 stays an error below.
      if (response.status === 404) { setState("notReady"); return; }
      if (!response.ok) throw new Error("My stays are unavailable");
      const payload = await response.json() as StaysResponse;
      if (!payload.success || !Array.isArray(payload.stays)) throw new Error("Invalid stays response");
      setData(payload);
      setState("ready");
    } catch {
      if (!signal?.aborted) setState("error");
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    void load(controller.signal);
    return () => controller.abort();
  }, [enabled, load]);

  const reload = useCallback(() => {
    if (!enabled) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    void load(controller.signal);
  }, [enabled, load]);

  if (!enabled) return { state: "off", data: null, reload };
  return { state, data, reload };
}
