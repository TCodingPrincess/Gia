import { timingSafeEqual } from "node:crypto";
import { config } from "./config";
import type { UserRole } from "./types";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Still run a comparison of equal length to avoid a length-based timing signal.
    timingSafeEqual(bufA, bufA);
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/** Returns the matching role for a submitted password, or null. */
export function resolveRoleForPassword(password: string): UserRole | null {
  const admin = config.adminPassword;
  const viewer = config.viewerPassword;

  if (admin && safeCompare(password, admin)) return "admin";
  if (viewer && safeCompare(password, viewer)) return "viewer";
  return null;
}
