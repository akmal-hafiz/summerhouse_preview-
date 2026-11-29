"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";

export function useSignOut(): () => Promise<void> {
  const router = useRouter();
  const { logout } = useAuth();
  return async () => {
    await logout();
    router.push("/");
    router.refresh();
  };
}
