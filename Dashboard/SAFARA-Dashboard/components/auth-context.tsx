"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  emergencyPhone?: string;
  emergencyContactName?: string;
  homeLocation?: string;
  bloodGroup?: string;
  medicalNote?: string;
  createdAt: string;
  isGuest?: boolean;
};

const GUEST_USER: AuthUser = {
  id: "safara-guest",
  name: "SAFARA Explorer",
  email: "",
  createdAt: new Date(0).toISOString(),
  isGuest: true,
};

type AuthContextValue = {
  user: AuthUser;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const authApi = (process.env.NEXT_PUBLIC_AUTH_API_URL?.trim() || "http://localhost:5179").replace(/\/+$/, "");
const landingUrl = (process.env.NEXT_PUBLIC_LANDING_URL?.trim() || "http://localhost:5173").replace(/\/+$/, "");

export function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "SA";
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${authApi}/api/auth/session`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          return GUEST_USER;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to verify your session.");
        return result.user as AuthUser;
      })
      .then((authenticatedUser) => {
        if (active && authenticatedUser) setUser(authenticatedUser);
      })
      .catch(() => {
        if (active) setUser(GUEST_USER);
      });
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin")) {
      let vid = window.localStorage.getItem("safara_visitor_id");
      if (!vid) {
        vid = `v-${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem("safara_visitor_id", vid);
      }
      fetch(`${authApi}/api/metrics/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: window.location.pathname, visitorId: vid }),
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);

  const value = useMemo<AuthContextValue | null>(() => user ? {
    user,
    signOut: async () => {
      try {
        await fetch(`${authApi}/api/auth/logout`, { method: "POST", credentials: "include" });
      } finally {
        window.location.assign(landingUrl);
      }
    },
  } : null, [user]);

  if (error) {
    return <main className="auth-gate"><ShieldCheck /><h1>Unable to verify your SAFARA session</h1><p>{error}</p><button onClick={() => window.location.reload()}>Try again</button><a href={landingUrl}>Return to landing page</a></main>;
  }

  if (!value) {
    return <main className="auth-gate" aria-live="polite"><ShieldCheck /><h1>Checking your SAFARA session…</h1><p>Only signed-in travellers can access the dashboard.</p></main>;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthGate.");
  return context;
}
