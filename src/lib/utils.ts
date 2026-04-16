import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { SignJWT, jwtVerify } from "jose";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format(cents / 100);
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

const INVITE_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET ?? "fallback-secret-change-in-prod"
);

export async function generateInviteToken(jobId: string, email: string): Promise<string> {
  return new SignJWT({ jobId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(INVITE_SECRET);
}

export async function verifyInviteToken(
  token: string
): Promise<{ jobId: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, INVITE_SECRET);
    return { jobId: payload.jobId as string, email: payload.email as string };
  } catch {
    return null;
  }
}
