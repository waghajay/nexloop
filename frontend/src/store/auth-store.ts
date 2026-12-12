"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AuthRole, StudentProfile } from "@/types/auth";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  email: string | null;
  role: AuthRole | null;
  profile: StudentProfile | null;

  setTokens: (access: string, refresh: string) => void;
  setIdentity: (id: string, email: string) => void;
  setProfile: (profile: StudentProfile | null) => void;
  setRole: (role: AuthRole) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      userId: null,
      email: null,
      role: null,
      profile: null,

      setTokens: (access, refresh) =>
        set({ accessToken: access, refreshToken: refresh }),
      setIdentity: (id, email) => set({ userId: id, email }),
      setProfile: (profile) => set({ profile }),
      setRole: (role) => set({ role }),
      clear: () =>
        set({
          accessToken: null,
          refreshToken: null,
          userId: null,
          email: null,
          role: null,
          profile: null,
        }),
    }),
    {
      name: "nexloop-auth",
      storage: createJSONStorage(() => localStorage),
    }
  )
);