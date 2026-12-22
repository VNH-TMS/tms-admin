import { NextRequest } from 'next/server';
import {
  getSessionCookiePrefix,
  VerifiedAdminIdentity,
  verifyAdminToken,
} from './keycloak';

/**
 * Cryptographically verify the admin JWT cookie (JWKS + RS256 + role check).
 * Never falls back to client-supplied x-user-id headers (AUTH-01 / AUTH-07).
 */
export async function getVerifiedAdminUser(
  request: NextRequest,
): Promise<VerifiedAdminIdentity | null> {
  const prefix = getSessionCookiePrefix();
  const accessToken = request.cookies.get(`${prefix}access_token`)?.value || '';
  if (!accessToken) return null;
  return verifyAdminToken(accessToken);
}

/**
 * Build standard headers for upstream backend requests from a verified identity.
 */
export function buildVerifiedUpstreamHeaders(
  identity: VerifiedAdminIdentity,
  request: NextRequest,
): Record<string, string> {
  const prefix = getSessionCookiePrefix();
  const token = request.cookies.get(`${prefix}access_token`)?.value;
  return {
    'Content-Type': 'application/json',
    'x-user-id': identity.sub,
    'x-user-name': identity.username,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Production-safe API route logger.
 */
export class ApiLogger {
  private static maskUserId(userId: string): string {
    if (!userId || userId.length < 8) return '***';
    return userId.substring(0, 4) + '...' + userId.substring(userId.length - 4);
  }

  static request(method: string, path: string, userId: string): number {
    const start = Date.now();
    const maskedId = this.maskUserId(userId);
    console.log(
      `[API] → ${method} ${path} | user=${maskedId} | ${new Date().toISOString()}`,
    );
    return start;
  }

  static response(method: string, path: string, status: number, startTime: number): void {
    const duration = Date.now() - startTime;
    console.log(`[API] ← ${method} ${path} | status=${status} | ${duration}ms`);
  }

  static error(method: string, path: string, error: unknown, startTime: number): void {
    const duration = Date.now() - startTime;
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = message
      .replace(/at\s+.+\(.+\)/g, '')
      .replace(/Bearer\s+\S+/g, 'Bearer ***')
      .replace(/password['":\s]+\S+/gi, 'password: ***')
      .substring(0, 200);
    console.error(`[API] ✗ ${method} ${path} | error="${safeMessage}" | ${duration}ms`);
  }

  static upstream(method: string, backendUrl: string, status: number, duration: number): void {
    const path = backendUrl.replace(/^https?:\/\/[^/]+/, '');
    console.log(`[API] ↔ upstream ${method} ${path} | status=${status} | ${duration}ms`);
  }
}
