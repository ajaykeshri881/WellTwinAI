/**
 * Mock, client-side-only demo authentication.
 * There is no backend, no real credential store and no user data. The single
 * demo account below exists so judges can walk the authenticated experience.
 */

const KEY = "welltwin.session.v1";

export const DEMO_EMAIL = "test@test.com";
export const DEMO_PASSWORD = "test1234";

export interface DemoSession {
  email: string;
  name: string;
  role: string;
  signedInAt: string;
}

export function getSession(): DemoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DemoSession) : null;
  } catch {
    return null;
  }
}

export function signIn(email: string, password: string): { ok: true } | { ok: false; error: string } {
  if (email.trim().toLowerCase() !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
    return { ok: false, error: "Invalid demo credentials. Use test@test.com / test1234." };
  }
  const session: DemoSession = {
    email: DEMO_EMAIL,
    name: "Demo Operator",
    role: "Production Engineer (demo)",
    signedInAt: new Date().toISOString(),
  };
  window.localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("welltwin-auth"));
  return { ok: true };
}

export function signOut() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("welltwin-auth"));
}
